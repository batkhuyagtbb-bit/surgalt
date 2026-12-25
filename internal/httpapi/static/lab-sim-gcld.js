/* surgalt.mn — лабораторийн хөдөлгүүр «gcld»: «Цаг уур, уур амьсгалын лаборатори» — үүл ба хур тунадасны физик (SGGeoKit дээр).
   type   — үүлний олон улсын ангилал (10 үндсэн төрөл): 3D атлас ба үл мэдэгдэх үүлийг хэлбэр, лазер хэмжигчийн суурийн өндөр, бүрхэц, хур тунадас,
            нарны дүр (22°-ын гало, царцсан шил)-ээр таних; оноо — нарийвчлал, 4 бүлэг.
   form   — уулын энгэрээр агаар өргөгдөх: агаарын бөөмийн хуурай (9.8 °C/км) ба чийглэг (Γm ≈ 4–7, ~6 °C/км) адиабат хөргөлт, LCL ≈ 125·(T − Td) м,
            тогтвортой/тогтворгүй агаар (LFC, тэнцвэрийн түвшин), салхин бус талын фён; T–z диаграмм самбар дээр.
   precip — үүлний дусал, мөсөн талст ургах симуляц: конденсац (r² ∝ t), мөргөлдөж нийлэх (E·LWC·V(R)), Бержероны процесс (eₛ(ус) − eₛ(мөс), −12 °C-ийн
            оргил, Накаягийн талстын хэлбэр); бороо эхлэх хугацаа, хур тунадас хэмжигчээр эрчим (мм/ц).
   snow   — температурын босоо профилийг (0–3 км, 6 цэг) хэрэглэгч засаж хур тунадасны төрөл: цас, нойтон цас, бороо, хүйтэн бороо, мөсөн бөөрөнхий, хүйтэн
            шивэрээ, мөндөр — хайлах/хөлдөх давхаргын зузаан ба энергийн талбай (Бургуэний арга).
   light  — аадар борооны үүлний гурван туйлт цэнэг, аянгын ялгаралт, гэрэл-дууны хоцролтоор зай (c = 331.3·√(1 + T/273.15) м/с), шуурга ойртох хурд,
            30-30 дүрэм (хоргодох ба 30 мин хүлээх), газрын цахилгаан орны хэмжигч.
   fog    — цацрагийн (шөнийн хөргөлт, хотгорын хүйтэн агаар), адвекцийн (хүйтэн нуур дээгүүр), ууршилтын (хүйтэн агаар дулаан усан дээр) манан: шүүдэр цэгт
            хүрэх цаг, мананы зузаан, харагдах зай (Кункел: β = 144.7·LWC^0.88).
   SGGeoData ашиглахгүй (D = null). Тоонууд: физик тогтмол, стандарт томьёо; бусад нь «сургалтын утга» (тайлбарт тэмдэглэв). */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE; if (!KIT || !BIZ || !T) return;
const { clamp, lerp, nf, pack, seed0, tx, wrap, plot, mixc } = KIT, { rx, hash } = BIZ, { grid, terrain, gstats } = GK;

/* ---------- нийтлэг ---------- */
const TAU = Math.PI * 2;
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const arr = (a, n) => (Array.isArray(a) ? a.slice(-n) : []);
const int = (v, a, b, d) => Math.round(num(v, a, b, d));
const sgn = (v, d = 1) => (Number.isFinite(v) ? (v > 0 ? "+" : v < 0 ? "−" : "") + nf(Math.abs(v), d) : "—");
const mmss = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "—");
const hhmm = (h) => { if (!Number.isFinite(h)) return "—"; const m = Math.round(((h % 24) + 24) % 24 * 60); return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
// газрын тууз: terrain-ийн төв мөрүүдийг тасална (тавцанд багтах тэгш өнцөгт)
function strip(seed, kind, w, h, cell, o = {}) { const t = terrain(seed, Object.assign({ n: w, kind, cell }, o)), j0 = (t.h - h) >> 1, g = grid(w, h, 0, cell); g.a.set(t.a.subarray(j0 * w, (j0 + h) * w));
  g.kind = kind; return g; }
const gy = (Tn, x, z) => { const c = Tn.w2c([x, 0, z]); return c ? Tn.zAt(c[0], c[1]) : Tn.g.position.y + 0.42; };

/* ---------- агаар мандлын термодинамик (стандарт томьёо) ---------- */
const G0 = 9.81, RD = 287.05, CP = 1004.6, LV = 2.501e6, EPS = 0.622, GD = 9.8;
const es = (t) => 6.112 * Math.exp(17.67 * t / (t + 243.5));            // ханасан уурын даралт ус дээр, гПа (Болтон, 1980)
const esi = (t) => 6.112 * Math.exp(22.46 * t / (t + 272.62));          // мөсөн дээр, гПа (Магнус, ДЦУБ)
const tdE = (e) => { const l = Math.log(Math.max(e, 1e-6) / 6.112); return 243.5 * l / (17.67 - l); };
const tdRH = (t, rh) => tdE(es(t) * clamp(rh, 1, 100) / 100);
const pZ = (z) => 1013.25 * Math.pow(Math.max(0.05, 1 - 2.25577e-5 * z), 5.25588); // стандарт агаар мандал, гПа (z — м)
const wOf = (e, p) => EPS * e / (p - e);                                // холимгийн харьцаа, кг/кг
const wsat = (t, p) => wOf(es(t), p);
// Γm — чийглэг (ханасан) адиабат градиент, °C/км
function gm(t, p) { const tk = t + 273.15, r = wsat(t, p); return 1000 * G0 * (1 + LV * r / (RD * tk)) / (CP + LV * LV * r * EPS / (RD * tk * tk)); }
const cSnd = (t) => 331.3 * Math.sqrt(1 + t / 273.15);                    // дууны хурд, м/с

/* ---------- 3D үүл: бөмбөлөг (InstancedMesh) + зөөлөн цэг + нарийн цэг (Points) ---------- */
// G.cloud нь 5 бөмбөлгийн ижил хэлбэртэй тул төрөл бүрийн бүтэц (утаслаг, давхарга, дөш) гаргахын тулд энд өөрийн бөөгнөрөл бүтээнэ.
function clouds(K, G, o = {}) {
  const nb = o.nb || 300, nv = o.nv || 60, np = o.np || 800, nfn = o.nf || 800, X = K.X;
  const BL = K.inst(K.ballGeo(), nb, { r: 0.96, shadow: o.shadow }), VL = K.inst(K.ballGeo(), nv, { r: 1, op: o.vop ?? 0.34 });
  const PS = G.parts(np, { size: o.ps ?? 0.2, color: "#ffffff" }), FN = G.parts(nfn, { size: o.fs ?? 0.05, color: "#ffffff" });
  BL.mesh.material.emissive = X.col("#26303d"); BL.mesh.material.emissiveIntensity = 1; VL.mesh.material.emissive = X.col("#3a4656"); VL.mesh.renderOrder = 2;
  let ib = 0, iv = 0, ip = 0, iF = 0, pb = 0, pv = 0, pp = 0, pf = 0;
  const hx = (base, sh) => mixc(base, "#ffffff", Math.round(clamp(sh, 0, 1) * 10) / 10);
  const A = { cz: Infinity, BL, VL, PS, FN,
    begin() { ib = iv = ip = iF = 0; },
    b(x, y, z, r, fy = 0.8, sh = 1, base = "#6f7b8c") { if (ib >= nb || z > A.cz) return; BL.set(ib, x, y, z, r, r * fy, r); BL.color(ib, hx(base, sh)); ib++; },
    // v — тунгалаг эллипсоид (нимгэн бүрхүүл, утас): sx, sy, sz — радиус
    v(x, y, z, sx, sy, sz, sh = 1, base = "#8a96a8") { if (iv >= nv || z > A.cz) return; VL.set(iv, x, y, z, sx, sy, sz); VL.color(iv, hx(base, sh)); iv++; },
    p(x, y, z, sh = 1, base = "#8a96a8") { if (ip >= np || z > A.cz) return; PS.set(ip, x, y, z); PS.col(ip, hx(base, sh)); ip++; },
    f(x, y, z, hex = "#f8fafc") { if (iF >= nfn || z > A.cz) return; FN.set(iF, x, y, z); FN.col(iF, hex); iF++; },
    end() { for (let i = ib; i < pb; i++) BL.hide(i); for (let i = iv; i < pv; i++) VL.hide(i); for (let i = ip; i < pp; i++) PS.hide(i); for (let i = iF; i < pf; i++) FN.hide(i);
      pb = ib; pv = iv; pp = ip; pf = iF; PS.flush(); FN.flush(); },
    show(v) { BL.mesh.visible = VL.mesh.visible = PS.g.visible = FN.g.visible = !!v; },
  };
  return A;
}
// CL — ДЦУБ-ын олон улсын атласын 10 төрөл: суурь b (км, дунд өргөрөг), зузаан h (км), бүлэг, бүтэц, хур тунадас, бүрхэц (окта), нарны дүр
const CL = {
  Ci: { n: "Циррус — өдөн үүл (Ci)", lv: "high", b: [7, 10], h: 0.7, tex: "утаслаг, өдөн, дэгээ хэлбэртэй цагаан ширхэг (мөсөн талст)", pr: "үгүй", okt: [1, 4], sun: "clear" },
  Cc: { n: "Циррокумулус — өдлөг бөөн үүл (Cc)", lv: "high", b: [6.5, 9], h: 0.4, tex: "жижиг цагаан ширхэглэг, долгион эгнээ, сүүдэргүй", pr: "үгүй", okt: [2, 5], sun: "clear" },
  Cs: { n: "Цирростратус — өдлөг давхарга үүл (Cs)", lv: "high", b: [6, 9], h: 1.0, tex: "нимгэн тунгалаг цагаан бүрхүүл, гало үүсгэнэ", pr: "үгүй", okt: [7, 8], sun: "halo" },
  Ac: { n: "Альтокумулус — өндөр бөөн үүл (Ac)", lv: "mid", b: [2.5, 5.5], h: 0.6, tex: "саарал-цагаан бөөн, эгнээ, сүүдэртэй хэсэгтэй", pr: "үгүй", okt: [3, 7], sun: "corona" },
  As: { n: "Альтостратус — өндөр давхарга үүл (As)", lv: "mid", b: [2.5, 5], h: 2.0, tex: "саарал-хөхөвтөр жигд бүрхүүл", pr: "заримдаа сул", okt: [7, 8], sun: "frost" },
  Ns: { n: "Нимбостратус — борооны давхарга үүл (Ns)", lv: "mid", b: [0.6, 1.8], h: 3.5, tex: "бараан саарал зузаан давхарга, урагдсан суурь", pr: "удаан үргэлжлэх бороо, цас", okt: [8, 8], sun: "hidden" },
  Sc: { n: "Стратокумулус — давхарга бөөн үүл (Sc)", lv: "low", b: [0.5, 1.8], h: 0.5, tex: "саарал том бөөн, ороомог, завсартай", pr: "заримдаа шивэрээ", okt: [5, 8], sun: "gaps" },
  St: { n: "Стратус — давхарга үүл (St)", lv: "low", b: [0.1, 0.6], h: 0.4, tex: "жигд саарал нам давхарга, манан мэт", pr: "шивэрээ, жижиг цас", okt: [8, 8], sun: "dim" },
  Cu: { n: "Кумулус — бөөн үүл (Cu)", lv: "vert", b: [0.6, 1.8], h: 1.4, tex: "тэгш суурьтай, цэцэгт байцаа мэт цагаан овоо", pr: "үгүй", okt: [2, 5], sun: "gaps" },
  Cb: { n: "Кумулонимбус — бөөн борооны үүл (Cb)", lv: "vert", b: [0.8, 1.8], h: 9.5, tex: "асар том цамхаг, оройдоо дөш (хадан) хэлбэр", pr: "аадар, мөндөр, аянга", okt: [6, 8], sun: "hidden" },
};
const SUNT = { clear: "тод — сүүдэр тод гарна", halo: "22°-ын гало цагираг", corona: "нарны орчим өнгөт титэм", frost: "бүдэг — царцсан шилээр харах мэт",
  hidden: "харагдахгүй", gaps: "үүлний завсраар", dim: "бүдэг, тойм нь тод (гало үгүй)" };
// GEN[k](A, o) — o: {x, z, w (хагас өргөн, дм), y0 (0 км-ийн y), yk (дм/км), b, t (км), R, q (нягт), gy (газрын y), d (гүн/өргөн)}
const GEN = {
  Cu(A, o) { const { R, w, x, z } = o, yb = o.y0 + o.b * o.yk, H = Math.max(w * 0.7, (o.t - o.b) * o.yk), d = o.d ?? 0.6, n = Math.round(30 * (o.q ?? 1));
    for (let k = 0; k < 8; k++) A.b(x + (k / 7 * 2 - 1) * w * 0.72, yb + w * 0.09, z + (R() - 0.5) * w * d * 0.5, w * 0.24, 0.42, 0.15);
    for (let k = 0; k < n; k++) { const h = Math.pow(R(), 0.75), hw = w * 0.8 * Math.sqrt(Math.max(0.05, 1 - h * h)), a = R() * TAU, q = Math.sqrt(R()), r = w * (0.2 + 0.12 * R()) * (1 - 0.3 * h);
      A.b(x + Math.cos(a) * hw * q * 0.85, yb + w * 0.12 + h * (H - w * 0.25), z + Math.sin(a) * hw * q * d, r, 0.9, 0.3 + 0.7 * h); } },
  Cb(A, o) { const { R, w, x, z } = o, yb = o.y0 + o.b * o.yk, H = (o.t - o.b) * o.yk, d = o.d ?? 0.6, n = Math.round((o.q ?? 1) * Math.max(44, H / w * 9)), ya = yb + H * 0.84;
    for (let k = 0; k < 9; k++) A.b(x + (k / 8 * 2 - 1) * w * 0.85, yb + w * 0.1, z + (R() - 0.5) * w * d * 0.6, w * 0.3, 0.38, 0.02, "#4b5563");
    for (let k = 0; k < n; k++) { const h = R(), hw = w * (0.85 - 0.25 * h), a = R() * TAU, q = Math.sqrt(R()), r = w * (0.24 + 0.12 * R());
      A.b(x + Math.cos(a) * hw * q, yb + w * 0.15 + h * (ya - yb - w * 0.15), z + Math.sin(a) * hw * q * d, r, 0.85, 0.12 + 0.8 * h); }
    for (let k = 0, m = Math.round(26 * (o.q ?? 1)); k < m; k++) { const u = -0.7 + 1.9 * R(), r = w * (0.3 + 0.18 * R());
      A.b(x + u * w * 1.6, ya + H * 0.12 * R() * (1 - Math.abs(u) * 0.4), z + (R() - 0.5) * w * d * 1.4, r, 0.32, 0.92); }
    A.b(x - w * 0.1, yb + H * 0.97, z, w * 0.36, 0.8, 1);
    for (let k = 0, m = Math.round(220 * (o.q ?? 1)); k < m; k++) A.f(x + (R() - 0.5) * w * 1.3, o.gy + R() * (yb - o.gy), z + (R() - 0.5) * w * d * 0.8, "#94a3b8"); },
  Ns(A, o) { const { R, w, x, z } = o, yb = o.y0 + o.b * o.yk, H = (o.t - o.b) * o.yk, d = o.d ?? 0.6, n = Math.round(44 * (o.q ?? 1));
    for (let k = 0; k < n; k++) { const h = R(), r = w * (0.2 + 0.1 * R()); A.b(x + (R() * 2 - 1) * w, yb + r * 0.4 + h * Math.max(0, H - r), z + (R() - 0.5) * w * d, r, 0.6, 0.05 + 0.5 * h, "#4b5563"); }
    for (let k = 0; k < 12; k++) A.b(x + (R() * 2 - 1) * w * 0.9, yb - w * 0.03 * R(), z + (R() - 0.5) * w * d, w * (0.06 + 0.05 * R()), 0.5, 0, "#4b5563");
    for (let k = 0, m = Math.round(260 * (o.q ?? 1)); k < m; k++) A.f(x + (R() * 2 - 1) * w * 0.95, o.gy + R() * (yb - o.gy), z + (R() - 0.5) * w * d, "#9aa7b8"); },
  St(A, o) { const { R, w, x, z } = o, yb = o.y0 + o.b * o.yk, H = Math.max(0.05, (o.t - o.b) * o.yk), d = o.d ?? 0.6;
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) A.b(x + (i / 6 * 2 - 1) * w * 0.85 + (R() - 0.5) * w * 0.1, yb + H * (0.4 + 0.2 * R()), z + (j / 2 - 0.5) * w * d, w * 0.3, 0.22, 0.42 + 0.14 * R(), "#717c8b");
    for (let k = 0; k < 8; k++) A.v(x + (k / 7 * 2 - 1) * w * 0.8, yb + H * 0.15, z + (R() - 0.5) * w * d * 0.5, w * 0.32, H * 0.5 + w * 0.02, w * d * 0.45, 0.5, "#717c8b");
    for (let k = 0, m = Math.round(120 * (o.q ?? 1)); k < m; k++) A.p(x + (R() * 2 - 1) * w, yb + (R() - 0.3) * H * 0.8, z + (R() - 0.5) * w * d, 0.5); },
  Sc(A, o) { const { R, w, x, z } = o, yb = o.y0 + o.b * o.yk, H = Math.max(0.06, (o.t - o.b) * o.yk), d = o.d ?? 0.6;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const cx = x + (i / 5 * 2 - 1) * w * 0.82 + (R() - 0.5) * w * 0.12, cz = z + (j / 2 - 0.5) * w * d + (R() - 0.5) * w * 0.1;
      A.b(cx, yb + H * 0.35, cz, w * 0.15, 0.5, 0.22); A.b(cx + w * 0.06, yb + H * 0.7, cz, w * 0.12, 0.7, 0.75); A.b(cx - w * 0.07, yb + H * 0.55, cz + w * 0.04, w * 0.11, 0.7, 0.6); } },
  As(A, o) { const { R, w, x, z } = o, yb = o.y0 + o.b * o.yk, H = Math.max(0.1, (o.t - o.b) * o.yk), d = o.d ?? 0.6;
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) A.b(x + (i / 6 * 2 - 1) * w * 0.85, yb + H * (0.3 + 0.4 * R()), z + (j / 2 - 0.5) * w * d, w * 0.3, 0.3, 0.55 + 0.2 * R(), "#76849a");
    for (let k = 0; k < 8; k++) A.v(x + (k / 7 * 2 - 1) * w * 0.8, yb + H * 0.5, z + (R() - 0.5) * w * d * 0.4, w * 0.34, H * 0.6, w * d * 0.5, 0.7, "#8494aa");
    for (let k = 0, m = Math.round(120 * (o.q ?? 1)); k < m; k++) A.p(x + (R() * 2 - 1) * w, yb + R() * H, z + (R() - 0.5) * w * d, 0.72, "#8494aa"); },
  Ac(A, o) { const { R, w, x, z } = o, yb = o.y0 + o.b * o.yk, H = Math.max(0.05, (o.t - o.b) * o.yk), d = o.d ?? 0.6;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const cx = x + (i / 7 * 2 - 1) * w * 0.9 + (R() - 0.5) * w * 0.08, cz = z + (j / 3 - 0.5) * w * d, cy = yb + H * (0.3 + 0.25 * Math.sin(i * 0.9 + j * 1.3));
      A.b(cx, cy, cz, w * 0.075, 0.6, 0.42); A.b(cx + w * 0.02, cy + w * 0.045, cz, w * 0.062, 0.75, 0.95); } },
  Cc(A, o) { const { R, w, x, z } = o, yb = o.y0 + o.b * o.yk, d = o.d ?? 0.6, n = Math.round(30 * (o.q ?? 1));
    for (let j = 0; j < 9; j++) for (let i = 0; i < n; i++) { if (R() < 0.12) continue; const u = i / (n - 1) * 2 - 1;
      A.b(x + u * w + (R() - 0.5) * w * 0.03, yb + 0.04 * w * Math.sin(u * 9 + j), z + (j / 8 - 0.5) * w * d, w * (0.02 + 0.008 * R()), 0.7, 0.85 + 0.15 * R()); } },
  Ci(A, o) { const { R, w, x, z } = o, yb = o.y0 + o.b * o.yk, H = Math.max(0.1, (o.t - o.b) * o.yk), d = o.d ?? 0.6, m = Math.round(64 * (o.q ?? 1));
    for (let s = 0; s < 7; s++) { const hx0 = x + (R() * 2 - 1) * w * 0.75 + w * 0.25, hy = yb + H * (0.6 + 0.4 * R()), hz = z + (R() - 0.5) * w * d, Lq = w * (0.45 + 0.4 * R());
      for (let k = 0; k < m; k++) { const t = k / (m - 1); A.f(hx0 - t * Lq, hy - t * t * H * 0.9 + (R() - 0.5) * w * 0.015, hz + (R() - 0.5) * w * 0.05, "#ffffff"); }
      for (let k = 0; k < 4; k++) { const t = (k + 0.5) / 4; A.v(hx0 - t * Lq, hy - t * t * H * 0.9, hz, Lq * 0.16, w * 0.018, w * 0.05, 1, "#ffffff"); }
      A.p(hx0, hy + w * 0.02, hz, 1); A.p(hx0 - w * 0.03, hy, hz, 1); } },
  Cs(A, o) { const { R, w, x, z } = o, yb = o.y0 + o.b * o.yk, H = Math.max(0.1, (o.t - o.b) * o.yk), d = o.d ?? 0.6, m = Math.round(140 * (o.q ?? 1));
    for (let k = 0; k < 14; k++) A.v(x + (R() * 2 - 1) * w * 0.8, yb + R() * H * 0.4, z + (R() - 0.5) * w * d * 0.6, w * (0.3 + 0.1 * R()), w * 0.03, w * d * 0.4, 1, "#f1f5f9");
    for (let k = 0; k < m; k++) A.p(x + (R() * 2 - 1) * w, yb + R() * H * 0.5, z + (R() - 0.5) * w * d, 1);
    for (let s = 0; s < 6; s++) { const yy = yb + R() * H * 0.5, zz = z + (R() - 0.5) * w * d; for (let k = 0; k < 24; k++) A.f(x + (k / 23 * 2 - 1) * w * 0.9, yy + (R() - 0.5) * 0.02, zz, "#f1f5f9"); } },
};

const M = {};

/* ======================= type — үүлний ангилал ======================= */
M.type = (X, K, B, G) => {
  const P = X.p, YK = 0.45, KEYS = Object.keys(CL), AT = ["Cb", "Cu", "St", "Sc", "Ns", "As", "Ac", "Cs", "Cc", "Ci"], AX = (i) => -5.6 + 1.3 * i, QX = -0.6, QZ = -1.6;
  const FAM = { high: "өндөр", mid: "дунд", low: "нам", vert: "босоо хөгжилтэй" }, FC = { high: "#a78bfa", mid: "#38bdf8", low: "#4ade80", vert: "#f59e0b" };
  const SN = { Ci: "өдөн", Cc: "өдлөг бөөн", Cs: "өдлөг давхарга", Ac: "өндөр бөөн", As: "өндөр давхарга", Ns: "борооны давхарга", Sc: "давхарга бөөн", St: "давхарга", Cu: "бөөн", Cb: "бөөн борооны" };
  const WQ = { Ci: 2.5, Cc: 2.3, Cs: 2.7, Ac: 2.3, As: 2.7, Ns: 2.7, Sc: 2.5, St: 2.7, Cu: 1.25, Cb: 1.1 }, WA = (k) => (k === "Cb" ? 0.42 : k === "Cu" ? 0.5 : 0.6);
  const st = { seed: seed0(), qi: 0, meas: -1, sun: 0, log: [] };
  const g0 = strip(5, "plain", 97, 25, 30), GT = G.terrain(g0, { size: 16, hx: 2.2, at: [0, 0, -1], color: "elev", tag: "Ажиглалтын талбай" });
  const Y0 = GT.yOf(gstats(g0).mean), yW = (km) => Y0 + km * YK;
  const SKY = G.board(1024, 512, { w: 16.6, at: [0, 0, -3.3], tilt: 0, frame: false, title: "Тэнгэрийн өндрийн хуваарь" });
  const KB = G.board(1024, 640, { w: 4.0, at: [5.1, 0, 2.1], tilt: -0.45, title: "Үүл тодорхойлох түлхүүр" }); KB.g.rotation.y = -0.34;
  const CA = clouds(K, G, { nb: 720, nv: 80, np: G.low ? 600 : 1100, nf: G.low ? 800 : 1500, ps: 0.14, fs: 0.04 });
  const CQ = clouds(K, G, { nb: 320, nv: 40, np: G.low ? 450 : 900, nf: G.low ? 600 : 1000, ps: 0.3, fs: 0.085 });
  const LBL = K.group(); K.put(LBL);
  AT.forEach((k, i) => { const c = CL[k], yb = yW((c.b[0] + c.b[1]) / 2) - 0.16, a = K.text(k, { h: 0.22, color: "#0f172a", bg: "#f8fafc", bold: true }), b = K.text(SN[k], { h: 0.13, color: "#0f172a", bg: "#e2e8f0" });
    a.position.set(AX(i), yb, -1.0); b.position.set(AX(i), yb - 0.2, -1.0); LBL.add(a, b); });
  // багаж: лазер үүлний суурь хэмжигч, ажиглагч, мод, нар
  const CX = QX + 0.55, CZ = -0.75, cy = gy(GT, CX, CZ);
  const CEIL = K.sculpt("gc-ceil", (s) => s.rbox(0.56, 0.38, 0.44, 0.05, 0, 0, 0, "#e2e8f0").cyl(0.12, 0.14, 0.08, 0, 0.38, 0, "#1e293b").cyl(0.08, 0.08, 0.02, 0, 0.46, 0, "#22c55e", { e: 1 })
    .box(0.36, 0.1, 0.02, 0, 0.14, 0.22, "#0f172a").box(0.05, 0.3, 0.05, -0.2, -0.3, 0, "#64748b").box(0.05, 0.3, 0.05, 0.2, -0.3, 0, "#64748b"));
  K.put(CEIL, CX, cy + 0.28, CZ); X.tag(CEIL, "Лазер үүлний суурь хэмжигч — дарж хэмжинэ", () => measure());
  const BEAM = K.beam([CX, cy + 0.76, CZ], [CX, cy + 1, CZ], { c: "#4ade80", r: 0.014, op: 0.75 }); BEAM.show(false);
  const MAN = K.put(K.person({ c: "#0f766e" }), CX + 0.75, gy(GT, CX + 0.75, CZ + 0.35), CZ + 0.35, -0.3, 0.5);
  const TR = G.trees(9, { kind: "conifer", scale: 0.55 }); [[-7.2, -2.2], [-6.6, -2.6], [-4.8, -2.4], [2.4, -2.5], [3.2, -2.2], [4.4, -2.6], [6.9, -2.4], [7.3, -1.9], [-7.4, -1.5]].forEach(([x, z],
    i) => TR.set(i, x, gy(GT, x, z), z, 0.8 + 0.1 * (i % 3)));
  const mCore = K.own("#fffbeb", { e: "#fde68a", ei: 2.4 }), mGlow = K.own("#fde68a", { op: 0.3, e: "#fde68a", ei: 1.2 }), mHalo = K.own("#ffffff", { op: 0.5, e: "#ffffff", ei: 0.7, side: 1 });
  const CORE = new T.Mesh(K.ballGeo(), mCore), GLOW = new T.Mesh(K.ballGeo(), mGlow), HALO = new T.Mesh(K.geo("gc-halo", () => new T.TorusGeometry(1, 0.035, 8, 72)), mHalo), SUNG = K.group(CORE, GLOW, HALO);
  K.put(SUNG, 0, 4, -3.05); X.tag(CORE, "Нар — үүлний ард (шууд бүү хар)");
  const lQ = K.label("", [QX, 3, QZ], { cls: "hot" }), lB = K.label("", [CX, 2, CZ]);
  const SEQ0 = () => rx(hash(st.seed, 77)).shuffle(KEYS.slice());
  let SEQ = SEQ0(), cur = null;
  function spec(qi) {
    const R = rx(hash(st.seed, qi + 1)), k = SEQ[qi % KEYS.length], c = CL[k], b = c.b[0] + R() * (c.b[1] - c.b[0]), th = c.h * (0.8 + 0.4 * R());
    return { k, c, b, t: Math.min(12.6, b + th), okt: R.int(c.okt[0], c.okt[1]), q: 0.85 + 0.3 * R(), cn: Math.round(b * 1000 * (1 + 0.02 * R.g()) / 10) * 10, R: rx(hash(st.seed, qi + 1, 9)) };
  }
  const layerOf = (m) => (m < 2000 ? "нам (< 2 км): St, Sc, Cu, Cb, Ns" : m < 5000 ? "дунд (2–7 км): Ac, As" : m < 7000 ? "дунд эсвэл өндөр (5–7 км)" : "өндөр (> 5 км): Ci, Cc, Cs");
  function sunFx() {
    const on = P.view === "quiz" && !!P.sun && cur, fx = cur ? cur.c.sun : "clear"; SUNG.visible = !!on && fx !== "hidden"; if (!SUNG.visible) return;
    const s = { clear: [0.32, 0.6, 0.3], halo: [0.3, 0.55, 0.28], corona: [0.3, 0.5, 0.25], frost: [0.22, 1.0, 0.55], gaps: [0.32, 0.6, 0.3], dim: [0.24, 0.3, 0.12] }[fx] || [0.3, 0.6, 0.3];
    CORE.scale.setScalar(s[0]); GLOW.scale.setScalar(s[1]); mGlow.opacity = s[2]; mCore.emissiveIntensity = fx === "frost" || fx === "dim" ? 1.1 : 2.4;
    HALO.visible = fx === "halo" || fx === "corona"; HALO.scale.setScalar(fx === "halo" ? 1.15 : 0.55); mHalo.color.copy(X.col(fx === "corona" ? "#fcd34d" : "#ffffff"));
  }
  function drawQuiz() {
    cur = spec(st.qi); const { k, b, t } = cur, w = WQ[k];
    CQ.begin(); GEN[k](CQ, { x: QX, z: QZ, w, y0: Y0, yk: YK, b, t, R: cur.R, q: G.low ? 0.7 : cur.q, gy: Y0, d: 0.7 }); CQ.end();
    SUNG.position.set(QX + w * 0.32, clamp(yW(b + Math.min(t - b, 2) / 2), 1.3, 6.5), -3.05); sunFx(); lQ.at([QX, yW(t) + 0.45, QZ]).set(`Үл мэдэгдэх үүл №${st.qi + 1}`);
    beam();
  }
  function drawAtlas() { CA.begin(); AT.forEach((k, i) => { const c = CL[k], b = (c.b[0] + c.b[1]) / 2;
    GEN[k](CA, { x: AX(i), z: -1.5, w: WA(k), y0: Y0, yk: YK, b, t: Math.min(12, b + c.h), R: rx(hash(31, i)), q: G.low ? 0.6 : 0.8, gy: Y0, d: 0.6 }); }); CA.end(); }
  function beam() { const on = P.view === "quiz" && st.meas >= 0; BEAM.show(on); lB.show(on); if (!on) return; const yT = yW(st.meas / 1000);
    BEAM.set([CX, cy + 0.76, CZ], [CX, yT, CZ]); lB.at([CX, yT + 0.25, CZ]).set(`Суурь ≈ ${nf(st.meas, 0)} м`); }
  function apply() { const q = P.view === "quiz"; CQ.show(q); CA.show(!q); LBL.visible = !q; lQ.show(q); CEIL.visible = (MAN.g || MAN).visible = q; sunFx(); beam(); paintKey(); }
  function paintSky() {
    const c = SKY.ctx, W = SKY.cw, H = SKY.ch, py = (km) => H - (yW(km) - 0.06) / SKY.h * H, gr = c.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, "#1d4ed8"); gr.addColorStop(0.5, "#5b9be0"); gr.addColorStop(1, "#cfe5f7"); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    [["high", 5, 13, "Өндөр"], ["mid", 2, 7, "Дунд"], ["low", 0, 2, "Нам"]].forEach(([k, a, b, s], q) => { const x = 8 + q * 22, y0 = py(Math.min(b, 13.6)), y1 = py(a);
      c.fillStyle = FC[k]; c.globalAlpha = 0.75; c.fillRect(x, y0, 16, y1 - y0); c.globalAlpha = 1; c.save(); c.translate(x + 8, (y0 + y1) / 2); c.rotate(-Math.PI / 2);
      tx(c, `${s} ${a}–${b} км`, 0, 0, { s: 12, c: "#0f172a", a: "center", w: 800, max: Math.abs(y1 - y0) - 4 }); c.restore(); });
    c.setLineDash([10, 8]); c.lineWidth = 1.5; c.strokeStyle = "rgba(255,255,255,.4)"; for (const km of [2, 5, 7]) { c.beginPath(); c.moveTo(80, py(km)); c.lineTo(W - 8, py(km)); c.stroke(); }
    c.strokeStyle = "rgba(254,240,138,.55)"; c.beginPath(); c.moveTo(80, py(11.5)); c.lineTo(W - 8, py(11.5)); c.stroke(); c.setLineDash([]);
    tx(c, "тропопауз ≈ 11–12 км (дунд өргөрөг)", W - 14, py(11.5) - 12, { s: 14, c: "#fef9c3", a: "right", w: 700 });
    for (let km = 0; km <= 13; km++) { const y = py(km); if (y < 8) break; c.fillStyle = "#ffffff"; c.fillRect(72, y - 1, 12, 2); tx(c, km + " км", 68, y, { s: 13, c: "#f8fafc", a: "right", w: 700,
      halo: "rgba(15,23,42,.35)" }); }
    SKY.dirty();
  }
  function paintKey() {
    const c = KB.ctx, W = KB.cw, H = KB.ch, n = st.log.length, okN = st.log.filter((r) => r[1] === r[2]).length; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    tx(c, "Үүл тодорхойлох түлхүүр", 24, 34, { s: 32, c: "#0f172a", w: 800 }); tx(c, `ангилсан ${n} · зөв ${okN}`, W - 24, 34, { s: 22, c: "#475569", a: "right" });
    const X0 = 96, X1 = 420, Ya = 80, Yb = 600, py = (km) => Yb - km / 13 * (Yb - Ya);
    c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.beginPath(); c.moveTo(X0, Ya); c.lineTo(X0, Yb); c.lineTo(X1, Yb); c.stroke();
    for (let km = 0; km <= 13; km += 1) { const y = py(km); c.fillStyle = "#cbd5e1"; c.fillRect(X0 - 8, y - 1, 8, 2); if (km % 2 === 0) tx(c, km + " км", X0 - 12, y, { s: 18, c: "#475569", a: "right" }); }
    AT.forEach((k, i) => { const cc = CL[k], x = X0 + 18 + i * 30, y0 = py(cc.b[1]), y1 = py(cc.b[0]); c.fillStyle = FC[cc.lv]; c.fillRect(x, y0, 20, Math.max(4, y1 - y0));
      c.globalAlpha = 0.3; c.fillRect(x, py(Math.min(13, cc.b[1] + cc.h)), 20, y0 - py(Math.min(13, cc.b[1] + cc.h))); c.globalAlpha = 1;
      tx(c, k, x + 10, Math.max(Ya + 10, py(Math.min(13, cc.b[1] + cc.h)) - 14), { s: 16, c: "#0f172a", a: "center", w: 800 }); });
    if (P.view === "quiz" && st.meas >= 0) { const y = py(st.meas / 1000); c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(X0, y); c.lineTo(X1, y); c.stroke();
      c.setLineDash([]); tx(c, `хэмжсэн суурь ${nf(st.meas, 0)} м`, X1, y - 14, { s: 18, c: "#dc2626", a: "right", w: 800, halo: "#f8fafc" }); }
    const L = ["1. Аянга, аадар, мөндөр → Cb; удаан бороо, бараан давхарга → Ns.", "2. Суурийн өндөр: < 2 км — St, Sc, Cu; 2–7 км — Ac, As; > 5 км — Ci, Cc, Cs.",
      "3. Бүтэц: бөөн, овоо → …кумулус; жигд бүрхүүл → …стратус; утаслаг, өдөн → циррус.", "4. Нар: 22°-ын гало → Cs; царцсан шил мэт бүдэг → As; харагдахгүй → Ns, Cb."];
    let y = 96; for (const s of L) y = wrap(c, s, 456, y, W - 480, 26, { s: 20, c: "#1e293b", w: 600 }) + 12;
    c.fillStyle = "#e2e8f0"; c.fillRect(456, y, W - 480, 2); y += 16;
    if (P.view === "quiz" && cur) { tx(c, `Үүл №${st.qi + 1}: бүрхэц ${cur.okt}/8 · хур тунадас: ${cur.c.pr}`, 456, y + 12, { s: 20, c: "#0f172a", w: 700, max: W - 480 }); y += 34;
      tx(c, `Нар: ${P.sun ? SUNT[cur.c.sun] : "— (нарны ажиглалт хаалттай)"}`, 456, y + 12, { s: 20, c: "#0f172a", w: 600, max: W - 480 }); y += 34; }
    const last = st.log[st.log.length - 1];
    if (last) { const good = last[1] === last[2]; tx(c, `Сүүлийн: №${last[0] + 1} — таамаг ${last[2]}, зөв ${last[1]} ${good ? "✓" : "✗"}`, 456, y + 14, { s: 22, c: good ? "#15803d" : "#b91c1c", w: 800,
      max: W - 480 }); }
    KB.dirty();
  }
  function measure() {
    if (P.view !== "quiz") { X.note("Суурийг «Үл мэдэгдэх үүл» горимд хэмжинэ", true); return; }
    st.meas = cur.cn; beam(); paintKey(); X.note(`Лазер хэмжигч: үүлний суурь ${nf(st.meas, 0)} м (h = c·t/2)`); X.step(1);
  }
  function classify() {
    if (P.view !== "quiz") { X.note("«Үл мэдэгдэх үүл» горимд ангилна", true); return; }
    if (P.guess === "none") { X.note("Эхлээд «Таны таамаг»-аас төрлийг сонгоно уу", true); return; }
    if (st.log.some((r) => r[0] === st.qi)) { X.note("Энэ үүлийг ангилсан — «Дараагийн үүл»", true); return; }
    const good = P.guess === cur.k; st.log.push([st.qi, cur.k, P.guess, st.meas >= 0 ? 1 : 0, st.sun]); if (st.log.length > 40) st.log.shift();
    X.row([st.qi + 1, st.meas >= 0 ? nf(st.meas, 0) : "—", cur.okt + "/8", cur.c.pr, st.sun ? SUNT[cur.c.sun] : "—", P.guess, cur.k, ok(good)]);
    X.note(good ? `Зөв: ${cur.c.n}` : `Буруу — энэ бол ${cur.c.n}: ${cur.c.tex}`, !good); paintKey(); X.step(3);
    const fams = new Set(st.log.filter((r) => r[1] === r[2]).map((r) => CL[r[1]].lv)); if (st.log.length >= 6 && fams.size >= 4) X.step(4);
  }
  function next() { st.qi = (st.qi + 1) % 1000; st.meas = -1; st.sun = P.sun ? 1 : 0; X.setParam("guess", "none"); drawQuiz(); paintKey(); }
  function score() {
    const Lg = st.log, n = Lg.length, cN = Lg.filter((r) => r[1] === r[2]).length, acc = n ? cN / n : 0, fams = new Set(Lg.filter((r) => r[1] === r[2]).map((r) => CL[r[1]].lv));
    const c1 = n >= 6, p2 = n >= 3 ? Math.round(30 * acc) : 0, c3 = fams.size >= 4, nm = Lg.filter((r) => r[3]).length, c4 = nm >= 5, ns = Lg.filter((r) => r[4]).length, c5 = ns >= 2;
    const sc = (c1 ? 20 : 0) + p2 + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0), bad = Lg.filter((r) => r[1] !== r[2]).slice(-4).map((r) => `${r[2]} → ${r[1]}`);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${n} үүл ангилсан (≥ 6, 20)<br>${ok(acc >= 0.7)} Нарийвчлал ${nf(acc * 100, 0)} % (${cN}/${n}; 30 × нарийвчлал = ${p2}, ≥ 3 үүлээс)<br>` +
      `${ok(c3)} 4 бүлгээс зөв таньсан: ${[...fams].map((f) => FAM[f]).join(", ") || "—"} (20)<br>${ok(c4)} Суурийг хэмжиж ангилсан: ${nm} (≥ 5, 15)<br>` +
      `${ok(c5)} Нарны дүрээр шалгасан: ${ns} (≥ 2, 15)` + (bad.length ? `<br>Андуурал (таамаг → зөв): ${bad.join("; ")}` : "") +
      "<br>Лавлах: гало зөвхөн мөсөн талстат Cs-д; As-ээр нар царцсан шилээр мэт; St ↔ Sc — бөөн бүтэц, завсар; Cu ↔ Cb — дөш орой, аянга, мөндөр.");
    X.step(5);
  }
  paintSky(); drawAtlas();
  return {
    title: "Үүлний олон улсын ангилал: хэлбэр, өндөр, бүтцээр таних",
    goal: "Үүлний <b>10 үндсэн төрлийг</b> (циррус, цирростратус, альтокумулус, стратус, кумулонимбус …) 3D атласаар харьцуулж, <b>өндөр, дунд, нам, босоо хөгжилтэй</b> бүлэгт " +
      "хуваах; үл мэдэгдэх үүлийн <b>суурийн өндрийг</b> лазер хэмжигчээр хэмжиж, бүрхэц, хур тунадас, нарны дүрээр (гало) төрлийг таних.",
    kit: ["Тэнгэрийн өндрийн хуваарь (0–13 км)", "Үүлний 3D атлас (10 төрөл)", "Лазер үүлний суурь хэмжигч (сейлометр)", "Нарны ажиглалт (гало, титэм)", "Тодорхойлох түлхүүр (самбар)"],
    theory: "<b>Ангилал</b> (ДЦУБ-ын Олон улсын үүлний атлас): суурийн өндрөөр дунд өргөрөгт <b>өндөр</b> 5–13 км (Ci, Cc, Cs — мөсөн талст), <b>дунд</b> 2–7 км (Ac, As), " +
      "<b>нам</b> 0–2 км (Sc, St); <b>босоо хөгжилтэй</b> Cu, Cb нам суурьтай боловч Cb-ийн орой тропопауз (~11–12 км) хүрч дөш үүсгэнэ; Ns — бороот зузаан давхарга.<br>" +
      "<b>Хэлбэр:</b> cumulus — бөөн (конвекц), stratus — давхарга (тогтвортой агаарын өргөлт), cirrus — утаслаг; nimbus — хур тунадастай.<br>" +
      "<b>Нар:</b> Cs-ийн зургаан талт мөсөн талстад гэрэл хугарч 22°-ын гало; As-ээр нар царцсан шилээр харах мэт; усан дуслын нимгэн Ac-д өнгөт титэм (дифракц).<br>" +
      "<b>Суурь:</b> лазер хэмжигч h = c·t/2 (ойлтын хугацаа); эсвэл LCL ≈ 125·(T − Td) м. Өндрийн хязгаар туйлд бага, халуун бүсэд их. Суурийн тоо — сургалтын утга.",
    safety: "Нар руу шууд, ялангуяа дуран, оптик багажаар бүү хар — торлог бүрхэвч гэмтэнэ; галог нарыг гар, барилгаар халхалж ажиглана. Лазер хэмжигчийн цацраг руу бүү хар. " +
      "Cb ойртож аянга, мөндөр, шуургатай салхи эхлэхэд хээрийн ажиглалтыг зогсоож барилгад хоргодоно.",
    steps: ["«Ангиллын атлас»-аар 10 төрлийн хэлбэр, өндрийг харьцуулна.", "«Үл мэдэгдэх үүл» горимд суурийг лазер хэмжигчээр хэмжинэ.", "Бүрхэц, хур тунадас, нарны дүрийг (гало) ажиглана.",
      "Хэлбэр, өндөр, тэмдгээр төрлийг сонгож «Ангилах».", "6-аас доошгүй үүл ангилж, 4 бүлэг бүрээс зөв таних.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "view", n: "Харагдац", opts: [["quiz", "Үл мэдэгдэх үүл (таних)"], ["atlas", "Ангиллын атлас (10 төрөл)"]], v: "quiz" },
      { k: "guess", n: "Таны таамаг", opts: [["none", "— төрлөө сонгоно уу —"]].concat(KEYS.map((k) => [k, CL[k].n])), v: "none" },
      { k: "sun", n: "Нарыг үүлний ард ажиглах", bool: true, v: false },
    ],
    actions: [{ k: "meas", n: "Суурь хэмжих", icon: "eye" }, { k: "cls", n: "Ангилах", icon: "tag", pri: true }, { k: "next", n: "Дараагийн үүл", icon: "arrow" },
      { k: "new", n: "Шинэ цуврал", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: null,
    cols: ["№", "Суурь, м", "Бүрхэц", "Хур тунадас", "Нар", "Таамаг", "Зөв", "✓/✗"],
    view: K.view({ w: 15.4, h: 8.4, target: [0, 3.8, 0.3], dir: [0, 0.18, 1] }),
    reset() { st.seed = seed0(); st.qi = 0; st.meas = -1; st.sun = 0; st.log = []; SEQ = SEQ0(); X.clearRows(); X.result(null); drawQuiz(); apply(); },
    onParam(k) {
      if (k === "view") { apply(); if (P.view === "atlas") X.step(0); }
      else if (k === "sun") { if (P.sun && P.view === "quiz") { st.sun = 1; X.step(2); } sunFx(); paintKey(); }
      else if (k === "guess") paintKey();
    },
    onAction(k) {
      if (k === "meas") measure(); else if (k === "cls") classify(); else if (k === "next") next();
      else if (k === "new") { st.seed = seed0(); st.qi = 0; st.meas = -1; st.sun = 0; SEQ = SEQ0(); drawQuiz(); paintKey(); X.note("Шинэ цуврал үүл (seed)"); }
      else if (k === "chk") score();
    },
    read: () => { const n = st.log.length, cN = st.log.filter((r) => r[1] === r[2]).length;
      return [["Үүл №", String(st.qi + 1)], ["Суурийн өндөр (хэмжигч)", st.meas >= 0 ? nf(st.meas, 0) : "—", "м"], ["Давхарга (суурийн өндрөөр)", st.meas >= 0 ? layerOf(st.meas) : "—"],
        ["Бүрхэц", cur ? `${cur.okt}/8` : "—", "окта"], ["Хур тунадас", cur ? cur.c.pr : "—"], ["Нарны дүр", P.sun && cur ? SUNT[cur.c.sun] : "—"], ["Зөв ангилсан", `${cN}/${n}`]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, qi: st.qi, meas: st.meas, sun: st.sun, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.qi = int(s.qi, 0, 999, 0); st.meas = num(s.meas, -1, 20000, -1); st.sun = s.sun ? 1 : 0;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 5).map((r) => [int(r[0], 0, 999, 0), oneOf(r[1], KEYS, "Cu"), oneOf(r[2], KEYS, "Cu"), r[3] ? 1 : 0, r[4] ? 1 : 0]);
      SEQ = SEQ0(); drawQuiz(); apply();
    },
  };
};

/* ======================= form — үүл үүсэх процесс (уулын энгэрийн өргөлт) ======================= */
// бичлэгч: GEN-ийн бөмбөлгийг шууд үүлэнд биш, жагсаалтад (дараа нь явцаар нь ил гаргана)
const REC = () => { const L = []; return { cz: Infinity, L, b: (...a) => L.push(["b", ...a]), v: (...a) => L.push(["v", ...a]), p: (...a) => L.push(["p", ...a]), f: (...a) => L.push(["f", ...a]) }; };
// LCL-ийг онолоор: холимгийн харьцаа хадгалан хуурай адиабатаар 5 м алхмаар өргөнө
function lclOf(T0, Td0, z0) { const w = wOf(es(Td0), pZ(z0)); let t = T0, z = z0; for (let k = 0; k < 3000; k++) { if (w >= wsat(t, pZ(z))) return z; t -= GD * 0.005; z += 5; } return NaN; }
M.form = (X, K, B, G) => {
  const P = X.p, NW = 129, NH = 33, SZ = 14, CELL = 70000 / (NW - 1), ZB = 1000, ZTOP = 12500, HX = 3, JC = (NH - 1) >> 1, DUR = 9, ZC = -0.5;
  const STB = ["тогтвортой (γ < Γm)", "нөхцөлт тогтворгүй (Γm < γ < Γd)", "тогтворгүй (γ > Γd)"];
  const st = { seed: seed0(), on: 0, ph: 0, n: 0, log: [] };
  const CC = new Map(), colC = (h) => { let c = CC.get(h); if (!c) CC.set(h, (c = X.col(h))); return c; };
  let TR = null, g = null, res = null, LST = [], cum = [], tot = 1, lastE = -1, gB = KIT.gate(8), gC = KIT.gate(4), gE = KIT.gate(10);
  const CK = clouds(K, G, { nb: 300, nv: 30, np: 160, nf: G.low ? 260 : 420, ps: 0.22, fs: 0.05 }), RN = G.parts(G.low ? 160 : 300, { size: 0.045, color: "#93c5fd" }), RP = [];
  const PM = K.own("#f97316", { e: "#f97316", ei: 0.45, r: 0.4 }), PAR = new T.Mesh(K.ballGeo(), PM); PAR.scale.setScalar(0.12); K.put(PAR);
  X.tag(PAR, "Агаарын бөөм — дотор нь термометр, чийгшил хэмжигч (радиозонд мэт)");
  const SKY = G.board(1024, 512, { w: 16, at: [0, 0, -2.75], tilt: 0, frame: false, title: "T–z диаграмм ба өндрийн хуваарь" });
  const TRAIL = K.trace(140, "#f97316", 0.02), SL = [0, 1, 2, 3].map(() => K.trace(48, "#e0f2fe", 0.007));
  const lP = K.label("", [0, 1, 0], { cls: "hot" }), lW = K.label("", [0, 1, 0], { wide: true }), lL = K.label("", [0, 1, 0], { wide: true }), lC = K.label("", [0, 1, 0]);
  const scr = (s) => { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.box(0.035, 0.42, 0.035, a * 0.13, 0, b * 0.09, "#64748b"); s.rbox(0.4, 0.28, 0.3, 0.02, 0, 0.42, 0, "#f8fafc")
    .box(0.42, 0.03, 0.32, 0, 0.7, 0, "#e2e8f0"); };
  const S1 = K.sculpt("gc-scr", scr), S2 = K.sculpt("gc-scr", scr); K.put(S1); K.put(S2);
  X.tag(S1, "Цаг уурын хайрцаг: салхин тал (хуурай, нойтон термометр)"); X.tag(S2, "Цаг уурын хайрцаг: салхин бус тал");
  const WA = G.arrow([-7.4, 1.0, ZC + 1.3], [-6.2, 1.0, ZC + 1.3], "#0284c7", 0.035); X.tag(WA.g.children[0], "Салхи баруунаас: агаар уулын энгэрээр өгсөнө");
  const xU = (u) => -SZ / 2 + SZ * u, zAlong = (u) => GK.bil(g, clamp(u, 0, 1) * (NW - 1), JC), yW = (z) => TR.yOf(z);
  const MA = [-10, 0, 10, 20, 30].map((t0) => { const a = []; let t = t0; for (let z = ZB; z <= ZTOP; z += 100) { a.push([t, z]); t -= gm(t, pZ(z)) * 0.1; } return a; });
  function ridge(seed, H) {
    const N = GK.noise(hash(seed, 3)), o = grid(NW, NH, 0, CELL);
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const u = i / (NW - 1), v = j / (NH - 1), d = (u - 0.5) / (u < 0.5 ? 0.17 : 0.11), m = 0.88 + 0.12 * N.fbm(v * 2.2, 0.3, { oct: 3 });
      const r = Math.exp(-d * d) * m * (1 + 0.07 * N.fbm(u * 6, v * 6, { oct: 4 })) + 0.025 * (1 + N.fbm(u * 9 + 3, v * 9, { oct: 3 }));
      o.a[j * NW + i] = ZB + (H - ZB) * Math.max(0, r); }
    return o;
  }
  function build() {
    g = ridge(st.seed, +P.H);
    if (!TR) TR = G.terrain(g, { size: SZ, hx: HX, at: [0, 0, ZC], color: "elev", zref: ZB, tag: "Уулын нуруу (70 км, босоо өсгөлт ×3) — баруунаас салхи" }); else TR.set(g);
    const y1 = gy(TR, xU(0.09), ZC + 0.9), y2 = gy(TR, xU(0.91), ZC + 0.9); S1.position.set(xU(0.09), y1, ZC + 0.9); S2.position.set(xU(0.91), y2, ZC + 0.9);
    SL.forEach((L, q) => { const h = [700, 2200, 4200, 7000][q], pts = []; for (let k = 0; k <= 48; k++) { const u = k / 48, zr = zAlong(u) - ZB; pts.push([xU(u), yW(ZB + h + zr * Math.exp(-h / 4500)), ZC]);
      } L.set(pts); });
    compute();
  }
  function compute() {
    const T0 = +P.T0, Td0 = tdRH(T0, +P.rh), gam = +P.gam, rain = !!P.rain, z0 = zAlong(0) + 150;
    // орчин: доод 3 км-т γ, дээш 6.5 °C/км, тропопауз (11 км)-аас дээш изотерм
    const env = (z) => T0 - gam * clamp(z - z0, 0, 3000) / 1000 - 6.5 * clamp(Math.min(z, 11000) - z0 - 3000, 0, 1e5) / 1000 + (z < z0 ? gam * (z0 - z) / 1000 : 0);
    let t = T0, z = z0, qt = wOf(es(Td0), pZ(z0)), lcl = qt >= wsat(T0, pZ(z0)) ? z0 : NaN, gmL = NaN, lfc = NaN, el = NaN, uL = NaN, wout = 0, zs0 = z0, uS = 0, tS = T0;
    const pts = [], push = (x) => { const p = pZ(z), ws = wsat(t, p), sat = qt >= ws - 1e-12, w = Math.min(qt, ws); pts.push([x, yW(z), z, t, sat ? t : tdE(w * p / (EPS + w)), sat ? 1 : 0]); };
    const stepZ = (dz) => { const n = Math.max(1, Math.ceil(Math.abs(dz) / 15)), h = dz / n;
      for (let q = 0; q < n; q++) { const p = pZ(z);
        if (qt >= wsat(t, p) - 1e-12) { t -= gm(t, p) * h / 1000; z += h; const ws2 = wsat(t, pZ(z)); if (rain && h > 0 && qt > ws2) { wout += qt - ws2; qt = ws2; } }
        else { t -= GD * h / 1000; z += h; if (!(lcl === lcl) && h > 0 && qt >= wsat(t, pZ(z))) { lcl = z; gmL = gm(t, pZ(z)); } } } };
    if (lcl === lcl) gmL = gm(T0, pZ(z0));
    push(xU(0)); const NS = 200; let uMx = 0, zMx = -1; for (let k = 0; k <= NS; k++) { const v = zAlong(k / NS); if (v > zMx) { zMx = v; uMx = k / NS; } }
    for (let k = 1; k <= NS; k++) { const u = k / NS, zs = zAlong(u) + 150, up = zs > z; stepZ(zs - z); push(xU(u));
      if (zs > zs0) { zs0 = zs; uS = u; tS = t; }
      if (up && u <= uMx + 1e-6 && lcl === lcl && t > env(z) + 0.05) { lfc = z; uL = u; break; } }
    if (lfc === lfc) { while (z < ZTOP) { stepZ(60); push(xU(uL)); if (t < env(z)) { el = z; break; } } if (!(el === el)) el = ZTOP; }
    const last = pts[pts.length - 1], conv = lfc === lfc, lclT = lclOf(T0, Td0, z0), gmT = gm(T0 - GD * (lclT - z0) / 1000, pZ(lclT));
    const gmRef = gmL === gmL ? gmL : gmT, stab = gam > GD ? 2 : gam > gmRef ? 1 : 0;
    res = { T0, Td0, z0, gam, lcl, lclT, lclA: lclT - z0, f125: 125 * (T0 - Td0), gmL: gmRef, lfc, el, uL, conv, uS, zS: zs0, tS, teS: env(zs0), tLee: conv ? NaN : last[3], stab,
      dF: conv ? NaN : last[3] - T0, env, wout: wout * 1000, tEl: conv ? last[3] : NaN, cloud: lcl === lcl, rain, kind: conv ? (el - lcl > 5000 && last[3] < -20 ? "Cb" : "Cu") : "cap" };
    res.kL = pts.findIndex((p) => p[5]); res.kS = pts.findIndex((p) => p[2] >= zs0 - 1e-6); if (conv) res.kS = 1e9;
    LST = pts; cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); tot = cum[cum.length - 1] || 1;
    cloudPlan(); lastE = -1; X.chartCfg({ series: [{ n: "Орчин", c: "#0f172a" }, { n: "Агаарын бөөм", c: "#ef4444" }, { n: "Шүүдэр цэг (бөөм)", c: "#2563eb" }] });
    X.plotSet(0, [z0, z0 + 3000, 11000, ZTOP].map((z) => [env(z), z / 1000])); frame(true);
  }
  // үүлний төлөвлөгөө: бөмбөлөг бүрт «гарч ирэх явц» (ph) онооно
  let PLAN = [];
  const phAt = (pred) => { for (let k = 0; k < LST.length; k++) if (pred(LST[k])) return cum[k] / tot; return 2; };
  function cloudPlan() {
    PLAN = []; RP.length = 0; const r = res; if (!r.cloud) return; const R = rx(hash(st.seed, Math.round(r.T0 * 10), Math.round(r.gam * 10), +P.rh, +P.H)), kL = LST.findIndex((p) => p[5]);
    const xL = LST[Math.max(0, kL)][0], xE = r.conv ? xU(r.uL) : xU(r.uS) + 0.3, yb0 = yW(r.lcl);
    // энгэрийн (орографик) үүл: LCL-ээс оройн дээгүүр 700 м хүртэл
    const top = yW(Math.max(r.lcl + 400, (r.conv ? r.lfc : r.zS) + 700));
    for (let x = xL; x <= xE; x += 0.13) { const ph = phAt((p) => p[0] >= x - 1e-6), yg = gy(TR, x, ZC) + 0.04, yb = Math.max(yb0, yg), n = Math.max(1, Math.ceil((top - yb) / 0.2));
      for (let k = 0; k < n; k++) { const h = n > 1 ? k / (n - 1) : 0.5; PLAN.push(["b", x + (R() - 0.5) * 0.1, yb + 0.08 + h * Math.max(0, top - yb - 0.12), ZC + (R() - 0.5) * 0.9, 0.17 + 0.07 * R(), 0.72,
        0.35 + 0.6 * h, "#6f7b8c", ph]); }
      if (r.rain && top - yb > 0.45) for (let k = 0; k < 9; k++) RP.push([x + (R() - 0.5) * 0.12, yb, yg, ZC + (R() - 0.5) * 0.8, R(), ph]); }
    if (r.conv) { const A = REC(), kk = r.kind, w = kk === "Cb" ? 0.62 : 0.7, xs = xU(r.uL), yk = HX * SZ / (NW - 1) / CELL * 1000;
      GEN[kk](A, { x: xs, z: ZC, w, y0: yW(0), yk, b: r.lcl / 1000, t: r.el / 1000, R, q: 1, gy: gy(TR, xs, ZC), d: 0.8 });
      for (const it of A.L) { const y = it[2]; PLAN.push([...it, it[0] === "f" ? phAt((p) => p[1] >= yb0 + 0.3) : phAt((p) => p[0] >= xs - 1e-6 && p[1] >= y - 0.05)]); } }
  }
  function frame(force) {
    const r = res, s = st.ph * tot; let k = 1; while (k < cum.length - 1 && cum[k] < s) k++;
    const a = LST[k - 1], b = LST[k] || a, f = clamp((s - cum[k - 1]) / ((cum[k] - cum[k - 1]) || 1), 0, 1), x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f), z = lerp(a[2], b[2], f), t = lerp(a[3], b[3], f);
    const td = lerp(a[4], b[4], f); st.cur = { k, x, y, z, t, td, sat: b[5] };
    const vis = st.on || st.ph > 0; PAR.visible = vis; PAR.position.set(x, y + 0.09, ZC); PM.color.copy(colC(KIT.ramp(clamp((t + 30) / 65, 0, 1)))); PM.emissive.copy(PM.color);
    lP.show(vis).at([x, y + 0.45, ZC]).set(`${nf(t, 1)} °C · Td ${nf(td, 1)} °C · ${nf(z, 0)} м`);
    const e = Math.round(st.ph * 400);
    if (force || e !== lastE && gE(1)) { lastE = e; CK.begin(); for (const it of PLAN) if (it[it.length - 1] <= st.ph) CK[it[0]](...it.slice(1, -1)); CK.end();
      const tr = []; for (let q = 0; q < k; q++) tr.push([LST[q][0], LST[q][1] + 0.09, ZC]); tr.push([x, y + 0.09, ZC]); const step = Math.max(1, Math.ceil(tr.length / 140));
      TRAIL.set(vis ? tr.filter((_, q) => q % step === 0 || q === tr.length - 1) : [], (q) => { const j = Math.min(LST.length - 1, q * step); return LST[j][5] ? "#7c3aed" : j > r.kS ? "#dc2626" : "#f97316"; });
      const reached = vis && r.cloud && r.kL >= 0 && k >= r.kL; lC.show(reached).at([LST[Math.max(0, r.kL)][0], yW(r.lcl) - 0.12, ZC + 0.6]).set(`Үүлний суурь ${nf(r.lcl, 0)} м (хөндийгөөс ${nf(r.lcl - r.z0, 0)} м)`); }
    const done = st.ph >= 1;
    lW.at([S1.position.x, S1.position.y + 1.0, S1.position.z]).set(`Салхин тал: ${nf(r.T0, 1)} °C · Td ${nf(r.Td0, 1)} °C`);
    lL.show(!r.conv).at([S2.position.x, S2.position.y + 1.0, S2.position.z]).set(done && !r.conv ? `Салхин бус тал: ${nf(r.tLee, 1)} °C (фён ${sgn(r.dF, 1)})` : "Салхин бус тал: —");
    if (force || gB(1)) paintB();
    if (force || gC(1)) { const pp = LST.slice(0, k).map((p) => [p[3], p[2] / 1000]).concat([[t, z / 1000]]); X.plotSet(1, vis ? pp : []);
      X.plotSet(2, vis ? LST.slice(0, k).filter((p) => !p[5]).map((p) => [p[4], p[2] / 1000]) : []); }
  }
  function paintB() {
    const r = res, c = SKY.ctx, W = SKY.cw, H = SKY.ch, py = (z) => H * (1 - (yW(z) - 0.06) / SKY.h), gr = c.createLinearGradient(0, 0, 0, H), k = st.cur ? st.cur.k : 0, vis = st.on || st.ph > 0;
    gr.addColorStop(0, "#1e3a8a"); gr.addColorStop(0.62, "#60a5fa"); gr.addColorStop(1, "#dbeafe"); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    for (let km = 1; km <= 12; km++) { const y = py(km * 1000); if (y < 8) break; c.fillStyle = "#ffffff"; c.fillRect(6, y - 1, 10, 2); tx(c, km + " км", 20, y, { s: 13, c: "#f8fafc", w: 700,
      halo: "rgba(15,23,42,.3)" }); }
    const X0 = 600, X1 = 1012, Ya = py(ZTOP), Yb = py(ZB), Tl = -60, Th = 40, px = (t) => X0 + (t - Tl) / (Th - Tl) * (X1 - X0);
    const hl = (z, col, s) => { const y = py(z); c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([9, 6]); c.beginPath(); c.moveTo(24, y); c.lineTo(X1, y); c.stroke(); c.setLineDash([]);
      tx(c, s, 60, y - 11, { s: 14, c: col, w: 800, halo: "rgba(15,23,42,.55)" }); };
    c.fillStyle = "rgba(248,250,252,.93)"; c.fillRect(X0 - 46, Ya - 30, X1 - X0 + 52, Yb - Ya + 34); tx(c, "T–z диаграмм (агаарын бөөм)", X0 - 40, Ya - 15, { s: 16, c: "#0f172a", w: 800 });
    c.save(); c.beginPath(); c.rect(X0, Ya, X1 - X0, Yb - Ya); c.clip(); c.lineWidth = 1;
    for (let t = -60; t <= 40; t += 10) { c.strokeStyle = t === 0 ? "#60a5fa" : "#e2e8f0"; c.beginPath(); c.moveTo(px(t), Ya); c.lineTo(px(t), Yb); c.stroke(); }
    for (let z = 2000; z <= 12000; z += 2000) { c.strokeStyle = "#e2e8f0"; c.beginPath(); c.moveTo(X0, py(z)); c.lineTo(X1, py(z)); c.stroke(); }
    c.strokeStyle = "rgba(217,119,6,.55)"; c.setLineDash([6, 5]); for (let t0 = -20; t0 <= 110; t0 += 10) { c.beginPath(); c.moveTo(px(t0), py(ZB)); c.lineTo(px(t0 - GD * (ZTOP - ZB) / 1000), py(ZTOP)); c.stroke(); }
    c.strokeStyle = "rgba(22,163,74,.6)"; for (const a of MA) { c.beginPath(); a.forEach(([t, z], q) => (q ? c.lineTo(px(t), py(z)) : c.moveTo(px(t), py(z)))); c.stroke(); } c.setLineDash([]);
    c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.beginPath(); [ZB, r.z0 + 3000, 11000, ZTOP].forEach((z, q) => (q ? c.lineTo(px(r.env(z)), py(z)) : c.moveTo(px(r.env(z)), py(z)))); c.stroke();
    if (vis) { c.lineWidth = 3.5; for (let q = 1; q <= Math.min(k, LST.length - 1); q++) { const p0 = LST[q - 1], p1 = LST[q]; c.strokeStyle = p1[5] ? "#7c3aed" : p1[2] < p0[2] ? "#dc2626" : "#f97316";
        c.beginPath(); c.moveTo(px(p0[3]), py(p0[2])); c.lineTo(px(p1[3]), py(p1[2])); c.stroke(); }
      c.strokeStyle = "#2563eb"; c.lineWidth = 2.5; c.setLineDash([5, 4]); c.beginPath(); let pen = false;
      for (let q = 0; q < Math.min(k, LST.length); q++) { const p0 = LST[q]; if (p0[5]) break; if (pen) c.lineTo(px(p0[4]), py(p0[2])); else { c.moveTo(px(p0[4]), py(p0[2])); pen = true; } } c.stroke();
        c.setLineDash([]); }
    c.restore();
    for (let t = -60; t <= 40; t += 20) tx(c, String(t), px(t), Yb + 12, { s: 12, c: "#334155", a: "center" });
    tx(c, "°C", X1 - 4, Yb - 10, { s: 12, c: "#334155", a: "right", w: 800 });
    const lg = [["#0f172a", `орчин: 0–3 км γ = ${nf(r.gam, 1)}, дээш 6.5 °C/км`], ["#d97706", "хуурай адиабат 9.8 °C/км"], ["#16a34a", "чийглэг адиабат"], ["#7c3aed", "үүлэн доторх бөөм"], ["#2563eb",
      "шүүдэр цэг (бөөм)"]];
    lg.forEach(([cl, s], q) => { const y = Ya + 14 + q * 18; c.fillStyle = cl; c.fillRect(X0 + 6, y - 3, 16, 5); tx(c, s, X0 + 28, y, { s: 12.5, c: "#0f172a", w: 700, halo: "#f8fafc" }); });
    const kk = vis && r.kL >= 0 && k >= r.kL;
    hl(r.zS, "#e2e8f0", `оргил ${nf(r.zS, 0)} м`); if (kk) hl(r.lcl, "#fde047", `үүлний суурь (LCL) ${nf(r.lcl, 0)} м`);
    if (r.conv && vis && st.ph >= 0.999) hl(r.el, "#fca5a5", `үүлний орой (тэнцвэрийн түвшин) ${nf(r.el, 0)} м`);
    SKY.dirty();
  }
  function finish() {
    const r = res, pred = +P.pred, err = Math.abs(pred - r.lclA) / Math.max(50, r.lclA) * 100; st.n++;
    const out = !r.cloud ? "үүл үүсээгүй (LCL оргилоос дээш)" : r.conv ? `конвекц: ${r.kind === "Cb" ? "Cb" : "Cu"}, орой ${nf(r.el, 0)} м` : `оройн үүл, фён ${sgn(r.dF, 1)} °C`;
    X.row([st.n, nf(r.T0, 1), nf(r.Td0, 1), nf(r.T0 - r.Td0, 1), nf(r.f125, 0), nf(r.lclA, 0), nf(pred, 0), nf(err, 0) + " %", nf(r.gam, 1), STB[r.stab].split(" (")[0], out]);
    st.log.push([+r.T0.toFixed(2), +r.Td0.toFixed(2), +r.lclA.toFixed(0), pred, r.gam, r.conv ? 1 : 0, r.conv || !r.cloud ? 0 : +r.dF.toFixed(2), r.rain ? 1 : 0, +P.H, +r.gmL.toFixed(2), r.cloud ? 1 : 0]);
    if (st.log.length > 40) st.log.shift();
    X.note(!r.cloud ? "Бөөм LCL хүрээгүй — үүл үүсээгүй" : r.conv ? `Тогтворгүй агаар: бөөм ${nf(r.lfc, 0)} м-ээс чөлөөтэй өгсөж ${nf(r.el, 0)} м хүрэв` : `Салхин бус талд ${nf(r.tLee, 1)} °C (фён ${sgn(r.dF, 1)} °C)`);
    X.step(2); if (r.conv) X.step(3); if (!r.conv && r.cloud) X.step(4);
  }
  function score() {
    const Lg = st.log, sp = new Set(Lg.map((r) => Math.round((r[0] - r[1]) / 2))), good = Lg.filter((r) => Math.abs(r[3] - r[2]) <= 0.15 * Math.max(100, r[2])).length;
    const cv = Lg.some((r) => r[5]), sb = Lg.some((r) => !r[5] && r[10]), fr = Lg.filter((r) => !r[5] && r[10] && r[7]).map((r) => r[6]), fn = Lg.filter((r) => !r[5] && r[10] && !r[7]).map((r) => r[6]);
    const c1 = sp.size >= 3, c2 = good >= 2, c3 = cv && sb, c4 = fr.some((d) => d > 1) && fn.length > 0, c5 = new Set(Lg.map((r) => r[8] + "|" + r[4])).size >= 2;
    const gms = Lg.map((r) => r[9]).filter((v) => v > 0), c6 = gms.length >= 2 && Math.max(...gms) - Math.min(...gms) >= 0.5;
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 10 : 0) + (c6 ? 10 : 0), mx = (a) => (a.length ? Math.max(...a) : NaN);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} T − Td-ийн ${sp.size} өөр утгаар бөөм хөөргөсөн (≥ 3, 20)<br>${ok(c2)} LCL-ийг 125·(T − Td)-ээр ±15 % таамагласан: ${good} удаа (≥ 2, 20)<br>` +
      `${ok(c3)} Тогтвортой (оройн үүл) ба тогтворгүй (конвекц) хоёуланг ажигласан (20)<br>${ok(c4)} Фён: хур тунадастай ${sgn(mx(fr), 1)} °C, хур тунадасгүй ${sgn(mx(fn), 1)} °C (20)<br>` +
      `${ok(c5)} Уулын өндөр эсвэл орчны градиентийг өөрчилсөн (10)<br>${ok(c6)} Γm температураас хамаарахыг харьцуулсан: ${gms.length ? nf(Math.min(...gms), 1) + "–" + nf(Math.max(...gms), 1) : "—"} °C/км (10)<br>` +
      "Лавлах: Γd = 9.8 °C/км; Γm ≈ 4–5 (халуун, чийглэг) … 7–9 °C/км (хүйтэн); LCL ≈ 125·(T − Td) м (Эспи); фён — салхин талд уур нь хур тунадсаар алдагдсан агаар хуурай адиабатаар халж буух.");
    X.step(5);
  }
  return {
    title: "Үүл үүсэх процесс: уулын энгэрээр агаар өргөгдөж адиабат хөргөлт, конденсацын түвшин",
    goal: "Баруунаас салхилж уулын энгэрээр өгсөх <b>агаарын бөөмийн</b> температурыг хуурай (9.8 °C/км) ба чийглэг (~6 °C/км) адиабат градиентаар хянаж, <b>конденсацын түвшин (LCL)</b>-ийг " +
      "125·(T − Td)-ээр таамаглан шалгах; орчны градиентаар <b>тогтвортой ба тогтворгүй</b> агаарыг ялгаж, салхин бус талын <b>фён</b>-ийг хэмжих.",
    kit: ["Уулын нурууны 3D загвар (70 км, босоо ×3)", "Агаарын бөөм (термометр, чийгшил хэмжигч)", "Цаг уурын 2 хайрцаг (салхин ба салхин бус тал)", "T–z диаграмм (хуурай, чийглэг адиабат)", "Урсгалын шугам"],
    theory: "<b>Адиабат хөргөлт:</b> өгсөх агаар тэлж дотоод энерги нь буурна. Ханаагүй бөөм Γd = g/c<sub>p</sub> ≈ 9.8 °C/км; ханасан бөөмд уур конденсацлахад ялгарах далд дулаанаар " +
      "Γm = g(1 + L·r<sub>s</sub>/(R<sub>d</sub>T))/(c<sub>p</sub> + L²r<sub>s</sub>ε/(R<sub>d</sub>T²)) ≈ 4–7 °C/км (дунд тропосферт ~6).<br>" +
      "<b>Конденсацын түвшин:</b> өгсөхөд шүүдэр цэг ~1.8 °C/км-ээр буурдаг тул T ба Td нь (9.8 − 1.8) = 8 °C/км-ээр ойртож, LCL ≈ 125·(T − Td) м.<br>" +
      "<b>Тогтвортой байдал</b> (орчны градиент γ): γ < Γm — тогтвортой (давхарга, оройн үүл); Γm < γ < Γd — нөхцөлт тогтворгүй (LCL-ээс дээш бөөм орчноосоо дулаан болбол чөлөөт " +
      "конвекцын түвшин LFC-ээс бөөн үүл, Cb); γ > Γd — тогтворгүй.<br><b>Фён:</b> салхин талд уур нь хур тунадсаар алдагдсан агаар салхин бус талд хуурай адиабатаар халж бууна. " +
      "Уулын хэлбэр, бөөмийн зам (гадаргаас 150 м) — сургалтын загвар.",
    safety: "Компьютерийн загвар. Ууланд конденсацын түвшин хүрэхэд үүл, манан гэнэт үүсэж харагдац буурна; нөхцөлт тогтворгүй өдөр үдээс хойш аянга цахилгаан ихсэнэ — уулын ажилд " +
      "өглөө эрт гарч, Cb үүсэхэд оргил, хяраас бууна. Фёны хуурай халуун салхи хээрийн түймрийн аюулыг өсгөнө.",
    steps: ["Хөндийн T ба чийгшлээр шүүдэр цэгийг (Td) уншиж, 125·(T − Td)-ээр үүлний суурийг таамаглана.", "«Бөөм хөөргөх» — бөөм энгэрээр өгсөж хуурай, чийглэг адиабатаар хөргөхийг диаграммаас харна.",
      "LCL-ийг таамагтайгаа харьцуулж, T − Td-ийн 3 өөр утгаар давтана.", "Орчны градиентийг 9–10 °C/км болгож тогтворгүй агаарт конвекц (Cu, Cb)-ийг ажиглана.",
      "Тогтвортой агаарт хур тунадастай ба хур тунадасгүй үед салхин бус талын фёныг хэмжинэ.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "T0", n: "Хөндийн агаарын температур", u: "°C", min: 0, max: 35, step: 0.5, v: 22 },
      { k: "rh", n: "Харьцангуй чийгшил", u: "%", min: 20, max: 98, step: 1, v: 55 },
      { k: "gam", n: "Орчны температурын градиент γ (доод 3 км)", u: "°C/км", min: 4, max: 11, step: 0.5, v: 6.5 },
      { k: "H", n: "Уулын оройн өндөр", u: "м", min: 2000, max: 4500, step: 100, v: 3300 },
      { k: "rain", n: "Салхин талд хур тунадас унана", bool: true, v: true },
      { k: "pred", n: "Таны таамаг: үүлний суурь (хөндийгөөс дээш)", u: "м", min: 0, max: 5000, step: 50, v: 1500 },
    ],
    actions: [{ k: "go", n: "Бөөм хөөргөх", icon: "play", pri: true }, { k: "fin", n: "Шууд дуусгах", icon: "arrow" }, { k: "new", n: "Шинэ уул", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Температур, °C", y: "Өндөр, км", type: "line", series: [{ n: "Орчин", c: "#0f172a" }, { n: "Агаарын бөөм", c: "#ef4444" }, { n: "Шүүдэр цэг (бөөм)", c: "#2563eb" }] },
    cols: ["№", "T, °C", "Td, °C", "T − Td", "125·Δ, м", "LCL, м", "Таамаг, м", "Алдаа", "γ, °C/км", "Агаар", "Үр дүн"],
    view: K.view({ w: 15.2, h: 8.0, target: [0, 3.3, -0.4], dir: [0, 0.32, 1] }),
    reset() { st.seed = seed0(); st.on = 0; st.ph = 0; st.n = 0; st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "pred") { X.step(0); return; }
      st.on = 0; st.ph = 0; if (k === "H") build(); else compute();
      if (k === "gam" && +P.gam >= 9) X.step(3);
    },
    onAction(k) {
      if (k === "go") { st.ph = 0; st.on = 1; compute(); X.step(1); X.note(`Бөөм хөөргөв: T = ${nf(res.T0, 1)} °C, Td = ${nf(res.Td0, 1)} °C`); }
      else if (k === "fin") { if (!st.on) { X.note("Эхлээд «Бөөм хөөргөх»", true); return; } st.ph = 1; st.on = 0; frame(true); finish(); }
      else if (k === "new") { st.seed = seed0(); st.on = 0; st.ph = 0; build(); X.note("Шинэ уулын хэлбэр (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (!res) return; if (st.on) { st.ph = Math.min(1, st.ph + dt / DUR); if (st.ph >= 1) { st.on = 0; frame(true); finish(); } else frame(false); }
      RN.g.visible = RP.length > 0 && st.ph > 0;
      if (RN.g.visible) { const t = performance.now() / 1000; let i = 0;
        for (const [x, y0, y1, z, o, ph] of RP) { if (i >= RN.n) break; if (ph > st.ph) { RN.hide(i++); continue; } const f = (t * 0.9 + o) % 1; RN.set(i++, x, y0 - f * (y0 - y1), z); }
        for (; i < RN.n; i++) RN.hide(i); RN.flush(); } },
    read: () => { const r = res, c = st.cur, vis = st.on || st.ph > 0, reached = !!(vis && r && r.cloud && c && r.kL >= 0 && c.k >= r.kL);
      return [["Шүүдэр цэг Td", nf(r?.Td0, 1), "°C"], ["T − Td", nf(r ? r.T0 - r.Td0 : NaN, 1), "°C"], ["Бөөмийн өндөр", vis ? nf(c?.z, 0) : "—", "м"], ["Бөөмийн температур", vis ? nf(c?.t, 1) : "—", "°C"],
        ["Конденсацын түвшин (хөндийгөөс)", reached ? nf(r.lcl - r.z0, 0) : "—", "м"], ["Чийглэг градиент Γm (LCL)", nf(r?.gmL, 1), "°C/км"], ["Агаар", r ? STB[r.stab] : "—"],
        ["Салхин бус талын T", st.ph >= 1 && r && !r.conv ? nf(r.tLee, 1) : "—", "°C"]]; },
    busy: () => !!st.on,
    snap: () => pack({ seed: st.seed, on: st.on, ph: st.ph, n: st.n, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.on = s.on ? 1 : 0; st.ph = num(s.ph, 0, 1, 0); st.n = int(s.n, 0, 9999, 0);
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 11).map((r) => [num(r[0], -50, 60, 20), num(r[1], -60, 60, 10), num(r[2], -100, 20000, 0), num(r[3], 0, 5000, 0),
        num(r[4], 0, 20, 6.5), r[5] ? 1 : 0, num(r[6], -30, 40, 0), r[7] ? 1 : 0, num(r[8], 0, 9000, 3000), num(r[9], 0, 15, 6), r[10] ? 1 : 0]);
      if (sd !== st.seed || !g) { st.seed = sd; build(); } else compute();
    },
  };
};

/* ======================= precip — үүлний дусал, мөсөн талст ургах ======================= */
const DEMX = (() => { let m = 0; for (let t = -40; t <= 0; t += 0.1) m = Math.max(m, es(t) - esi(t)); return m; })(); // ≈ 0.27 гПа (−12 °C)
const vL = (R) => Math.min(1.19e8 * R * R, 8e3 * R, 220 * Math.sqrt(R), 9.2);   // дуслын унах хурд, м/с (R — м; Стокс, шугаман, √R — Рожерс, Яу)
// Накаягийн диаграм: талстын хэлбэр температураас
const HAB = [[0, -4, "plate", "ялтас"], [-4, -6, "needle", "зүү"], [-6, -10, "column", "багана"], [-10, -12, "plate", "ялтас"], [-12, -16, "dend", "одон (дендрит)"],
  [-16, -22, "plate", "ялтас"], [-22, -99, "column", "багана"]];
const habOf = (t) => HAB.find((h) => t <= h[0] && t > h[1]) || HAB[6];
const HM = { plate: 1, needle: 1.15, column: 0.85, dend: 1.3 };
const WMO = (i) => (!(i > 0) ? "—" : i < 2.5 ? "сул" : i < 10 ? "дунд зэрэг" : i < 50 ? "хүчтэй" : "аадар (маш хүчтэй)");
M.precip = (X, K, B, G) => {
  const P = X.p, YK = 0.8, CXc = -4.4, CZc = -1.5, CUT = -1.3, MZ = -0.85, GX = -3.9, GZ = 0.9, HX0 = -0.9, HZ0 = 0.9, KI = 208, TMAX = 5400, TRN = 900, SR = 20;
  const st = { seed: seed0(), on: 0, t: 0, acc: 0, n: 0, log: [] };
  const CC = new Map(), colC = (h) => { let c = CC.get(h); if (!c) CC.set(h, (c = X.col(h))); return c; };
  let rnC = "", d = null, PD = null, PI = null, mm = 0, tG = NaN, SD = [], SI = [], TD = [], TI = [], vt = 0, cw = 1;
  const gB = KIT.gate(4), gC = KIT.gate(4), gV = KIT.gate(15), gT = KIT.gate(8);
  const g0 = strip(11, "plain", 97, 25, 30), GT = G.terrain(g0, { size: 16, hx: 2, at: [0, 0, -1], color: "elev", tag: "Хээрийн ажиглалтын талбай (үүлний суурь газраас 1 км)" });
  const Y0 = GT.yOf(gstats(g0).mean), YB = Y0 + YK, yZ = (z) => YB + z / 1000 * YK;
  const CK = clouds(K, G, { nb: 420, nv: 30, np: 160, nf: 40, ps: 0.2, fs: 0.05 }); CK.cz = CUT;
  // температурын түвшин: 0 °C, −12 °C (Бержероны оргил), −40 °C (зөвхөн мөс)
  const LV = [[0, "#f59e0b", "0 °C"], [-12, "#a855f7", "−12 °C"], [-40, "#38bdf8", "−40 °C"]].map(([t, c, s]) => {
    const m = new T.Mesh(K.geo("gc-disc", () => new T.CylinderGeometry(1, 1, 0.012, 40)), K.own(c, { op: 0.32, e: c, ei: 0.4 })); m.renderOrder = 3; K.put(m);
    X.tag(m, ["0 °C — хайлах түвшин: доор нь цас, мөс хайлна", "−12 °C — Бержероны процесс хамгийн хүчтэй", "−40 °C — зөвхөн мөс (гомоген хөлдөлт)"][t === 0 ? 0 : t === -12 ? 1 : 2]);
    return { t, m, l: K.label(s, [0, 1, 0]) }; });
  const KM = []; for (let k = 0; k <= 11; k++) { const s = K.text(k ? `${k} км` : "газар", { h: 0.26, color: "#0f172a", bg: "#f1f5f9", bold: true }); K.put(s); KM.push(s); }
  // үүлэн доторх 2 бөөм: дусал ба мөсөн талст (траектор)
  const mD = K.own("#2563eb", { e: "#1d4ed8", ei: 0.5, r: 0.2 }), MD = new T.Mesh(K.ballGeo(), mD); MD.scale.setScalar(0.08); K.put(MD);
  const MI = K.sculpt("gc-hexm", (s) => s.cyl(1, 1, 0.3, 0, -0.15, 0, "#f5f3ff", { seg: 6 }).cyl(0.45, 0.45, 0.34, 0, -0.17, 0, "#7c3aed", { seg: 6 })); MI.scale.setScalar(0.1); MI.rotation.x = 1.1; K.put(MI);
  X.tag(MD, "Ажиглаж буй усан дусал (үүлэн доторх байрлал)"); X.tag(MI, "Ажиглаж буй мөсөн талст");
  const TRD = K.trace(150, "#2563eb", 0.012), TRI = K.trace(150, "#7c3aed", 0.012);
  const RN = G.parts(G.low ? 140 : 260, { size: 0.05, color: "#93c5fd" }), RR = rx(91), RO = Array.from({ length: RN.n }, () => [RR(), RR(), RR()]);
  // хур тунадас хэмжигч (юүлүүр + хэмжүүр шил)
  const gy0 = gy(GT, GX, GZ), GA = K.sculpt("gc-gauge", (s) => s.cyl(0.03, 0.03, 0.5, 0, 0, 0, "#64748b").cyl(0.13, 0.13, 0.42, 0, 0.5, 0, "#e2e8f0").cyl(0.17, 0.12, 0.12, 0, 0.92, 0, "#94a3b8", { open: true })
    .cyl(0.15, 0.15, 0.02, 0, 0, 0, "#475569"));
  K.put(GA, GX, gy0, GZ); X.tag(GA, "Хур тунадас хэмжигч: 15 минутын хур, мм → эрчим мм/ц");
  const TUBE = new T.Mesh(K.geo("gc-tube", () => new T.CylinderGeometry(0.065, 0.065, 0.9, 20, 1, true).translate(0, 0.45, 0)), K.own("#e0f2fe", { op: 0.25, side: 1, r: 0.1 }));
  const WAT = new T.Mesh(K.geo("gc-wat", () => new T.CylinderGeometry(0.055, 0.055, 1, 16).translate(0, 0.5, 0)), K.own("#2563eb", { e: "#1e40af", ei: 0.3, op: 0.85 }));
  K.put(TUBE, GX + 0.3, gy0, GZ); K.put(WAT, GX + 0.3, gy0 + 0.005, GZ); TUBE.renderOrder = 4; X.tag(TUBE, "Хэмжүүр шил: 0–30 мм");
  // томруулсан камер: үүлний дуслууд, ажиглаж буй дусал, талст, уурын урсгал
  const cy0 = gy(GT, HX0, HZ0), CHB = K.sculpt("gc-cham", (s) => s.rbox(2.3, 0.22, 2.3, 0.06, 0, 0, 0, "#334155").tor(1.02, 0.03, 0, 2.66, 0, "#94a3b8", { rx: Math.PI / 2, seg: 44 })
    .tor(1.02, 0.035, 0, 0.24, 0, "#94a3b8", { rx: Math.PI / 2, seg: 44 }));
  K.put(CHB, HX0, cy0, HZ0); const GLS = new T.Mesh(K.geo("gc-glass", () => new T.CylinderGeometry(1.02, 1.02, 2.42, 40, 1, true).translate(0, 1.21, 0)), K.own("#dbeafe", { op: 0.22, side: 1, r: 0.05,
    e: "#bfdbfe", ei: 0.25 }));
  GLS.renderOrder = 4; K.put(GLS, HX0, cy0 + 0.23, HZ0); X.tag(CHB, "Томруулсан хэсэг (≈ 1 мм³ агаар, логарифм масштаб)");
  const CY = cy0 + 1.45, DXp = HX0 - 0.42, IXp = HX0 + 0.42, CZp = HZ0 + 0.2, CHH = 2.3;
  const DR = G.parts(G.low ? 110 : 200, { size: 0.075, color: "#93c5fd" }), VP = G.parts(60, { size: 0.045, color: "#f0f9ff" });
  const RC = rx(17), DP = Array.from({ length: DR.n }, () => { const a = RC() * TAU, q = 0.92 * Math.sqrt(RC()); return [Math.cos(a) * q, RC() * CHH, Math.sin(a) * q, RC()]; });
  const DM = new T.Mesh(K.ballGeo(), K.own("#3b82f6", { e: "#1e3a8a", ei: 0.25, r: 0.12 })); K.put(DM, DXp, CY, CZp);
  const ice = "#e0f2fe", HG = {
    plate: K.sculpt("gc-plate", (s) => s.cyl(1, 1, 0.12, 0, -0.06, 0, ice, { seg: 6 }).cyl(0.6, 0.6, 0.14, 0, -0.07, 0, "#bae6fd", { seg: 6 })),
    needle: K.sculpt("gc-needle", (s) => s.cyl(0.08, 0.08, 2, 0, -1, 0, ice, { seg: 6 })),
    column: K.sculpt("gc-col", (s) => s.cyl(0.36, 0.36, 1.5, 0, -0.75, 0, ice, { seg: 6 }).cyl(0.2, 0.2, 1.52, 0, -0.76, 0, "#bae6fd", { seg: 6 })),
    dend: K.sculpt("gc-dend", (s) => { s.cyl(0.18, 0.18, 0.08, 0, -0.04, 0, ice, { seg: 6 });
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, ca = Math.sin(a), sa = Math.cos(a); s.box(0.09, 0.05, 1, ca * 0.5, -0.025, sa * 0.5, ice, { ry: a });
        for (const f of [0.45, 0.72]) for (const q of [-1, 1]) { const b = a + q * Math.PI / 3; s.box(0.06, 0.04, 0.3, ca * f + Math.sin(b) * 0.15, -0.02, sa * f + Math.cos(b) * 0.15, ice, { ry: b }); } } }),
    grau: K.sculpt("gc-grau", (s) => { s.sph(0.9, 0, 0, 0, "#f1f5f9", { seg: 8 }); for (let k = 0; k < 10; k++) { const a = k * 2.4, h = Math.cos(k * 1.7); s.sph(0.32, Math.cos(a) * 0.8 * Math.sqrt(1 - h * h),
      h * 0.8, Math.sin(a) * 0.8 * Math.sqrt(1 - h * h), "#e2e8f0", { seg: 6 }); } }),
    melt: new T.Mesh(K.ballGeo(), K.own("#60a5fa", { e: "#1e3a8a", ei: 0.25, r: 0.12 })) };
  const CRY = K.group(...Object.values(HG)); K.put(CRY, IXp, CY, CZp); X.tag(HG.plate, "Мөсөн талст (Накаягийн хэлбэр)");
  const BD = K.beam([0, 0, 0], [0, 1, 0], { c: "#2563eb", r: 0.006, op: 0.35 }), BI = K.beam([0, 0, 0], [0, 1, 0], { c: "#7c3aed", r: 0.006, op: 0.35 });
  const lS = K.label("", [CXc, 6, CZc], { cls: "hot" });
  const lD = K.label("", [DXp, CY - 0.62, CZp], { wide: true }), lI = K.label("", [IXp, CY + 0.62, CZp], { wide: true }), lG = K.label("", [GX + 0.15, gy0 - 0.2, GZ + 0.35], { wide: true });
  K.label("Томруулсан хэсэг (лог. масштаб)", [HX0, cy0 + 2.95, HZ0], { wide: true });
  const PB = G.board(1024, 640, { w: 7.4, at: [3.9, 0.35, -2.9], tilt: 0, title: "Бержероны процесс ба Накаягийн диаграм" });
  const sz = (r) => 0.035 + 0.085 * Math.log10(Math.max(1, r));
  function derive() {
    const Tb = +P.Tb, H = +P.H * 1000, w = +P.w, N = +P.N, lwc = +P.lwc, Tt = Tb - 0.006 * H;
    const rc = Math.cbrt(3 * lwc * 1e-3 / (4 * Math.PI * 1000 * N * 1e6)) * 1e6, S = clamp(0.3 * Math.pow(w, 0.75) * Math.sqrt(200 / N), 0.05, 1.5);
    const zi = P.ice && Tt <= -10 ? Math.max(0, (Tb + 10) / 0.006) : NaN, kind = H >= 6000 && w >= 2.5 ? "Cb" : w >= 1 ? "Cu" : H >= 2000 ? "Ns" : "Sc";
    return { Tb, H, w, N, lwc, Tt, rc, S, eC: clamp((rc - 3) / 6, 0.15, 1), dq: Math.max(0, wsat(Tb, pZ(1500)) - wsat(Tt, pZ(1500 + H))), zi, kind, Tg: Tb + 6.5 };
  }
  const mkP = (r, z, ph) => ({ r, z, ph, ice0: ph, fr: 0, done: 0, tOut: NaN, tArr: NaN, vOut: 0, melt: 0, v: 0, T: d.Tb - 0.006 * z, xi: 0, rk: 0, rb: 0, E: 0 });
  const vI = (p) => { const D = 2 * p.r / 1000; return Math.min(40, lerp(Math.min(1.4, 0.75 * Math.pow(D, 0.3)), 1.3 * Math.sqrt(D) * (1 + D / 10), p.fr)); };
  const tp = (p, x) => { let z = p.z; if (p.done === 1) z = -Math.min(1000, (st.t - p.tOut) * p.vOut); return [x, yZ(z), MZ]; };
  function restart() {
    d = derive(); st.t = 0; st.acc = 0; mm = 0; tG = NaN; PD = mkP(Math.max(2, d.rc), 0, 0); PI = d.zi === d.zi ? mkP(5, d.zi, 1) : null;
    SD = [[0, PD.r]]; SI = PI ? [[0, PI.r]] : []; TD = [tp(PD, CXc - 0.3)]; TI = PI ? [tp(PI, CXc + 0.3)] : [];
  }
  // бөөмийн 1 алхам (dt, с): конденсац, мөргөлдөж нийлэх, Бержерон, хүрэмдэлт, хайлалт, унах
  function stepP(p, dt) {
    if (p.done) return; const T = d.Tb - 0.006 * p.z; p.T = T; let V;
    if (p.ph === 0 && T < -38) p.ph = 1;                                             // гомоген хөлдөлт
    if (p.ph === 0) {
      const xi = 0.62 * d.S * clamp(1 + 0.02 * T, 0.5, 1.4); p.r = Math.sqrt(p.r * p.r + 2 * xi * dt); p.xi = xi;
      const E = 0.9 * Math.pow(clamp((p.r - 12) / 38, 0, 1), 0.8) * d.eC; V = vL(p.r * 1e-6); p.rk = E * d.lwc * V * 0.25; p.E = E; p.r = Math.min(3000, p.r + p.rk * dt); V = vL(p.r * 1e-6);
    } else if (T > 0 && !(p.fr > 0.5 && p.r >= 2500)) { p.r *= Math.cbrt(lerp(0.15, 0.6, p.fr)); p.ph = 0; p.melt = 1; V = vL(p.r * 1e-6); }
    else {
      if (T > 0) p.r -= 0.05 * T * dt; // мөндөр хэсэгчлэн хайлна
      else { const f = T > -40 ? (es(T) - esi(T)) / DEMX : 0.03, hm = p.fr > 0.5 ? 0.3 : HM[habOf(T)[2]], r0 = p.r; p.rb = KI * f * hm; p.r = Math.sqrt(p.r * p.r + 2 * p.rb * dt); p.fr *= (r0 / p.r) ** 3; }
      V = vI(p);
      if (p.r > 100 && T < 0 && T > -40) { const Er = 0.6 * clamp((p.r - 100) / 300, 0, 1), dr = Er * d.lwc * V * 0.25 * lerp(3.3, 1.2, p.fr) * dt, r3 = p.r ** 3, n3 = (p.r + dr) ** 3;
        p.fr = clamp((p.fr * r3 + n3 - r3) / n3, 0, 1); p.r = Math.min(25000, p.r + dr); p.rk = dr / dt; }
      V = vI(p);
    }
    p.v = V; p.z += (d.w - V) * dt;
    if (p.z < 0) { p.done = 1; p.z = 0; p.tOut = st.t; p.vOut = Math.max(0.3, p.ph === 0 ? vL(p.r * 1e-6) : V); p.tArr = st.t + 1000 / p.vOut; }
    else if (p.z > d.H) { p.done = 2; p.z = d.H; p.tOut = st.t; }
  }
  const pList = () => (PI ? [PD, PI] : [PD]);
  function effOf(p) { const k = 1 / (1 + 0.15 * d.w); return p.ice0 ? 0.5 * k : 0.45 * d.eC * clamp(d.lwc / 1.5, 0.3, 1) * k; }
  const inten = () => { let e = 0; for (const p of pList()) if (p.done === 1 && st.t >= p.tArr) e = Math.max(e, effOf(p)); return 3600 * d.w * d.dq * e; };
  function gType(p) {
    const tg = d.Tg;
    if (p.ph === 1) return p.fr > 0.5 && p.r >= 2500 ? ["hail", "мөндөр"] : tg > 2.5 ? ["rain", "бороо (цас хайлж)"] : tg > 0.5 ? ["wet", "нойтон цас"] : p.fr > 0.5 ? ["grau", "цасан бөөрөнхий"] : ["snow", "цас"];
    if (p.r < 250) return tg < 0 ? ["fzdz", "хүйтэн шивэрээ"] : ["dz", "шивэрээ"];
    return tg < 0 ? ["fzra", "хүйтэн бороо"] : [p.melt ? "rainm" : "rain", p.melt ? "бороо (хайлсан цас)" : "бороо"];
  }
  const kinds = () => { const a = []; for (const p of pList()) if (p.done === 1 && st.t >= p.tArr) { const g = gType(p); if (!a.some((q) => q[0] === g[0])) a.push(g); } return a; };
  const SOL = ["hail", "grau", "snow", "wet"], kKey = (a) => (a.find((g) => SOL.includes(g[0])) || a[0] || ["none"])[0], kTxt = (a) => a.map((g) => g[1]).join(", ");
  const first = () => { let b = null; for (const p of pList()) if (p.done === 1 && (!b || p.tArr < b.tArr)) b = p; return b; };
  function step(quiet) {
    st.t += 1; for (const p of pList()) stepP(p, 1);
    const f = first(); if (f && st.t >= f.tArr) { if (!(tG === tG)) tG = f.tArr; if (st.t <= tG + TRN) mm += inten() / 3600; }
    if (st.t % SR === 0) { SD.push([st.t, PD.r]); if (PI) SI.push([st.t, PI.r]); TD.push(tp(PD, CXc - 0.3)); if (PI) TI.push(tp(PI, CXc + 0.3));
      if (SD.length > 400) { SD.shift(); SI.shift(); } if (TD.length > 149) { TD.shift(); TI.shift(); } }
    if (st.t >= TMAX) for (const p of pList()) if (!p.done) { p.done = 3; p.tOut = st.t; }
    const all = pList().every((p) => p.done), pend = pList().some((p) => p.done === 1 && st.t < p.tArr);
    if (((all && !pend) && (!(tG === tG) || st.t >= tG + TRN)) || st.t >= TMAX + TRN + 1500) { st.on = 0; if (!quiet) finish(); }
  }
  const tTxt = (p) => (!p ? "мөсгүй" : p.done === 1 ? nf(p.tArr / 60, 0) : p.done === 2 ? "оройгоор гарав" : p.done === 3 ? "> 90" : "…");
  function finish() {
    const f = first(), I = inten(), ks = kinds(), gt = f ? [kKey(ks), kTxt(ks) || gType(f)[1]] : null, iceF = !!(f && f.ice0); st.n++;
    X.row([st.n, `${nf(d.Tb, 0)} / ${nf(d.Tt, 0)}`, nf(d.H / 1000, 1), nf(d.w, 1), nf(d.N, 0), nf(d.lwc, 1), tTxt(PD), tTxt(PI), gt ? gt[1] : "хур тунадасгүй", nf(mm, 1), nf(I, 1), WMO(I)]);
    st.log.push([d.Tb, +d.Tt.toFixed(1), d.H / 1000, d.w, d.N, d.lwc, PD.done === 1 ? +(PD.tArr / 60).toFixed(1) : -PD.done, PI ? (PI.done === 1 ? +(PI.tArr / 60).toFixed(1) : -PI.done) : -9,
      gt ? gt[0] : "none", +I.toFixed(2), +mm.toFixed(2), iceF ? 1 : 0]);
    if (st.log.length > 40) st.log.shift();
    X.note(!f ? (PD.done === 2 ? "Дусал бороо болох хэмжээнд хүрэлгүй үүлний оройгоор гарав — үүл нимгэн эсвэл дусал жижиг" : "90 минутад хур тунадас үүсээгүй")
      : `${gt[1]} — ${iceF ? "Бержероны (мөсөн) процесс" : "мөргөлдөж нийлэх (дулаан) процесс"}; 15 минутад ${nf(mm, 1)} мм → ${nf(I, 1)} мм/ц (${WMO(I)})`, !f);
    if (f && !iceF && PD.done === 1) X.step(1); if (iceF) X.step(2);
    if (st.log.some((r) => r[4] <= 150) && st.log.some((r) => r[4] >= 600)) X.step(3); if (f) X.step(4);
  }
  function drawCloud() {
    const A = REC(), R = rx(hash(st.seed, 5)), w = { Cb: 1.05, Cu: 1.5, Ns: 1.9, Sc: 1.9 }[d.kind]; cw = w;
    GEN[d.kind](A, { x: CXc, z: CZc, w, y0: Y0, yk: YK, b: 1, t: 1 + d.H / 1000, R, q: (G.low ? 0.6 : 1) * (d.kind === "Cu" ? 2.4 : 1.3), gy: Y0, d: 0.7 });
    CK.begin(); for (const it of A.L) { if (it[0] === "f") continue;
      if (it[0] === "b" && it[7] !== "#4b5563") { const T0 = d.Tb - 0.006 * (it[2] - YB) / YK * 1000; it[7] = T0 > 0 ? "#5f7489" : T0 > -40 ? "#77789c" : "#a8b4de"; }
      CK[it[0]](...it.slice(1)); }
    CK.end();
    LV.forEach((L) => { const z = (d.Tb - L.t) / 0.006, on = z >= 0 && z <= d.H; L.m.visible = on; L.l.show(on); if (!on) return; const y = yZ(z), r = w * (d.kind === "Cb" && L.t <= -40 ? 1.6 : 1.05);
      L.m.position.set(CXc, y, CZc); L.m.scale.set(r, 1, r * 0.55); L.l.at([CXc + r + 0.35, y, CZc + 0.3]); });
    const xk = CXc - w * (d.kind === "Cb" ? 1.25 : 1.1) - 0.55; KM.forEach((s, k) => { s.visible = k <= Math.ceil(1 + d.H / 1000); s.position.set(xk, Y0 + k * YK, CZc + 0.5); });
  }
  function vis(force) {
    const a = tp(PD, CXc - 0.3); MD.position.set(...a); mD.color.copy(colC(PD.ph === 1 ? "#e2e8f0" : "#2563eb")); MI.visible = !!PI; BI.show(!!PI); TRI.mesh.visible = !!PI;
    BD.set(a, [DXp, CY, CZp]); DM.scale.setScalar(sz(PD.r)); DM.material.color.copy(colC(PD.ph === 1 ? "#f1f5f9" : "#3b82f6"));
    let hk = null;
    if (PI) { const b = tp(PI, CXc + 0.3); MI.position.set(...b); BI.set(b, [IXp, CY, CZp]); hk = PI.ph === 0 ? "melt" : PI.fr > 0.5 ? "grau" : habOf(PI.T)[2]; }
    for (const k in HG) HG[k].visible = k === hk; CRY.scale.setScalar(PI ? sz(PI.r) : 0.001); CRY.rotation.set(0.95, vt * 0.4, 0.15);
    if (force || gT(1)) { TRD.set(TD.concat([a])); if (PI) TRI.set(TI.concat([tp(PI, CXc + 0.3)])); }
    // хур тунадас: эхний бөөм суурийг орхисноос хойш
    const f = first(), fall = !!f && st.t >= f.tOut; RN.g.visible = fall;
    if (fall) { const sn = ["snow", "wet", "grau"].includes(gType(f)[0]), sp = sn ? 0.25 : 1.1; const hc = sn ? "#f8fafc" : "#93c5fd"; if (hc !== rnC) { rnC = hc; for (let i = 0; i < RN.n; i++) RN.col(i, hc); }
      const hh = YB - Y0, x0 = CXc - cw * 0.8, x1 = CXc + cw * 0.8, fr = st.t >= f.tArr ? 1 : clamp((st.t - f.tOut) * f.vOut / 1000, 0, 1);
      for (let i = 0; i < RN.n; i++) { const [u, v, o] = RO[i], q = (vt * sp + o) % 1; if (q > fr) { RN.hide(i); continue; } RN.set(i, lerp(x0, x1, u) + (sn ? Math.sin(vt * 2 + o * 9) * 0.05 : 0), YB - q * hh,
        lerp(CZc - 0.3, GZ + 0.35, v)); }
      RN.flush(); }
    WAT.scale.y = clamp(mm / 30, 0.002, 1) * 0.9; WAT.visible = mm > 0.005;
    const I = inten(); lG.set(`Хэмжигч: ${nf(mm, 1)} мм${I > 0 ? ` · ${nf(I, 1)} мм/ц` : ""}`);
    lD.set(`Дусал ${nf(PD.r * 2 / 1000, PD.r < 50 ? 3 : 2)} мм`);
      lI.show(!!PI).set(PI ? `${PI.ph === 0 ? "хайлсан дусал" : PI.fr > 0.5 ? (PI.r >= 2500 ? "мөндөр" : "цасан бөөрөнхий") : habOf(PI.T)[3]} ${nf(PI.r * 2 / 1000, 2)} мм` : "");
    lS.at([CXc + 1.2, Math.min(9.6, yZ(d.H) + 0.55), CZc]).set(`${mmss(st.t)} · ${d.kind} · суурь ${nf(d.Tb, 0)} °C, орой ${nf(d.Tt, 0)} °C`);
    if (force || gV(1)) { const nv = Math.round(clamp(d.N / 1500, 0.15, 1) * DR.n), berg = !!(PI && PI.ph === 1 && !PI.done && PI.T < 0 && PI.T > -40);
      for (let i = 0; i < DR.n; i++) { if (i >= nv) { DR.hide(i); continue; } const p = DP[i], y = (p[1] + vt * 0.05 * d.w) % CHH; DR.set(i, HX0 + p[0] + Math.sin(vt + i) * 0.01, cy0 + 0.28 + y, HZ0 + p[2]); }
      DR.flush(); VP.g.visible = berg;
      if (berg) { for (let i = 0; i < VP.n; i++) { const p = DP[i % nv], q = (vt * 0.35 + p[3]) % 1, y = cy0 + 0.28 + (p[1] + vt * 0.05 * d.w) % CHH;
        VP.set(i, lerp(HX0 + p[0], IXp, q), lerp(y, CY, q), lerp(HZ0 + p[2], CZp, q)); } VP.flush(); } }
    if (force || gB(1)) paintB();
    if (force || gC(1)) { X.plotSet(0, SD.map(([t, r]) => [t / 60, r]).concat([[st.t / 60, PD.r]])); X.plotSet(1, PI ? SI.map(([t, r]) => [t / 60, r]).concat([[st.t / 60, PI.r]]) : []); }
  }
  function paintB() {
    const c = PB.ctx, W = PB.cw, H = PB.ch; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    tx(c, "eₛ(ус) − eₛ(мөс), гПа", 20, 30, { s: 30, c: "#0f172a", w: 800 });
    const pts = []; for (let t = -40; t <= 0; t += 1) pts.push([t, es(t) - esi(t)]);
    const ct = PI && PI.ph === 1 && PI.T < 0 ? PI.T : NaN, ln = [{ x: -12, c: "#a855f7", n: "оргил −12 °C" }]; if (ct === ct && ct > -40) ln.push({ x: ct, c: "#dc2626", n: `талст ${nf(ct, 0)} °C` });
    plot(c, 6, 50, 574, 350, [{ pts, c: "#7c3aed", w: 5, fill: true }], { xr: [-40, 0], yr: [0, 0.3], xl: "Температур, °C", s: 22, lines: ln, legend: false });
    tx(c, "Талстын хэлбэр (Накая)", 596, 30, { s: 30, c: "#0f172a", w: 800 });
    const hk = PI && PI.ph === 1 ? (PI.fr > 0.5 ? "grau" : habOf(PI.T)) : null;
    HAB.forEach((h, i) => { const y = 56 + i * 47, on = hk === h; c.fillStyle = on ? "#ede9fe" : i % 2 ? "#f1f5f9" : "#ffffff"; c.fillRect(600, y, 404, 44);
      if (on) { c.strokeStyle = "#7c3aed"; c.lineWidth = 3; c.strokeRect(601, y + 1, 402, 42); }
      tx(c, h[1] < -90 ? "< −22 °C" : `${h[0] ? "−" + Math.abs(h[0]) : "0"} … −${Math.abs(h[1])} °C`, 610, y + 22, { s: 23, c: "#334155", w: 700 });
      const ix = 820, iy = y + 22; c.strokeStyle = "#0284c7"; c.fillStyle = "#e0f2fe"; c.lineWidth = 2.5; c.beginPath();
      if (h[2] === "plate") { for (let k = 0; k <= 6; k++) { const a = k * Math.PI / 3; k ? c.lineTo(ix + 17 * Math.cos(a), iy + 17 * Math.sin(a)) : c.moveTo(ix + 17, iy); } c.fill(); c.stroke(); }
      else if (h[2] === "needle") { c.moveTo(ix - 20, iy); c.lineTo(ix + 20, iy); c.stroke(); }
      else if (h[2] === "column") { c.rect(ix - 16, iy - 8, 32, 16); c.fill(); c.stroke(); }
      else { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; c.moveTo(ix, iy); c.lineTo(ix + 19 * Math.cos(a), iy + 19 * Math.sin(a)); } c.stroke(); }
      tx(c, h[3], 850, y + 22, { s: 23, c: on ? "#5b21b6" : "#0f172a", w: on ? 800 : 600, max: 160 }); });
    let y = 408; c.fillStyle = "#e2e8f0"; c.fillRect(16, y, W - 32, 2); y += 30;
    const L = [[`Конденсац: d(r²)/dt = 2ξS · S = ${nf(d.S, 2)} % · ξS = ${nf(PD.xi, 2)} мкм²/с`, "#1e3a8a"],
      [`Мөргөлдөж нийлэх: dR/dt = E·LWC·V/4ρ = ${nf(PD.rk, 3)} мкм/с (E = ${nf(PD.E, 2)}, V = ${nf(PD.v, 2)} м/с)`, "#1d4ed8"],
      [PI ? `Бержерон: d(r²)/dt = 2K·Δe/Δeₘₐₓ = ${nf(PI.ph === 1 && PI.T < 0 ? 2 * PI.rb : 0, 0)} мкм²/с · хүрэмдэлт ${nf(PI.fr * 100, 0)} %` : "Бержерон: мөсөн талст алга (орой > −10 °C эсвэл мөсөн цөмгүй)", "#6d28d9"],
      [`Хур: ${kinds().length ? kTxt(kinds()) : "—"} · I = ${nf(inten(), 1)} мм/ц (${WMO(inten())}) · хэмжигч ${nf(mm, 1)} мм`, "#0f172a"]];
    for (const [s, cl] of L) { tx(c, s, 20, y, { s: 25, c: cl, w: 700, max: W - 40 }); y += 52; }
    PB.dirty();
  }
  function score() {
    const Lg = st.log, c1 = Lg.some((r) => r[1] > 0 && r[6] > 0), c2 = Lg.some((r) => r[6] < 0);
    const c3 = Lg.some((r) => r[11] && r[1] <= -10), c4 = Lg.some((r) => r[4] <= 150 && r[1] > 0) && Lg.some((r) => r[4] >= 600 && r[1] > 0);
    const cls = new Set(Lg.filter((r) => r[9] > 0).map((r) => WMO(r[9]))), c5 = cls.size >= 2, c6 = Lg.some((r) => ["snow", "grau", "wet", "hail"].includes(r[8]));
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    const wt = Lg.filter((r) => r[6] > 0).map((r) => r[6]), it = Lg.filter((r) => r[7] > 0).map((r) => r[7]), mn = (a) => (a.length ? nf(Math.min(...a), 0) + " мин" : "—");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Дулаан үүлэнд (орой > 0 °C) мөргөлдөж нийлэх процессоор бороо үүсгэсэн (20)<br>` +
      `${ok(c2)} Дусал бороо болж амжаагүй тохиолдлыг (нимгэн үүл, жижиг дусал) ажигласан (15)<br>${ok(c3)} Хүйтэн үүлэнд мөсөн талст (Бержерон) дуслаас түрүүлж хур болсон (20)<br>` +
      `${ok(c4)} Дусал цөөн (N ≤ 150, далайн) ба олон (N ≥ 600, эх газрын) дулаан үүлийг харьцуулсан (15)<br>${ok(c5)} Эрчмийн ${cls.size} ангилал хэмжсэн: ${[...cls].join(", ") || "—"} (≥ 2, 15)<br>` +
      `${ok(c6)} Газарт хатуу хур тунадас (цас, бөөрөнхий, мөндөр) хүрсэн (15)<br>Хамгийн хурдан: дуслаар ${mn(wt)}, талстаар ${mn(it)}.<br>` +
      "Лавлах: конденсацаар 10 мкм хэдэн минутад, 20 мкм ~15 мин; дулаан бороо 20–60 мин; Бержерон-оор талст ~10 мин-д мм хүрнэ; ДЦУБ: сул < 2.5, дунд 2.5–10, хүчтэй 10–50, аадар > 50 мм/ц.");
    X.step(5);
  }
  function replay(t1) { restart(); st.on = 1; while (st.t < t1 && st.on) step(true); }
  return {
    title: "Үүлний дусал ургах: конденсац, мөргөлдөж нийлэх, Бержероны процесс, хур тунадасны эрчим",
    goal: "Үүлэн доторх нэг <b>усан дусал</b> ба <b>мөсөн талстыг</b> өргөх урсгалд дагаж, конденсац (r² ∝ t), <b>мөргөлдөж нийлэх</b> (E·LWC·V), <b>Бержероны процесс</b>-оор " +
      "(eₛ(ус) > eₛ(мөс)) ургах хурдыг харьцуулах; үүлний зузаан, өргөх урсгал, дуслын нягт, температурын нөлөөг тогтоож, хур тунадас хэмжигчээр <b>эрчмийг</b> (мм/ц) хэмжих.",
    kit: ["Үүлний 3D зүсэлт (усан, холимог, мөсөн бүс)", "Томруулсан камер: дусал, мөсөн талст", "Хур тунадас хэмжигч (15 мин)", "Бержерон, Накаягийн самбар", "Радиус–хугацааны график (лог)"],
    theory: "<b>Конденсац:</b> дусал уурын диффузээр r·dr/dt = ξ·S (S — хэт ханалт 0.1–1 %) ургана → r² ∝ t: 10 мкм хэдэн минутад, 20 мкм ~15 минутад, харин 1 мм-ийн борооны дусал " +
      "болоход хоног шаардана — конденсац дангаараа бороо үүсгэхгүй.<br><b>Мөргөлдөж нийлэх</b> (дулаан бороо): том дусал жижгүүдээ гүйцэж залгина: dR/dt = E·LWC·V(R)/(4ρ<sub>w</sub>); " +
      "E нь R < 20 мкм үед бага, 50 мкм-ээс дээш ~0.8; V = 1.19·10⁸R² (Стокс), 8·10³R, 220√R м/с. Үүл зузаан, LWC их, дусал цөөн (далайн агаар) бол хурдан.<br>" +
      "<b>Бержероны процесс</b> (хүйтэн үүл): 0…−40 °C-т хэт хөргөсөн дусал ба мөсөн талст хамт байхад eₛ(ус) > eₛ(мөс) тул уур дуслаас талст руу шилжинэ; зөрүү −12 °C орчим " +
      "хамгийн их (≈ 0.27 гПа). Талстад дусал хөлдөж наалдвал (хүрэмдэлт) цасан бөөрөнхий, мөндөр; 0 °C-ээс доош хайлж бороо болно — дунд өргөрөгийн борооны ихэнх нь ингэж үүсдэг.<br>" +
      "<b>Накая:</b> 0…−4 ялтас, −4…−6 зүү, −6…−10 багана, −10…−12 ялтас, −12…−16 одон (дендрит), −16…−22 ялтас, < −22 багана.<br><b>Эрчим</b> (ДЦУБ): сул < 2.5, дунд 2.5–10, " +
      "хүчтэй 10–50, аадар > 50 мм/ц. Хэт ханалт S ≈ 0.3·w<sup>0.75</sup>·√(200/N) %, K, E, үр ашгийн коэффициент — сургалтын утга.",
    safety: "Компьютерийн загвар. Хур тунадас хэмжигчийг задгай газар, барилга, модноос тэдгээрийн өндрийн 2–4 дахин зайд суурилуулна; аадар, мөндөр, аянгатай үед хэмжилтэд " +
      "гарахгүй. Хүйтэн бороо, хүйтэн шивэрээ зам, утсыг мөсөөр бүрхэж гулгаа, тасралт үүсгэдэг — тээвэр, явган зорчигч болгоомжилно.",
    steps: ["Дулаан үүлийг (суурь 15 °C, H = 2 км) «Эхлүүлэх» — дусал конденсацаар удаан (r² ∝ t) ургахыг графикаас харна.",
      "Үүлний зузаан, LWC-г өсгөж мөргөлдөж нийлэх процесс бороо үүсгэхийг ажиглана.", "Хүйтэн үүлэнд (орой < −10 °C) мөсөн талст Бержероны процессоор дуслаас хурдан ургахыг харьцуулна.",
      "Дуслын нягт N-ийг (далайн 100 ↔ эх газрын 1000 /см³) өөрчилж бороо үүсэх хугацааг харьцуулна.", "Хур тунадас хэмжигчээр 15 минутын хурыг хэмжиж эрчмийг (мм/ц) ангилна.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "Tb", n: "Үүлний суурийн температур", u: "°C", min: -20, max: 22, step: 1, v: 4 },
      { k: "H", n: "Үүлний зузаан", u: "км", min: 0.5, max: 10, step: 0.5, v: 4 },
      { k: "w", n: "Өргөх урсгалын хурд", u: "м/с", min: 0.1, max: 6, step: 0.1, v: 1 },
      { k: "N", n: "Үүлний дуслын нягт N", u: "/см³", min: 50, max: 1500, step: 50, v: 200 },
      { k: "lwc", n: "Үүлний усны агууламж LWC", u: "г/м³", min: 0.2, max: 3, step: 0.1, v: 1 },
      { k: "ice", n: "Мөсөн цөм (талст үүсэх, −10 °C)", bool: true, v: true },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [["60", "×60 (1 с = 1 мин)"], ["180", "×180"], ["600", "×600"]], v: "180" },
    ],
    actions: [{ k: "go", n: "Эхлүүлэх", icon: "play", pri: true }, { k: "fin", n: "Шууд дуусгах", icon: "arrow" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, мин", y: "Радиус, мкм", type: "line", logy: true, yr: [1, 10000], series: [{ n: "Усан дусал", c: "#2563eb" }, { n: "Мөсөн талст", c: "#7c3aed" }],
      lines: [{ y: 100, n: "шивэрээ 0.2 мм", c: "#64748b" }, { y: 1000, n: "борооны дусал 2 мм", c: "#0f172a" }] },
    cols: ["№", "Суурь / орой, °C", "H, км", "w, м/с", "N, /см³", "LWC, г/м³", "Дусал, мин", "Талст, мин", "Хур тунадас", "15 мин, мм", "I, мм/ц", "Эрчим"],
    view: K.view({ w: 15.2, h: 9.2, target: [0.2, 4.0, 0], dir: [0, 0.18, 1] }),
    reset() { st.seed = seed0(); st.on = 0; st.n = 0; st.log = []; X.clearRows(); X.result(null); restart(); drawCloud(); vis(true); },
    onParam(k) { if (k === "spd") return; st.on = 0; restart(); drawCloud(); vis(true); },
    onAction(k) {
      if (k === "go") { restart(); st.on = 1; drawCloud(); vis(true); X.step(0); X.note(`Эхлэв: дусал ${nf(PD.r, 1)} мкм суурьт${PI ? `, мөсөн талст ${nf(d.zi, 0)} м-т (−10 °C)` : ""}`); }
      else if (k === "fin") { if (!st.on) { X.note("Эхлээд «Эхлүүлэх»", true); return; } while (st.on) step(false); vis(true); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); vt += dt; if (!d) return;
      if (st.on) { st.acc += dt * +P.spd; let n = 0; while (st.acc >= 1 && st.on && n < 2000) { st.acc -= 1; step(false); n++; } }
      vis(false); },
    read: () => { const I = inten(), f = first();
      return [["Загварын хугацаа", mmss(st.t), "мин:сек"], ["Дуслын радиус", nf(PD.r, PD.r < 100 ? 1 : 0), "мкм"], ["Дусал: өндөр · T", `${nf(PD.z, 0)} м · ${nf(PD.T, 1)} °C`],
        ["Талстын радиус", PI ? nf(PI.r, 0) : "—", "мкм"], ["Талстын хэлбэр", PI ? (PI.ph === 0 ? "хайлсан" : PI.fr > 0.5 ? (PI.r >= 2500 ? "мөндөр" : "цасан бөөрөнхий") : habOf(PI.T)[3]) : "—"],
        ["Хэт ханалт S", nf(d.S, 2), "%"], ["Үүлний дуслын дундаж радиус", nf(d.rc, 1), "мкм"], ["Хур тунадас", kinds().length ? kTxt(kinds()) : f ? gType(f)[1] + " (унаж байна)" : "—"], ["Эрчим", nf(I, 1),
          "мм/ц"], ["Хэмжигч", nf(mm, 1), "мм"]]; },
    busy: () => !!st.on,
    snap: () => pack({ seed: st.seed, on: st.on, t: st.t, acc: st.acc, n: st.n, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.n = int(s.n, 0, 9999, 0);
      const TY = ["rain", "rainm", "dz", "fzdz", "fzra", "snow", "wet", "grau", "hail", "none"];
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 12).map((r) => [num(r[0], -20, 22, 4), num(r[1], -80, 22, 0), num(r[2], 0.5, 10, 4), num(r[3], 0.1, 6, 1), num(r[4], 50, 1500, 200),
        num(r[5], 0.2, 3, 1), num(r[6], -9, 200, -3), num(r[7], -9, 200, -9), oneOf(r[8], TY, "none"), num(r[9], 0, 500, 0), num(r[10], 0, 500, 0), r[11] ? 1 : 0]);
      replay(int(s.t, 0, TMAX + TRN + 1500, 0)); st.on = s.on && st.on ? 1 : 0; st.acc = num(s.acc, 0, 1, 0); drawCloud(); vis(true);
    },
  };
};

/* ======================= snow — температурын босоо профиль ба хур тунадасны төрөл ======================= */
const ZN = [0, 500, 1000, 1500, 2000, 3000], TK = ["t0", "t05", "t1", "t15", "t2", "t3"];
const PT = { snow: "цас", wet: "нойтон цас (цас, бороо холимог)", rain: "бороо", dz: "шивэрээ", fzra: "хүйтэн бороо (мөстөлт)", fzdz: "хүйтэн шивэрээ", pl: "мөсөн бөөрөнхий",
  mix: "хүйтэн бороо + мөсөн бөөрөнхий", hail: "мөндөр + аадар бороо", shra: "аадар бороо" };
const PH = { ice: ["#f8fafc", "мөсөн талст (цас)"], melt: ["#a5f3fc", "хагас хайлсан"], liq: ["#3b82f6", "усан дусал"], sc: ["#a855f7", "хэт хөргөсөн дусал"], pl: ["#cbd5e1", "дахин хөлдсөн бөөрөнхий"] };
// жишээ профиль (даалгаврын төрөл бүрт): t0 … t3, орой (км), конвекц, өргөх урсгал
const EX = { snow: [-4, -5, -6, -8, -10, -15, 5, 0, 20], wet: [1, -0.5, -2, -3.5, -5, -10, 5, 0, 20], rain: [6, 3.5, 1, -1.5, -4, -10, 5, 0, 20], fzra: [-4, 1, 4, 2, -2, -8, 5, 0, 20],
  pl: [-8, -6, 1.5, 0.5, -3, -9, 5, 0, 20], fzdz: [-3, -2, -4, -6, -7, -8, 1.5, 0, 20], hail: [26, 22, 18, 14, 11, 4, 10, 1, 30] };
const TASKS = Object.keys(EX);
M.snow = (X, K, B, G) => {
  const P = X.p, YK = 1.05, CX = -2.4, CZ = -1.2, DUR = 5;
  const st = { seed: seed0(), ti: 0, n: 0, on: 0, ph: 0, log: [] };
  let R = null, cb = 0, dirty = 0;
  const g0 = strip(13, "plain", 97, 25, 30), GT = G.terrain(g0, { size: 16, hx: 1.6, at: [0, 0, -1], color: "elev", tag: "Тосгоны орчим (цаг уурын станц)" });
  const Y0 = GT.yOf(gstats(g0).mean), yZ = (z) => Y0 + z / 1000 * YK;
  const CC = new Map(), colC = (h) => { let c = CC.get(h); if (!c) CC.set(h, (c = X.col(h))); return c; };
  // агаарын багана: 100 м тутам тунгалаг диск (температурын өнгө), 0 °C цагираг
  const NDk = 50, DK = K.inst(K.geo("gc-disk", () => new T.CylinderGeometry(1, 1, 1, 32)), NDk, { op: 0.22 }); DK.mesh.renderOrder = 2;
  const RG = [0, 1, 2].map(() => { const m = new T.Mesh(K.geo("gc-ring", () => new T.TorusGeometry(1, 0.035, 8, 48)), K.own("#f97316", { e: "#f97316", ei: 0.8 })); m.rotation.x = Math.PI / 2; K.put(m); return m; });
  const lR0 = [0, 1, 2].map(() => K.label("", [0, 1, 0], { wide: true }));
  const KM = []; for (let k = 0; k <= 5; k++) { const s = K.text(k ? `${k} км` : "0", { h: 0.24, color: "#0f172a", bg: "#f1f5f9", bold: true }); K.put(s, CX - 1.45, yZ(k * 1000), CZ + 0.3); KM.push(s); }
  const CK = clouds(K, G, { nb: 260, nv: 30, np: 120, nf: 20, ps: 0.22 });
  const FP = G.parts(G.low ? 150 : 280, { size: 0.06, color: "#f8fafc" }), RR = rx(23), FO = Array.from({ length: FP.n }, () => [RR(), RR(), RR()]);
  const TG = new T.Mesh(K.ballGeo(), K.own("#ffffff", { e: "#ffffff", ei: 0.4, r: 0.3 })); TG.scale.setScalar(0.1); K.put(TG, CX, 0, CZ + 0.95); X.tag(TG, "Ажиглаж буй хур тунадасны бөөм");
  // газрын үр дагавар: цасан бүрхүүл, шалбааг, бөөрөнхий/мөндөр, цахилгааны утасны мөстөлт
  const SNW = new T.Mesh(K.geo("gc-snw", () => new T.BoxGeometry(9, 0.03, 3.6)), K.own("#f8fafc", { op: 0.88, r: 0.9 })); K.put(SNW, -0.8, Y0 + 0.06, -0.6);
  const PUD = K.inst(K.geo("gc-pud", () => new T.CylinderGeometry(1, 1, 0.01, 24)), 8, { op: 0.65 }), BAL = K.inst(K.ballGeo(), 90, { r: 0.4 });
  const pole = (s) => s.cyl(0.04, 0.05, 2.2, 0, 0, 0, "#78350f").box(0.6, 0.05, 0.05, 0, 2.05, 0, "#78350f"), PL1 = K.sculpt("gc-pole", pole), PL2 = K.sculpt("gc-pole", pole);
  const PX1 = -5.6, PX2 = 0.6, PZ = 0.55; K.put(PL1, PX1, gy(GT, PX1, PZ), PZ); K.put(PL2, PX2, gy(GT, PX2, PZ), PZ);
  const WA = [gy(GT, PX1, PZ) + 2.08, gy(GT, PX2, PZ) + 2.08], WIRE = [-0.25, 0.25].map((o) => K.beam([PX1 + o, WA[0], PZ], [PX2 + o, WA[1], PZ], { c: "#334155", r: 0.012, op: 0.95 }));
  X.tag(PL1, "Цахилгааны шугам — хүйтэн бороонд мөсөөр бүрхэгдэнэ");
  const ICI = K.inst(K.geo("gc-ici", () => new T.ConeGeometry(0.025, 0.16, 6).rotateX(Math.PI)), 24, { r: 0.2 });
  const TRE = G.trees(5, { kind: "conifer", scale: 0.7 }); [[1.6, -0.3], [2.1, 0.5], [-6.6, -0.8], [-6.2, 0.4], [1.2, -1.6]].forEach(([x, z], i) => TRE.set(i, x, gy(GT, x, z), z, 0.9 + 0.1 * i));
  const BLN = K.sculpt("gc-bln", (s) => s.sph(0.22, 0, 0, 0, "#f8fafc").rod([0, -0.22, 0], [0, -0.9, 0], 0.006, "#64748b").box(0.1, 0.12, 0.08, 0, -1.02, 0, "#f97316"));
  K.put(BLN, CX + 1.25, yZ(3200), CZ); X.tag(BLN, "Радиозонд: температурын профилийг хэмждэг");
  const PB = G.board(1024, 1024, { w: 5.6, at: [4.6, 0.3, -1.8], tilt: 0, title: "Температурын профиль ба энергийн талбай" });
  const lT = K.label("", [CX, 3, CZ + 0.95], { cls: "hot" }), lG = K.label("", [CX, Y0 - 0.25, 0.9], { cls: "hot" });
  const prof = () => { const t = TK.map((k) => +P[k]); return (z) => { if (z >= 3000) return t[5] - 6.5 * (z - 3000) / 1000; let i = 0; while (ZN[i + 1] < z) i++; return lerp(t[i], t[i + 1],
    (z - ZN[i]) / (ZN[i + 1] - ZN[i])); }; };
  // уналтын загвар (Бургуэн, 2000): хайлах энерги PA, хөлдөх энерги NA (Ж/кг), m = PA/13.2
  function calc() {
    const Tz = prof(), conv = !!P.conv, top = conv ? 10000 : +P.top * 1000, dz = 25, path = [], Ttop = Tz(top), ice0 = conv || Ttop <= -10;
    let ph = ice0 ? "ice" : Ttop > 0 ? "liq" : "sc", m = ice0 ? 0 : 1, PA = 0, PAl = 0, PAmx = 0, NA = 0, warm = false, hot = 0, mlt = 0;
    for (let z = top; z > 0; z -= dz) {
      const T = Tz(z - dz / 2), dA = 9.81 * Math.abs(T) / (T + 273.15) * dz;
      if (T > 0) { if (!warm) { warm = true; PA = 0; } PA += dA; PAmx = Math.max(PAmx, PA); hot += T * dz; mlt += dz; NA = 0;
        if (ph === "ice" || ph === "melt" || ph === "pl") { m = Math.min(1, m + dA / 13.2); ph = m >= 1 ? "liq" : "melt"; } else if (ph === "sc") ph = "liq"; }
      else { if (warm) { warm = false; PAl = PA; } NA += dA;
        if (ph === "liq" || ph === "sc") { ph = "sc"; if (NA > 66 + 0.66 * PAl) { ph = "pl"; m = 0; } }
        else if (ph === "melt" && NA > 0.4 * (46 + 0.66 * PAl)) { ph = m < 0.42 ? "ice" : "pl"; m = 0; } }
      path.push([z, ph, m]);
    }
    const Ts = Tz(0), A = warm ? 0 : NA; if (warm) PAl = PA; let key;
    if (ph === "ice") key = "snow"; else if (ph === "melt") key = m < 0.42 ? "snow" : "wet"; else if (ph === "pl") key = "pl";
    else if (ph === "liq") key = ice0 ? "rain" : top >= 3000 && Ttop > 0 ? "rain" : "dz";
    else key = !ice0 ? "fzdz" : A > 46 + 0.66 * PAl ? "mix" : "fzra";
    let hd = NaN; if (conv) { hd = Math.max(0, (+P.w / 14) ** 2 - hot / 60000); key = hd >= 0.5 ? "hail" : Ts > 0 ? "shra" : key; }
    const zs = []; for (let i = 1; i < 120; i++) { const z = i * 50; if ((Tz(z) > 0) !== (Tz(z - 50) > 0)) zs.push(z - 25); }
    R = { Tz, top, Ttop, ice0, path, key, PA: PAl, PAmx, NA: A, Ts, hot, mlt, zs, hd, conv };
  }
  const phAt = (z) => { const p = R.path; const i = clamp(Math.floor((R.top - z) / 25), 0, p.length - 1); return p[i] ? p[i][1] : "ice"; };
  function draw() {
    calc(); const Tz = R.Tz, vis = Math.min(R.top, 5200);
    for (let i = 0; i < NDk; i++) { const z = i * 100 + 50; if (z > vis) { DK.hide(i); continue; } const t = Tz(z); DK.set(i, CX, yZ(z), CZ, 1.05, YK * 0.08, 0.75);
      DK.color(i, t > 0 ? mixc("#fde68a", "#dc2626", clamp(t / 12, 0, 1)) : mixc("#e0f2fe", "#1d4ed8", clamp(-t / 20, 0, 1))); }
    RG.forEach((m, i) => { const z = R.zs[i], on = z != null && z < vis; m.visible = on; lR0[i].show(on); if (on) { m.position.set(CX, yZ(z), CZ); m.scale.set(1.12, 0.8, 1); lR0[i].at([CX + 1.35, yZ(z),
      CZ + 0.3]).set(`0 °C · ${nf(z, 0)} м`); } });
    const kind = R.conv ? "Cb" : R.top >= 3000 ? "Ns" : "St", rs = rx(hash(st.seed, 4)), A = REC(); cb = R.conv ? 1.2 : R.top >= 3000 ? Math.min(2.5, R.top / 1000 - 1.5) : Math.max(0.3, R.top / 1000 - 0.8);
    GEN[kind](A, { x: CX, z: CZ, w: kind === "Cb" ? 1.0 : 1.5, y0: Y0, yk: YK, b: cb, t: Math.min(R.top / 1000, 5.3), R: rs, q: 1, gy: Y0, d: 0.6 });
    CK.begin(); for (const it of A.L) if (it[0] !== "f") CK[it[0]](...it.slice(1)); CK.end();
    ground(); paintB(); X.plotSet(0, ZN.map((z) => [Tz(z), z / 1000]).concat([[Tz(Math.min(R.top, 6000)), Math.min(R.top, 6000) / 1000]]));
  }
  function ground() {
    const last = st.log[st.log.length - 1], show = st.ph >= 1 && !st.on && !!last, k = show ? last[0] : null, r = rx(hash(st.seed, 8)), hd = last ? last[6] : 0;
    SNW.visible = !!show && (k === "snow" || k === "wet"); SNW.material.opacity = k === "wet" ? 0.55 : 0.88;
    for (let i = 0; i < 8; i++) { if (show && ["rain", "dz", "wet", "shra", "hail"].includes(k)) { const x = -4 + 6 * r(), z = -1.4 + 2 * r(); PUD.set(i, x, gy(GT, x, z) + 0.02, z, 0.2 + 0.25 * r(), 1,
      0.15 + 0.2 * r()); PUD.color(i, "#60a5fa"); } else PUD.hide(i); }
    const nb = show && (k === "pl" || k === "mix" || k === "hail") ? 90 : 0, bs = k === "hail" ? clamp(hd * 0.025, 0.03, 0.14) : 0.03;
    for (let i = 0; i < 90; i++) { if (i >= nb) { BAL.hide(i); continue; } const x = -4.5 + 6.5 * r(), z = -1.5 + 2.4 * r(); BAL.set(i, x, gy(GT, x, z) + bs, z, bs * (0.8 + 0.4 * r())); BAL.color(i,
      k === "hail" ? "#e2e8f0" : "#cbd5e1"); }
    const gl = show && (k === "fzra" || k === "fzdz" || k === "mix"); WIRE.forEach((w) => { w.color(gl ? "#a5f3fc" : "#334155"); w.set([PX1 + (w === WIRE[0] ? -0.25 : 0.25), WA[0], PZ],
      [PX2 + (w === WIRE[0] ? -0.25 : 0.25), WA[1], PZ], gl ? 0.03 : 0.012); });
    for (let i = 0; i < 24; i++) { if (!gl) { ICI.hide(i); continue; } const u = (i + 0.5) / 24, x = lerp(PX1, PX2, u) + (i % 2 ? 0.25 : -0.25); ICI.set(i, x, lerp(WA[0], WA[1], u) - 0.1, PZ, 1,
      0.6 + 0.6 * r()); ICI.color(i, "#e0f2fe"); }
    lG.show(!!show).set(show ? `Газарт: ${PT[k]}${k === "hail" ? ` (${nf(hd, 1)} см)` : ""}` : "");
  }
  function paintB() {
    const c = PB.ctx, W = PB.cw, H = PB.ch, Tz = R.Tz, zm = Math.max(3500, Math.min(R.top, 6000)); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    tx(c, "T–z: хайлах (PA) ба хөлдөх (NA) давхарга", 24, 34, { s: 32, c: "#0f172a", w: 800 });
    const pts = []; for (let z = 0; z <= zm; z += 50) pts.push([Tz(z), z / 1000]);
    plot(c, 10, 60, 1000, 640, [{ pts, c: "#0f172a", w: 5 }], { xr: [-25, 25], yr: [0, zm / 1000], xl: "Температур, °C", yl: "Өндөр, км", s: 26, lines: [{ x: 0, c: "#f97316", n: "0 °C" }], legend: false,
      over: (sx, sy) => { for (let z = 0; z < zm; z += 50) { const t = Tz(z + 25); c.fillStyle = t > 0 ? "rgba(220,38,38,.35)" : "rgba(37,99,235,.12)"; c.fillRect(Math.min(sx(0), sx(t)), sy((z + 50) / 1000),
        Math.abs(sx(t) - sx(0)), sy(z / 1000) - sy((z + 50) / 1000)); }
        ZN.forEach((z, i) => { c.fillStyle = "#7c3aed"; c.beginPath(); c.arc(sx(Tz(z)), sy(z / 1000), 9, 0, TAU); c.fill(); tx(c, TK[i].replace("t", "T"), sx(Tz(z)) + 14, sy(z / 1000) - 12, { s: 20,
          c: "#5b21b6", w: 800 }); }); } });
    let y = 740; const L = [`Үүлний орой ${nf(R.top / 1000, 1)} км, ${nf(R.Ttop, 0)} °C → ${R.ice0 ? "мөсөн талст (Бержерон)" : "зөвхөн дусал (шивэрээ)"}`,
      `Хайлах давхарга: ${nf(R.mlt, 0)} м · PA = ${nf(R.PA, 1)} Ж/кг · m = PA/13.2 = ${nf(R.PA / 13.2, 2)}`,
      `Газрын хүйтэн давхарга: NA = ${nf(R.NA, 1)} Ж/кг · хил 46 + 0.66·PA = ${nf(46 + 0.66 * R.PA, 0)}, 66 + 0.66·PA = ${nf(66 + 0.66 * R.PA, 0)}`,
      `Үр дүн: ${st.ph >= 1 && !st.on ? PT[R.key] : "«Унагах» дарна уу"}${R.conv ? ` · мөндөр D₀ = (w/14)² = ${nf((+P.w / 14) ** 2, 1)} см` : ""}`];
    for (const s of L) { tx(c, s, 24, y, { s: 27, c: "#0f172a", w: 700, max: W - 48 }); y += 66; }
    PB.dirty();
  }
  function drop() { draw(); st.on = 1; st.ph = 0; X.step(1); }
  function land() {
    st.on = 0; st.ph = 1; st.n++; const tk = TASKS[st.ti % TASKS.length], good = R.key === tk || (tk === "hail" && R.key === "hail" && R.hd >= 2), pr = P.pred;
    X.row([st.n, nf(R.Ts, 1), nf(R.mlt, 0), nf(R.PA, 1), nf(R.NA, 1), pr === "none" ? "—" : PT[pr], PT[R.key], PT[tk], ok(good)]);
    st.log.push([R.key, pr, tk, good ? 1 : 0, +R.PA.toFixed(1), +R.NA.toFixed(1), +(R.hd || 0).toFixed(2)]); if (st.log.length > 40) st.log.shift();
    X.note(`Газарт: ${PT[R.key]}${pr !== "none" ? (pr === R.key ? " — таамаг зөв" : ` — таамаг (${PT[pr]}) буруу`) : ""}${good ? " · даалгавар биелэв ✓" : ""}`, pr !== "none" && pr !== R.key);
    if (pr !== "none") X.step(2); if (good) X.step(3); if (new Set(st.log.map((r) => r[0])).size >= 4) X.step(4); ground(); paintB();
  }
  function score() {
    const Lg = st.log, ty = new Set(Lg.map((r) => r[0])), tk = new Set(Lg.filter((r) => r[3]).map((r) => r[2])), pr = Lg.filter((r) => r[1] !== "none"), pc = pr.filter((r) => r[1] === r[0]).length;
    const c1 = ty.size >= 4, c2 = tk.size >= 3, c3 = ty.has("fzra") || ty.has("mix"), c4 = ty.has("pl"), c5 = pr.length >= 3 && pc / pr.length >= 0.6, c6 = Lg.some((r) => r[0] === "hail" && r[6] >= 2);
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${ty.size} өөр төрөл гаргасан: ${[...ty].map((k) => PT[k]).join(", ") || "—"} (≥ 4, 20)<br>${ok(c2)} Даалгавар биелүүлсэн: ${tk.size} (≥ 3, 20)<br>` +
      `${ok(c3)} Хүйтэн бороо (дулаан давхарга дээр, хүйтэн нь газарт) (15)<br>${ok(c4)} Мөсөн бөөрөнхий (зузаан хүйтэн давхаргад дахин хөлдөх) (15)<br>` +
      `${ok(c5)} Таамаг: ${pc}/${pr.length} зөв (≥ 3, ≥ 60 %, 15)<br>${ok(c6)} Аадар үүлэнд ≥ 2 см мөндөр (15)<br>` +
      "Лавлах (Бургуэн): PA < 5.6 Ж/кг — цас; 5.6–13.2 — нойтон цас; > 13.2 — бороо; NA < 46 + 0.66·PA — хүйтэн бороо, > 66 + 0.66·PA — мөсөн бөөрөнхий; орой > −10 °C — шивэрээ.");
    X.step(5);
  }
  function task() { const tk = TASKS[st.ti % TASKS.length]; X.note(`Даалгавар: газарт «${PT[tk]}» унах профиль тохируул`); }
  return {
    title: "Агаарын температурын босоо профиль: цас, нойтон цас, хүйтэн бороо, мөсөн бөөрөнхий, мөндөр",
    goal: "0–3 км-ийн <b>температурын профилийг</b> (6 цэг) өөрчилж хур тунадасны бөөм үүлнээс газар хүртэл унахад <b>хайлах</b> (PA) ба <b>дахин хөлдөх</b> (NA) давхаргын зузаан, " +
      "энергиэр <b>цас, нойтон цас, бороо, хүйтэн бороо, мөсөн бөөрөнхий, хүйтэн шивэрээ, мөндөр</b> үүсэх нөхцөлийг тогтоох; таамаглаж, даалгавар биелүүлэх.",
    kit: ["Агаарын багана (100 м тутам температур)", "Радиозонд", "Үүл (Ns, St, Cb)", "Цахилгааны шугам, мод (мөстөлт)", "T–z самбар (PA, NA талбай)"],
    theory: "<b>Үүлэнд</b> орой −10 °C-ээс хүйтэн бол хур тунадас мөсөн талст (цас) хэлбэрээр эхэлнэ; орой дулаан бол зөвхөн жижиг дусал (шивэрээ).<br>" +
      "<b>Хайлах давхарга</b> (T > 0): энергийн талбай PA = g·∫(T/T<sub>K</sub>)dz. PA < 5.6 Ж/кг — цас хайлахгүй; 5.6–13.2 — хагас хайлж нойтон цас; > 13.2 — бүрэн хайлж бороо (Бургуэн, 2000).<br>" +
      "<b>Газрын хүйтэн давхарга</b> (T < 0): бүрэн хайлсан дусал хэт хөргөгдөж газар, утас, модонд хүрээд хөлдөнө — <b>хүйтэн бороо</b> (NA < 46 + 0.66·PA); зузаан хүйтэн давхаргад " +
      "дахин хөлдөж <b>мөсөн бөөрөнхий</b> (NA > 66 + 0.66·PA). <b>Мөндөр:</b> өргөх урсгал w-д тогтох хэмжээ D ≈ (w/14)² см, 0 °C-ээс доош хайлж багасна.<br>" +
      "Цэгүүдийн хооронд шугаман, 3 км-ээс дээш 6.5 °C/км. Мөндрийн хайлалтын коэффициент — сургалтын утга.",
    safety: "Хүйтэн бороо, хүйтэн шивэрээ зам, явган хүний замыг мөсөөр бүрхэж (харагдахгүй мөс) осол гаргадаг; утас, модны мөчир мөсний жинд тасарна — тэр үед зорчихгүй, " +
      "унасан утаснаас 10 м-ээс хол байна. Мөндөртэй аадрын үед байшинд хоргодоно.",
    steps: ["Профилийн 6 цэгийг тохируулж T–z самбараас 0 °C түвшин, хайлах давхаргын зузааныг уншина.", "«Унагах» — бөөм үүлнээс унаж фаз нь өөрчлөгдөхийг (өнгө) ажиглана.",
      "Унагахаас өмнө төрлийг таамаглана.", "«Шинэ даалгавар»-ын төрлийг (жишээ нь хүйтэн бороо) үүсгэх профиль тохируулна.", "4-өөс доошгүй өөр төрөл (цас, бороо, хүйтэн бороо, бөөрөнхий …) гаргана.", "«Дүгнэлт»."],
    params: TK.map((k, i) => ({ k, n: `Температур ${ZN[i] ? nf(ZN[i] / 1000, 1) + " км" : "газрын гадаргад"}`, u: "°C", min: -25, max: 30, step: 0.5, v: [2, 0.5, -1, -3, -5, -10][i] })).concat([
      { k: "top", n: "Үүлний оройн өндөр", u: "км", min: 1, max: 6, step: 0.5, v: 5 },
      { k: "conv", n: "Аадар үүл (Cb, мөндөр)", bool: true, v: false },
      { k: "w", n: "Аадар үүлний өргөх урсгал", u: "м/с", min: 5, max: 45, step: 1, v: 20 },
      { k: "pred", n: "Таны таамаг", opts: [["none", "— таамаглахгүй —"]].concat(["snow", "wet", "rain", "dz", "fzra", "fzdz", "pl", "mix", "hail", "shra"].map((k) => [k, PT[k]])), v: "none" }]),
    actions: [{ k: "drop", n: "Унагах", icon: "drop", pri: true }, { k: "task", n: "Шинэ даалгавар", icon: "shuffle" }, { k: "ex", n: "Жишээ профиль", icon: "info" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Температур, °C", y: "Өндөр, км", type: "line", series: [{ n: "Температурын профиль", c: "#dc2626" }], lines: [{ x: 0, n: "0 °C", c: "#f97316" }] },
    cols: ["№", "T₀, °C", "Хайлах давхарга, м", "PA, Ж/кг", "NA, Ж/кг", "Таамаг", "Үр дүн", "Даалгавар", "✓/✗"],
    view: K.view({ w: 15, h: 8.6, target: [0.6, 3.3, 0], dir: [0, 0.2, 1] }),
    reset() { st.seed = seed0(); st.ti = rx(st.seed)() * TASKS.length | 0; st.n = 0; st.on = 0; st.ph = 0; st.log = []; X.clearRows(); X.result(null); draw(); },
    onParam(k) { if (k === "pred") return; st.on = 0; st.ph = 0; calc(); dirty = 1; X.step(0); },
    onAction(k) {
      if (k === "drop") drop(); else if (k === "task") { st.ti = (st.ti + 1) % 1000; task(); paintB(); }
      else if (k === "ex") { const tk = TASKS[st.ti % TASKS.length], e = EX[tk]; TK.forEach((q, i) => X.setParam(q, e[i])); X.setParam("top", e[6]); X.setParam("conv", !!e[7]); X.setParam("w", e[8]);
        st.on = 0; st.ph = 0; draw(); X.note(`Жишээ профиль: «${PT[tk]}»`); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (!R) return; if (dirty) { dirty = 0; draw(); } const t = performance.now() / 1000;
      if (st.on) { st.ph = Math.min(1, st.ph + dt / DUR); if (st.ph >= 1) land(); }
      const zt = cb * 1000, z = zt * (1 - st.ph), p = st.on ? phAt(z) : null; TG.visible = !!st.on; lT.show(!!st.on);
      if (p) { TG.position.y = yZ(z); TG.material.color.copy(colC(PH[p][0])); lT.at([CX, yZ(z) + 0.3, CZ + 0.95]).set(`${PH[p][1]} · ${nf(z, 0)} м · ${nf(R.Tz(z), 1)} °C`); }
      const n = st.on || st.ph >= 1 ? FP.n : 0;
      for (let i = 0; i < FP.n; i++) { if (i >= n) { FP.hide(i); continue; } const [u, v, o] = FO[i], q = (t * 0.12 + o) % 1, zz = zt * (1 - q), pp = phAt(zz);
        FP.set(i, CX + (u - 0.5) * 1.8, yZ(zz), CZ + (v - 0.5) * 1.3); FP.col(i, PH[pp][0]); }
      FP.flush(); },
    read: () => [["Газрын температур", nf(R?.Ts, 1), "°C"], ["0 °C түвшин", R && R.zs.length ? R.zs.map((z) => nf(z, 0)).join(", ") : "—", "м"], ["Хайлах давхаргын зузаан", nf(R?.mlt, 0), "м"],
      ["PA (хайлах энерги)", nf(R?.PA, 1), "Ж/кг"], ["NA (газрын хүйтэн давхарга)", nf(R?.NA, 1), "Ж/кг"], ["Үүлний оройн T", nf(R?.Ttop, 0), "°C"],
      ["Хур тунадас", R && st.ph >= 1 && !st.on ? PT[R.key] : "—"], ["Мөндөр", R && R.conv ? nf(R.hd, 1) : "—", "см"], ["Даалгавар", PT[TASKS[st.ti % TASKS.length]]]],
    busy: () => !!st.on,
    snap: () => pack({ seed: st.seed, ti: st.ti, n: st.n, on: st.on, ph: st.ph, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.ti = int(s.ti, 0, 999, 0); st.n = int(s.n, 0, 9999, 0); st.on = s.on ? 1 : 0; st.ph = num(s.ph, 0, 1, 0);
      const KY = Object.keys(PT); st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 7).map((r) => [oneOf(r[0], KY, "rain"), oneOf(r[1], KY.concat(["none"]), "none"), oneOf(r[2], TASKS, "snow"),
        r[3] ? 1 : 0, num(r[4], 0, 1e4, 0), num(r[5], 0, 1e4, 0), num(r[6], 0, 20, 0)]);
      draw();
    },
  };
};

/* ======================= light — аянга: цэнэг, гэрэл-дууны хоцролт, 30-30 дүрэм ======================= */
M.light = (X, K, B, G) => {
  const P = X.p, YK = 0.42, SC = 0.4, OBX = 3.0, OBZ = 0.9, CZ = -1.6, D0 = 20, HEAR = 20;
  const st = { seed: seed0(), y0: 3, on: 0, t: 0, acc: 0, shel: 0, tSh: -1, tOut: -1, tWarn: -1, bad: 0, ms: [], log: [] };
  let EV = [], ei = 0, last = null, flashT = -9, vt = 0, Y0 = 0, xsNow = D0, gB = KIT.gate(4), gC = KIT.gate(3);
  const g0 = strip(17, "plain", 97, 25, 30), GT = G.terrain(g0, { size: 16, hx: 1.5, at: [0, 0, -1], color: "elev", tag: "Тал хээр (хэвтээ масштаб 1 км ≈ 0.42 дм)" });
  Y0 = GT.yOf(gstats(g0).mean); const yZ = (km) => Y0 + km * YK;
  const CK = clouds(K, G, { nb: 300, nv: 20, np: 60, nf: G.low ? 200 : 360, ps: 0.2, fs: 0.05 });
  const QB = K.inst(K.ballGeo(), 48, { r: 0.4 }); [QB.mesh].forEach((m) => (m.renderOrder = 3));
  const QL = [K.text("+40 Кл · 10 км", { h: 0.2, color: "#b91c1c", bg: "#fef2f2", bold: true }), K.text("−40 Кл · 6 км", { h: 0.2, color: "#1d4ed8", bg: "#eff6ff", bold: true }), K.text("+ · 2 км", { h: 0.18,
    color: "#b91c1c", bg: "#fef2f2", bold: true })];
  QL.forEach((q) => K.put(q));
  const BOLT = K.trace(24, "#fef9c3", 0.03), LT = new T.PointLight(0xdbeafe, 0, 40); K.put(LT, 0, 4, 0);
  const RING = new T.Mesh(K.ballGeo(), K.own("#93c5fd", { op: 0.12, side: 1, e: "#60a5fa", ei: 0.3 })); RING.renderOrder = 2; K.put(RING); X.tag(RING, "Дууны долгион (аянгын нүргээн) ~343 м/с");
  const MAN = K.put(K.person({ c: "#b45309" }), OBX, gy(GT, OBX, OBZ), OBZ, -0.6, 0.6); X.tag(MAN.g || MAN, "Ажиглагч: секундомер (гэрэл → дуу)");
  const HS = K.sculpt("gc-house", (s) => s.box(1.3, 0.85, 1.0, 0, 0, 0, "#e7e5e4").cone(0.98, 0.5, 0, 0.85, 0, "#991b1b", { seg: 4, ry: Math.PI / 4, sz: 0.8 }).box(0.26, 0.5, 0.02, 0.2, 0, 0.51, "#78350f")
    .box(0.24, 0.22, 0.02, -0.32, 0.38, 0.51, "#bae6fd").rod([0.5, 1.0, 0], [0.5, 1.55, 0], 0.012, "#94a3b8"));
  const HX = 5.4, HZ = -0.2; K.put(HS, HX, gy(GT, HX, HZ), HZ, -0.2); X.tag(HS, "Хоргодох байр (аянга зайлуулагчтай) — дарж хоргодох/гарах", () => shelter());
  const TR = G.trees(3, { kind: "broad", scale: 1.3 }); [[1.5, -0.5], [7.0, -1.6], [-6.5, -1.9]].forEach(([x, z], i) => TR.set(i, x, gy(GT, x, z), z, 1 + 0.2 * i));
  const FM = K.sculpt("gc-mill", (s) => s.cyl(0.03, 0.03, 0.55, 0, 0, 0, "#64748b").cyl(0.14, 0.14, 0.06, 0, 0.55, 0, "#e2e8f0").cyl(0.12, 0.12, 0.02, 0, 0.61, 0, "#16a34a", { e: 1 }));
  K.put(FM, OBX + 0.7, gy(GT, OBX + 0.7, OBZ - 0.3), OBZ - 0.3); X.tag(FM, "Газрын цахилгаан орны хэмжигч (field mill)");
  const PB = G.board(1024, 640, { w: 4.4, at: [5.0, 0.4, -2.6], tilt: 0, title: "30-30 дүрэм" });
  const lW = K.label("", [OBX, 1.5, OBZ], { cls: "hot" }), lE = K.label("", [OBX + 0.7, 1.2, OBZ - 0.3], { wide: true }), lS = K.label("", [0, 6, CZ]), lH = K.label("", [HX, 2, HZ], { wide: true });
  const cv = () => cSnd(+P.T), vS = () => +P.v / 3600;
  const xs = (t) => D0 - vS() * t;
  const dist = (x) => Math.hypot(x, st.y0);
  function gen() {
    const R = rx(hash(st.seed, 3)); st.y0 = 1 + 4 * R(); EV = []; const tEnd = (2 * D0) / vS(); let t = 20;
    while (t < tEnd && EV.length < 400) { const x = xs(t) + (R() - 0.5) * 4, cg = R() < 0.3, d = dist(x), act = Math.abs(xs(t)) < 18 ? 1 : 0.25; if (R() < act) EV.push({ t, x, cg, d, th: t + d * 1000 / cv(),
      aud: d <= HEAR, ok: 0 }); t += -Math.log(1 - R()) * 28; }
    ei = 0; last = null;
  }
  function cloud() {
    const A = REC(); GEN.Cb(A, { x: 0, z: CZ, w: 0.9, y0: Y0, yk: YK, b: 1.4, t: 12, R: rx(hash(st.seed, 9)), q: 1, gy: Y0, d: 0.7 }); CK.cz = P.cut ? CZ + 0.05 : Infinity;
    CK.begin(); for (const it of A.L) CK[it[0]](...it.slice(1)); CK.end();
    const R = rx(7); for (let i = 0; i < 48; i++) { const k = i < 20 ? 0 : i < 40 ? 1 : 2, h = [10, 6, 2][k], s = [0.9, 0.75, 0.35][k];
      QB.set(i, (R() - 0.5) * s * 2, yZ(h) + (R() - 0.5) * 0.5, CZ + 0.15 + (R() - 0.5) * 0.3, 0.09); QB.color(i, k === 1 ? "#2563eb" : "#dc2626"); }
  }
  function place() {
    const dx = OBX - xsNow * SC; for (const m of [CK.BL.mesh, CK.VL.mesh, CK.PS.g, CK.FN.g, QB.mesh]) m.position.x = dx;
    QB.mesh.visible = !!P.cut; QL.forEach((q, i) => { q.visible = !!P.cut; q.position.set(dx + 1.35, yZ([10, 6, 2][i]), CZ + 0.4); });
    lS.at([dx, yZ(12.6), CZ]).set(`Аадар үүл · ${nf(dist(xsNow), 1)} км · ${nf(+P.v, 0)} км/ц`);
  }
  // газрын цахилгаан орон: гурван туйлт цэнэг + толин дүрс, E = Σ 2kQH/(H² + d²)^1.5 (+ цэлмэг үеийн 0.13 кВ/м)
  const Ef = (d) => { let e = 0.13; for (const [q, h] of [[40, 10], [-40, 6], [1, 2]]) e += 2 * 9e9 * q * h * 1000 / Math.pow((h * 1000) ** 2 + (d * 1000) ** 2, 1.5) / 1000; return e; };
  function stepT() {
    st.t += 1; xsNow = xs(st.t);
    while (ei < EV.length && EV[ei].t <= st.t) { last = EV[ei]; ei++; flashT = vt; if (last.cg && last.d < 10 && !st.shel) st.bad++; }
    for (const e of EV) if (e.aud && !e.ok && e.t <= st.t && st.t >= e.th && P.auto) { e.ok = 1; meas(e, e.th - e.t); }
    const dt = last && last.aud ? last.th - last.t : NaN; if (dt <= 30 && st.tWarn < 0) { st.tWarn = st.t; X.note("Δt ≤ 30 с — аянга 10 км дотор: хоргодох байранд ор!", true); }
    if (st.t > 2 * D0 / vS() + 2400) { st.on = 0; X.note("Шуурга холдов — «Дүгнэлт»"); }
  }
  function meas(e, dt) {
    const c = cv(), est = c * dt / 1000, err = (est - e.d) / e.d * 100; st.ms.push([+(e.t / 60).toFixed(2), +dt.toFixed(1), +est.toFixed(2), +e.d.toFixed(2), P.auto ? 1 : 0, e.cg ? 1 : 0]);
    if (st.ms.length > 60) st.ms.shift();
    X.row([st.ms.length, mmss(e.t), nf(dt, 1), nf(est, 2), nf(dt / 3, 1), nf(e.d, 2), sgn(err, 0) + " %", e.cg ? "газарт (CG)" : "үүл доторх (IC)"]);
    X.plot(0, e.t / 60, est); X.plot(1, e.t / 60, e.d); if (st.ms.length >= 3) X.step(1); if (st.ms.length >= 5) X.step(2);
  }
  function hear() {
    if (P.auto) { X.note("Автомат секундомер асаалттай — унтрааж гараар хэмжинэ", true); return; }
    const e = [...EV].reverse().find((q) => q.aud && !q.ok && q.t <= st.t && st.t >= q.th - 3); if (!e) { X.note("Сонсох нүргээн алга — гэрэл харсны дараа дуу хүлээнэ", true); return; }
    e.ok = 1; meas(e, st.t - e.t);
  }
  function shelter() {
    if (!st.shel) { st.shel = 1; st.tSh = st.t; X.note("Хоргодох байранд орлоо"); X.step(3); }
    else { st.shel = 0; st.tOut = st.t; const lh = lastHeard(); X.note(lh >= 0 ? `Гарлаа: сүүлийн нүргээнээс ${mmss(st.t - lh)} өнгөрсөн${st.t - lh >= 1800 ? " ✓" : " — 30 минут хүлээх ёстой!"}` : "Гарлаа",
      lh >= 0 && st.t - lh < 1800); if (lh >= 0 && st.t - lh >= 1800) X.step(4); }
  }
  const lastHeard = () => { let t = -1; for (const e of EV) if (e.aud && e.th <= st.t) t = Math.max(t, e.th); return t; };
  function paintB() {
    const c = PB.ctx, W = PB.cw, H = PB.ch, lh = lastHeard(), dt = last && last.aud ? last.th - last.t : NaN; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
    tx(c, "30-30 дүрэм", 30, 46, { s: 40, c: "#fde047", w: 800 }); tx(c, mmss(st.t), W - 30, 46, { s: 36, c: "#e2e8f0", a: "right", w: 800 });
    const L = [["1. Гэрэл → дуу ≤ 30 с (≤ 10 км) — даруй хоргод.", "#f8fafc"], ["2. Сүүлийн нүргээнээс хойш 30 мин хүлээгээд гар.", "#f8fafc"],
      [`Сүүлийн Δt: ${nf(dt, 1)} с → ${nf(cv() * dt / 1000, 1)} км (c = ${nf(cv(), 0)} м/с)`, "#93c5fd"],
      [`Сүүлийн нүргээнээс: ${lh >= 0 ? mmss(st.t - lh) : "—"}`, "#93c5fd"], [`Төлөв: ${st.shel ? "байранд" : "гадаа"} · аюултай буулт гадаа: ${st.bad}`, st.bad ? "#fca5a5" : "#86efac"]];
    let y = 120; for (const [s, cl] of L) { tx(c, s, 30, y, { s: 30, c: cl, w: 700, max: W - 60 }); y += 64; }
    const sf = st.shel ? (lh >= 0 && st.t - lh >= 1800 ? ["ГАРЧ БОЛНО", "#16a34a"] : ["ХҮЛЭЭ", "#d97706"]) : dt <= 30 ? ["ХОРГОД!", "#dc2626"] : ["АЖИГЛА", "#2563eb"];
    c.fillStyle = sf[1]; c.fillRect(30, y + 4, W - 60, 110); tx(c, sf[0], W / 2, y + 60, { s: 60, c: "#ffffff", a: "center", w: 900 }); PB.dirty();
  }
  function score() {
    const ms = st.ms, man = ms.filter((r) => !r[4]), good = man.filter((r) => Math.abs(r[2] - r[3]) / r[3] <= 0.15).length, ap = ms.filter((r) => r[0] * 60 < D0 / vS());
    let vEst = NaN; if (ap.length >= 4) { const f = X.linfit(ap.map((r) => [r[0], r[2]])); if (f) vEst = -f.a * 60; }
    const c1 = ms.length >= 5, c2 = good >= 3, c3 = vEst === vEst && Math.abs(vEst - +P.v) <= 0.3 * +P.v, c4 = st.tSh >= 0 && st.bad === 0, lh = lastHeard(),
      c5 = st.tOut >= 0 && st.tOut > st.tSh && lh >= 0 && st.tOut - lh >= 1800 && !st.shel;
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 25 : 0) + (c5 ? 20 : 0);
    st.log.push([sc, ms.length, good, st.bad]); if (st.log.length > 20) st.log.shift();
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${ms.length} нүргээний хоцролт хэмжсэн (≥ 5, 20)<br>${ok(c2)} Гараар хэмжиж ±15 %-д таарсан: ${good} (≥ 3, 20)<br>` +
      `${ok(c3)} Ойртох хурд графикаас: ${nf(vEst, 0)} км/ц (жинхэнэ ${nf(+P.v, 0)}, ±30 %, 15)<br>${ok(c4)} Цагтаа хоргодсон, гадаа аюултай (≤ 10 км) буулт: ${st.bad} (25)<br>` +
      `${ok(c5)} Сүүлийн нүргээнээс 30 мин хүлээж гарсан (20)<br>Лавлах: d = c·Δt, c = 331.3·√(1 + T/273.15) ≈ 343 м/с (20 °C) → Δt/3 ≈ км; нүргээн ~15–20 км-ээс цааш сонсогдохгүй.`);
    X.step(5);
  }
  function restart() { st.t = 0; st.acc = 0; st.shel = 0; st.tSh = st.tOut = st.tWarn = -1; st.bad = 0; st.ms = []; X.plotClear(); gen(); xsNow = D0; place(); paintB(); }
  cloud();
  return {
    title: "Аадар борооны үүлний цэнэг, аянга, гэрэл-дууны хоцролтоор зай тооцох, 30-30 дүрэм",
    goal: "Аадар үүлэнд <b>цэнэг хуваарилагдах</b> (дээд +, дунд −, доод бага +), газрын цахилгаан орон эргэх, <b>аянгын ялгаралтыг</b> ажиглаж, гэрэл ба дууны хоцролтоор " +
      "<b>зайг</b> (d = c·Δt) тооцох; зайн өөрчлөлтөөр шуурга <b>ойртох хурдыг</b> олж, <b>30-30 дүрмээр</b> цагтаа хоргодож, цагтаа гарах.",
    kit: ["Аадар үүл (Cb) — цэнэгийн зүсэлт", "Секундомер (гэрэл → дуу)", "Газрын цахилгаан орны хэмжигч", "Хоргодох байр (аянга зайлуулагч)", "30-30 самбар"],
    theory: "<b>Цэнэг:</b> үүлэнд мөсөн бөөрөнхий ба талст мөргөлдөхөд (−10…−20 °C) жижиг талст + цэнэгтэй дээш, бөөрөнхий − цэнэгтэй доор үлдэж гурван туйлт бүтэц үүснэ: ~10 км +, ~6 км −, ~2 км бага +.<br>" +
      "<b>Газрын орон:</b> толин дүрсийн аргаар E = Σ 2kQH/(H² + d²)<sup>3/2</sup>; цэлмэг үед ~+0.13 кВ/м, аадрын доор −5…−10 кВ/м болж эргэнэ (2 кВ/м-ээс дээш — аюул).<br>" +
      "<b>Зай:</b> гэрэл агшин зуур (3·10⁸ м/с), дуу c = 331.3·√(1 + T/273.15) ≈ 343 м/с (20 °C) → d = c·Δt ≈ Δt/3 км. Нүргээн ~15–20 км-ээс цааш сонсогдохгүй.<br>" +
      "<b>30-30:</b> Δt ≤ 30 с (≤ 10 км) бол хоргод; сүүлийн нүргээнээс 30 мин хүлээж гар. Цэнэгийн утга, аянгын давтамж — сургалтын утга.",
    safety: "Аянгатай үед задгай талбай, усан сан, өндөр мод, тулгуур, металл хашаанаас зайлж, аянга зайлуулагчтай барилга эсвэл хаалттай машинд хоргодоно. Ганц мод доор бүү зогс. " +
      "Хоргодох газаргүй бол хоёр хөлөө нийлүүлж бөхийж суу (газарт бүү хэвт). Хүнд аянга бууж цохиулбал даруй зүрхний амилуулалт хийж 103-т дуудна.",
    steps: ["«Эхлүүлэх» — шуурга ойртоно; цэнэгийн зүсэлтийг (+/−) ба газрын орныг ажиглана.", "Гэрэл гарахад секундомер, нүргээн сонсогдоход «Сонсов» (эсвэл автомат) — Δt ба d = c·Δt.",
      "5-аас доошгүй хэмжилт хийж графикаас ойртох хурдыг тооцно.", "Δt ≤ 30 с болмогц хоргодох байранд орно.", "Сүүлийн нүргээнээс 30 мин хүлээгээд гарна.", "«Дүгнэлт»."],
    params: [
      { k: "T", n: "Агаарын температур (дууны хурд)", u: "°C", min: -10, max: 40, step: 1, v: 20 },
      { k: "v", n: "Шуурганы хөдлөх хурд", u: "км/ц", min: 10, max: 60, step: 5, v: 30 },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [["1", "×1 (бодит)"], ["5", "×5"], ["20", "×20"], ["60", "×60"]], v: "20" },
      { k: "auto", n: "Автомат секундомер", bool: true, v: true },
      { k: "cut", n: "Үүлний цэнэгийн зүсэлт", bool: true, v: true },
    ],
    actions: [{ k: "go", n: "Эхлүүлэх / зогсоох", icon: "play", pri: true }, { k: "hear", n: "Сонсов!", icon: "timer" }, { k: "sh", n: "Хоргодох / гарах", icon: "users" },
      { k: "new", n: "Шинэ шуурга", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, мин", y: "Зай, км", type: "scatter", fit: true, series: [{ n: "c·Δt (хэмжсэн)", c: "#dc2626" }, { n: "Жинхэнэ зай", c: "#94a3b8" }], lines: [{ y: 10, n: "10 км (30 с)", c: "#f59e0b" }] },
    cols: ["№", "Гэрэл, мин:с", "Δt, с", "c·Δt, км", "Δt/3, км", "Жинхэнэ, км", "Алдаа", "Төрөл"],
    view: K.view({ w: 15.4, h: 8.0, target: [0.4, 3.2, 0], dir: [0, 0.2, 1] }),
    reset() { st.seed = seed0(); st.on = 0; st.log = []; X.clearRows(); X.result(null); restart(); cloud(); place(); },
    onParam(k) { if (k === "cut") { cloud(); place(); } else if (k === "v" || k === "T") { st.on = 0; X.clearRows(); restart(); } },
    onAction(k) {
      if (k === "go") { if (!st.on && st.t > 2 * D0 / vS() + 2400) restart(); st.on = st.on ? 0 : 1; X.step(0); }
      else if (k === "hear") hear(); else if (k === "sh") shelter();
      else if (k === "new") { st.seed = seed0(); st.on = 0; X.clearRows(); restart(); cloud(); place(); X.note("Шинэ шуурга (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); vt += dt;
      if (st.on) { st.acc += dt * +P.spd; let n = 0; while (st.acc >= 1 && n < 200) { st.acc -= 1; stepT(); n++; } place(); }
      const fa = vt - flashT, fl = fa < 0.35 && last; LT.intensity = fl ? (fa < 0.08 || (fa > 0.16 && fa < 0.22) ? 6 : 1.5) : 0;
      if (fl) { const dx = OBX - last.x * SC, R = rx(hash(st.seed, ei)), pts = []; const y1 = yZ(1.4), y2 = last.cg ? gy(GT, dx, CZ + 0.4) : yZ(5);
        for (let k = 0; k <= 20; k++) { const u = k / 20; pts.push(last.cg ? [dx + (R() - 0.5) * 0.4 * (k && k < 20 ? 1 : 0), lerp(y1, y2, u), CZ + 0.4] : [dx - 1 + 2 * u, y2 + (R() - 0.5) * 0.4, CZ + 0.3]); }
        BOLT.set(pts); LT.position.set(dx, y1, CZ + 1); } else BOLT.set([]);
      const age = last ? st.t + st.acc - last.t : 1e9, rr = age * cv() / 1000 * SC; RING.visible = !!last && last.aud && rr < dist(xsNow) * SC + 1.5 && age >= 0;
      if (RING.visible) { RING.position.set(OBX - last.x * SC, Y0, CZ + 0.4); RING.scale.set(rr, rr * 0.6, Math.max(0.2, rr * 0.5)); }
      const pend = EV.find((e) => e.aud && !e.ok && e.t <= st.t && st.t < e.th + 3);
      lW.at([OBX, gy(GT, OBX, OBZ) + 1.35, OBZ]).set(st.shel ? "байранд" : pend ? (st.t >= pend.th ? "НҮРГЭЭН!" : `⏱ ${nf(st.t - pend.t, 0)} с`) : last ? `Δt = ${nf(last.aud ? last.th - last.t : NaN, 1)} с` : "⏱ 0 с");
      (MAN.g || MAN).visible = !st.shel; lH.set(st.shel ? "Байранд хоргодож байна" : "Хоргодох байр").show(true);
      lE.set(`Цахилгаан орон ${sgn(Ef(dist(xsNow)), 1)} кВ/м`);
      if (gB(1)) paintB(); },
    read: () => { const dt = last && last.aud ? last.th - last.t : NaN;
      return [["Хугацаа", mmss(st.t), "мин:с"], ["Шуурга хүртэлх зай", nf(dist(xsNow), 1), "км"], ["Дууны хурд c", nf(cv(), 1), "м/с"], ["Сүүлийн Δt", nf(dt, 1), "с"],
        ["c·Δt", nf(cv() * dt / 1000, 2), "км"], ["Газрын цахилгаан орон", sgn(Ef(dist(xsNow)), 2), "кВ/м"], ["Хэмжилт", String(st.ms.length)], ["Төлөв", st.shel ? "байранд" : "гадаа"]]; },
    busy: () => !!st.on,
    snap: () => pack({ seed: st.seed, on: st.on, t: st.t, acc: st.acc, shel: st.shel, tSh: st.tSh, tOut: st.tOut, tWarn: st.tWarn, bad: st.bad, ms: st.ms, ok: EV.map((e) => e.ok).join(""), log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; gen(); cloud();
      st.t = int(s.t, 0, 1e5, 0); st.acc = num(s.acc, 0, 1, 0); st.on = s.on ? 1 : 0; st.shel = s.shel ? 1 : 0; st.tSh = num(s.tSh, -1, 1e5, -1); st.tOut = num(s.tOut, -1, 1e5, -1);
      st.tWarn = num(s.tWarn, -1, 1e5, -1); st.bad = int(s.bad, 0, 999, 0);
      st.ms = arr(s.ms, 60).filter((r) => Array.isArray(r) && r.length >= 6).map((r) => [num(r[0], 0, 1e4, 0), num(r[1], 0, 200, 0), num(r[2], 0, 80, 0), num(r[3], 0, 80, 1), r[4] ? 1 : 0, r[5] ? 1 : 0]);
      st.log = arr(s.log, 20).filter((r) => Array.isArray(r)).map((r) => [int(r[0], 0, 100, 0), int(r[1], 0, 99, 0), int(r[2], 0, 99, 0), int(r[3], 0, 999, 0)]);
      const okS2 = typeof s.ok === "string" ? s.ok : ""; EV.forEach((e, i) => (e.ok = okS2[i] === "1" ? 1 : 0));
      ei = 0; last = null; while (ei < EV.length && EV[ei].t <= st.t) last = EV[ei++]; xsNow = xs(st.t);
      X.plotClear(); for (const r of st.ms) { X.plot(0, r[0], r[2]); X.plot(1, r[0], r[3]); } place(); paintB();
    },
  };
};

/* ======================= fog — цацрагийн, адвекцийн, ууршилтын манан ======================= */
const FT = { rad: "цацрагийн (шөнийн хөргөлт)", adv: "адвекцийн (дулаан агаар хүйтэн нуур дээгүүр)", evap: "ууршилтын (хүйтэн агаар дулаан усан дээр)" };
const visCls = (v) => (v < 0.05 ? "маш өтгөн манан" : v < 0.2 ? "өтгөн манан" : v < 1 ? "манан" : v < 5 ? "мананцар" : v < 10 ? "уур амьсгалын бүдэгрэл" : "тунгалаг");
M.fog = (X, K, B, G) => {
  const P = X.p, NW = 97, NH = 33, CELL = 60, ZF = 700, ZL = 732, DUR = 14, HN = 14, PD = [0.1, 0.25, 0.5, 1, 2, 4];
  const st = { seed: seed0(), on: 0, h: 0, n: 0, log: [] };
  let R = null, TR = null, g = null, lastU = -1, gB = KIT.gate(4), gF = KIT.gate(10);
  function basin(seed) { const N = GK.noise(hash(seed, 5)), o = grid(NW, NH, 0, CELL);
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const u = i / (NW - 1), v = j / (NH - 1), r2 = ((u - 0.47) / 0.44) ** 2 + ((v - 0.62) / 0.62) ** 2;
      o.a[j * NW + i] = ZF + 330 * Math.pow(Math.min(1, r2), 0.85) + 18 * (1 + N.fbm(u * 6, v * 4, { oct: 4 })) * Math.min(1, r2 + 0.2); } return o; }
  g = basin(21); TR = G.terrain(g, { size: 16, hx: 3, at: [0, 0, -0.9], color: "elev", zref: ZF, tag: "Уулс хүрээлсэн хотгор (5.8 км), нуур" });
  const yE = (z) => TR.yOf(z), yL = yE(ZL);
  const LAKE = new T.Mesh(K.geo("gc-lake", () => new T.BoxGeometry(1, 0.02, 1)), K.own("#1e40af", { op: 0.88, r: 0.15, e: "#1e3a8a", ei: 0.15 })); LAKE.scale.set(4.6, 1, 2.2); K.put(LAKE, 0.9, yL, -0.6);
  X.tag(LAKE, "Нуур: усны температур Tw");
  const LX0 = 0.9 - 2.3, LX1 = 0.9 + 2.3;
  const FP = G.parts(G.low ? 500 : 1000, { size: 0.32, color: "#e2e8f0" }), RF = rx(41), CAND = [];
  for (let k = 0; k < FP.n; k++) { const x = -7.6 + 15.2 * RF(), z = -3.2 + 4.4 * RF(); CAND.push([x, z, gy(TR, x, z), RF()]); }
  const SH = [0, 1, 2].map(() => { const m = new T.Mesh(K.geo("gc-fogs", () => new T.BoxGeometry(1, 0.01, 1)), K.own("#e5e7eb", { op: 0.3, r: 1 })); m.renderOrder = 3; K.put(m); return m; });
  const scr = (s) => { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.box(0.03, 0.4, 0.03, a * 0.12, 0, b * 0.08, "#64748b"); s.rbox(0.36, 0.26, 0.28, 0.02, 0, 0.4, 0, "#f8fafc"); };
  const S1 = K.sculpt("gc-scr2", scr), S2 = K.sculpt("gc-scr2", scr), s1x = -4.6, s1z = 0.2, s2x = 6.4, s2z = -2.3;
  K.put(S1, s1x, gy(TR, s1x, s1z), s1z); K.put(S2, s2x, gy(TR, s2x, s2z), s2z); X.tag(S1, "Цаг уурын хайрцаг: хотгорын ёроол"); X.tag(S2, "Цаг уурын хайрцаг: энгэр (≈ 250 м дээш)");
  const PM = PD.map(() => K.own("#f97316", { op: 1, e: "#f97316", ei: 0.6 })), POST = PD.map((d, i) => { const x = -5.6 + Math.sqrt(d) * 3.3, z = 0.75, q = new T.Group();
    const p = new T.Mesh(K.geo("gc-post", () => new T.CylinderGeometry(0.03, 0.03, 0.9, 8).translate(0, 0.45, 0)), PM[i]), b = new T.Mesh(K.geo("gc-sign", () => new T.BoxGeometry(0.34, 0.2, 0.03).translate(0,
      0.9, 0)), PM[i]);
    q.add(p, b); K.put(q, x, gy(TR, x, z), z); X.tag(b, `Харагдах зайн тэмдэг: ${d} км`); return q; });
  const PL = PD.map((d, i) => K.text(d < 1 ? `${d * 1000} м` : `${d} км`, { h: 0.16, color: "#0f172a", bg: "#fef3c7", bold: true }));
  PL.forEach((t, i) => K.put(t, POST[i].position.x, POST[i].position.y + 1.2, 0.75));
  const MAN = K.put(K.person({ c: "#334155" }), -6.0, gy(TR, -6.0, 0.9), 0.9, 1.2, 0.5);
  const TRS = G.trees(10, { kind: "conifer", scale: 0.55 }), RT = rx(5); for (let i = 0; i < 10; i++) { const x = -7 + 14 * RT(), z = -3 + 1.4 * RT(); TRS.set(i, x, gy(TR, x, z), z, 0.8 + 0.4 * RT()); }
  const HSS = [[-3.2, -0.4], [-2.6, 0.3], [3.9, 0.4]].map(([x, z]) => { const h = K.sculpt("gc-hut", (s) => s.box(0.4, 0.28, 0.32, 0, 0, 0, "#e7e5e4").cone(0.3, 0.2, 0, 0.28, 0, "#7c2d12", { seg: 4, ry: Math.PI / 4 }));
    K.put(h, x, gy(TR, x, z), z); return h; });
  const ARW = G.arrow([-7.2, 3.2, -0.6], [-6.0, 3.2, -0.6], "#0284c7", 0.03);
  const lC = K.label("", [0, 4.4, -1], { cls: "hot" }), l1 = K.label("", [s1x, 1, s1z]), l2 = K.label("", [s2x, 1, s2z], { wide: true }), lV = K.label("", [-5.6, 2.2, 0.75]);
  const PB = G.board(1024, 400, { w: 5.2, at: [-4.6, 3.0, -3.1], tilt: 0, frame: false });
  const cool = (n, U) => 16 * (1 - 0.85 * n / 8) * Math.exp(-U / 2.5);
  // шөнийн явц (h — нар жаргаснаас хойших цаг): хотгорын ёроол, энгэр, шүүдэр цэг, манан
  function state(h) {
    const T0 = +P.T0, Td0 = tdRH(T0, +P.rh), U = +P.U, n = +P.n, Tw = +P.Tw, ty = P.type, A = cool(n, U), sun = Math.max(0, h - 12);
    const f = 1 - Math.exp(-Math.min(h, 12) / 4.5), Tf = T0 - A * f + 2.6 * sun, Tr = T0 - 0.45 * A * f + 2.2 * sun, Td = Td0 - 0.08 * Math.min(h, 12) + 0.3 * sun;
    let fog = 0, top = 0, lwc = 0, x0 = LX0, x1 = LX1, txt = "", Tc = Tf;
    if (ty === "rad") { const dT = Td - Tf; if (dT > 0 && U < 3.5) { fog = 1; lwc = clamp(300 * (wsat(Td, 930) - wsat(Tf, 930)), 0.005, 0.4); top = Math.min(260, 25 + 110 * dT); x0 = -8; x1 = 8;
      txt = "хотгорт хүйтэн агаар хуримтлагдаж шүүдэр цэгт хүрэв"; }
      else if (dT > 0) { fog = 2; txt = "салхи ≥ 3.5 м/с: агаар холилдож нам үүл (St) болж өргөгдөв"; } }
    else if (ty === "adv") { Tc = Tw; if (Td > Tw && T0 > Tw && U >= 1) { const Lk = 0.35 * U, xf = Lk * Math.log((T0 - Tw) / (Td - Tw)); if (xf < 4.6) { fog = 1; x0 = LX0 + xf; x1 = LX1 + 1.2;
        lwc = clamp(300 * (wsat(Td, 930) - wsat(Tw + 0.3, 930)), 0.005, 0.35) * clamp(Math.min(h, 2) / 2, 0.05, 1); top = clamp(30 + 30 * (Td - Tw), 30, 220);
          txt = `нуурын дээгүүр ${nf(xf, 1)} км-т шүүдэр цэгт хүрэв`; } } }
    else { const Tm = (Tw + T0) / 2, em = (es(Tw) + es(Td0)) / 2, ss = em / es(Tm); Tc = Tw; if (ss > 1 && Tw > T0) { fog = 1; x0 = LX0; x1 = LX1; lwc = clamp((ss - 1) * 0.25, 0.005, 0.2) * clamp(Math.min(h,
      1), 0.05, 1);
        top = clamp(8 * (Tw - T0), 10, 120); txt = `холих шугам ханалтаас дээш (${nf(ss * 100, 0)} %): дулаан уснаас уур хүйтэн агаарт конденсацлав`; } }
    if (fog === 1 && sun > 1.5 && ty === "rad") { const k = clamp(1 - (sun - 1.5) / 1.5, 0, 1); lwc *= k; top *= k; if (k <= 0) fog = 0; }
    const rh = 100 * es(Td) / es(Math.max(Tf, Td)), V = fog === 1 ? 3.912 / (144.7 * Math.pow(lwc, 0.88)) : clamp(30 * Math.pow(Math.max(0.01, 1 - rh / 100), 0.6), 1.2, 30);
    return { h, T0, Td0, Tf, Tr, Td, U, n, Tw, A, fog, top, lwc, V, x0, x1, txt, rh, Tc };
  }
  function onset() { for (let h = 0; h <= HN; h += 0.05) if (state(h).fog === 1) return h; return NaN; }
  function upd(force) {
    R = state(st.h); const s = R, fogOn = s.fog === 1;
    if (force || gF(1)) { const yt = P.type === "rad" ? yE(ZF + s.top) : yL + clamp(s.top / 250, 0.04, 1) * 0.9;
      for (let i = 0; i < FP.n; i++) { const [x, z, y0, q] = CAND[i], base = P.type === "rad" ? y0 : yL;
        if (!fogOn || x < s.x0 || x > s.x1 || (P.type !== "rad" && (z < -1.8 || z > 0.6)) || base > yt) { FP.hide(i); continue; }
        FP.set(i, x, lerp(base + 0.02, yt, q), z); }
      FP.flush(); const dens = clamp(s.lwc / 0.15, 0.25, 1);
      SH.forEach((m, k) => { m.visible = fogOn; if (!fogOn) return; const yy = lerp(P.type === "rad" ? yE(ZF + 5) : yL + 0.02, yt, (k + 0.5) / 3); m.position.set((s.x0 + s.x1) / 2, yy, P.type === "rad" ? -0.9 : -0.6);
        m.scale.set(Math.max(0.1, s.x1 - s.x0), 1, P.type === "rad" ? 4.2 : 2.4); m.material.opacity = 0.18 + 0.2 * dens; });
      PD.forEach((d, i) => { const o = clamp(Math.exp(-3.912 * d / s.V) * 1.2, 0, 1); PM[i].opacity = o; PM[i].transparent = o < 1; PM[i].depthWrite = o >= 1; POST[i].visible = o > 0.03; PL[i].visible = o > 0.03; }); }
    lC.set(`${hhmm(18 + st.h)} · ${FT[P.type].split(" (")[0]} · ${s.fog === 1 ? "МАНАН" : s.fog === 2 ? "нам үүл" : "манангүй"}`);
    l1.at([s1x, gy(TR, s1x, s1z) + 0.85, s1z]).set(P.type === "rad" ? `Ёроол ${nf(s.Tf, 1)} °C · Td ${nf(s.Td, 1)} °C` : `Агаар ${nf(s.T0, 1)} °C · Td ${nf(s.Td0, 1)} °C · ус ${nf(s.Tw, 1)} °C`);
    l2.at([s2x, gy(TR, s2x, s2z) + 0.85, s2z]).set(`Энгэр ${nf(s.Tr, 1)} °C`).show(P.type === "rad");
    lV.set(`Харагдац ${s.V < 1 ? nf(s.V * 1000, 0) + " м" : nf(s.V, 1) + " км"} — ${visCls(s.V)}`);
    ARW.g.visible = +P.U >= 0.5;
    if (force || gB(1)) paintB();
  }
  function paintB() { const c = PB.ctx, W = PB.cw, H = PB.ch, s = R; c.fillStyle = "rgba(15,23,42,.86)"; c.fillRect(0, 0, W, H);
    tx(c, `Шөнө ${hhmm(18 + st.h)}`, 24, 40, { s: 36, c: "#fde047", w: 800 }); tx(c, st.h >= 12 ? "нар мандсан" : "нар жаргасан", W - 24, 40, { s: 26, c: "#cbd5e1", a: "right" });
    const L = [`Шүүдэр цэгийн дутагдал T − Td = ${nf((P.type === "rad" ? s.Tf : s.T0) - s.Td, 1)} °C`, `Хөргөлтийн далайц A = 16(1 − 0.85·n/8)·e^(−U/2.5) = ${nf(s.A, 1)} °C`,
      s.fog === 1 ? `Манан: зузаан ≈ ${nf(s.top, 0)} м, LWC = ${nf(s.lwc, 3)} г/м³` : s.fog === 2 ? "Нам давхарга үүл (салхи холилдуулав)" : "Манан үүсээгүй", s.txt || "—"];
    let y = 110; for (const q of L) { y = wrap(c, q, 24, y, W - 48, 34, { s: 27, c: "#f8fafc", w: 600 }) + 14; } PB.dirty(); }
  function plotAll() { const a = [], b = [], d = []; for (let h = 0; h <= Math.min(st.h, HN) + 1e-9; h += 0.25) { const s = state(h); a.push([h, P.type === "rad" ? s.Tf : s.Tc]); b.push([h, s.Tr]); d.push([h, s.Td]); }
    X.plotSet(0, a); X.plotSet(1, P.type === "rad" ? b : []); X.plotSet(2, d); }
  function finish() {
    const on = onset(), pr = +P.pred; let vm = 99, tp = 0; for (let h = 0; h <= HN; h += 0.1) { const s = state(h); vm = Math.min(vm, s.V); tp = Math.max(tp, s.fog === 1 ? s.top : 0); }
    const f2 = (() => { for (let h = 0; h <= HN; h += 0.1) if (state(h).fog === 2) return 1; return 0; })(); st.n++;
    X.row([st.n, FT[P.type].split(" (")[0], nf(+P.T0, 1), nf(tdRH(+P.T0, +P.rh), 1), nf(+P.U, 1), `${+P.n}/8`, P.type === "rad" ? "—" : nf(+P.Tw, 1), on === on ? hhmm(18 + on) : f2 ? "нам үүл" : "үгүй",
      P.type === "rad" ? hhmm(18 + pr) : "—", vm < 1 ? nf(vm * 1000, 0) + " м" : nf(vm, 1) + " км", nf(tp, 0), visCls(vm)]);
    st.log.push([P.type, on === on ? +on.toFixed(2) : -1, pr, +vm.toFixed(3), f2, +P.U, +P.n]); if (st.log.length > 40) st.log.shift();
    X.note(on === on ? `Манан ${hhmm(18 + on)}-д эхэлж харагдац ${vm < 1 ? nf(vm * 1000, 0) + " м" : nf(vm, 1) + " км"} хүртэл буурав`
      : f2 ? "Салхитай: манан биш нам үүл үүсэв" : "Манан үүсээгүй — T шүүдэр цэгт хүрээгүй", !(on === on));
    if (on === on && P.type === "rad") X.step(1); if (on === on && P.type === "rad" && Math.abs(on - pr) <= 1) X.step(2); if (on === on && P.type !== "rad") X.step(3); if (vm < 1) X.step(4);
  }
  function score() {
    const Lg = st.log, c1 = Lg.some((r) => r[0] === "rad" && r[1] >= 0), c2 = Lg.some((r) => r[0] === "rad" && r[1] < 0 && (r[5] >= 3.5 || r[6] >= 6)),
      c3 = Lg.some((r) => r[0] === "rad" && r[1] >= 0 && Math.abs(r[1] - r[2]) <= 1);
    const c4 = Lg.some((r) => r[0] === "adv" && r[1] >= 0), c5 = Lg.some((r) => r[0] === "evap" && r[1] >= 0), c6 = Lg.some((r) => r[3] < 1) && Lg.some((r) => r[3] >= 1 && r[3] < 5);
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Цэлмэг, салхигүй шөнө хотгорт цацрагийн манан үүсгэсэн (20)<br>${ok(c2)} Салхи (≥ 3.5 м/с) эсвэл үүл (≥ 6/8) мананаас сэргийлснийг харуулсан (15)<br>` +
      `${ok(c3)} Манан эхлэх цагийг ±1 цагт таамагласан (20)<br>` +
      `${ok(c4)} Адвекцийн манан (Td > Tw) (15)<br>${ok(c5)} Ууршилтын (уурын) манан (Tw ≫ T) (15)<br>${ok(c6)} Харагдац < 1 км (манан) ба 1–5 км (мананцар) хоёуланг хэмжсэн (15)<br>` +
      "Лавлах: манан — харагдац < 1 км; цацрагийн манан цэлмэг, сэлгээгүй шөнө, хотгорт; адвекцийн — далай, нуурын хүйтэн гадарга дээр; уурын — намар, өвөл дулаан усан дээр.");
    X.step(5);
  }
  return {
    title: "Манан: цацрагийн, адвекцийн, ууршилтын; шүүдэр цэгт хүрэх нөхцөл, харагдах зай, хотгорын манан",
    goal: "Шөнийн хөргөлтөөр хотгорын ёроолын агаар <b>шүүдэр цэгт</b> хүрч <b>цацрагийн манан</b> үүсэх цагийг таамаглах; салхи, үүлшил хөргөлтөд нөлөөлөхийг харах; хүйтэн нуур дээгүүр " +
      "<b>адвекцийн</b>, дулаан усан дээр <b>ууршилтын</b> манан үүсгэх; <b>харагдах зайг</b> тэмдэгтээр хэмжиж ангилах.",
    kit: ["Хотгорын 3D загвар, нуур", "Цаг уурын 2 хайрцаг (ёроол, энгэр)", "Харагдах зайн тэмдэг (100 м – 4 км)", "Шөнийн самбар", "T, Td — хугацааны график"],
    theory: "<b>Шүүдэр цэг Td:</b> агаарыг тогтмол даралтад хөргөхөд ханах температур. T → Td болоход конденсац эхэлж манан (харагдац < 1 км) үүснэ; 1–5 км — мананцар.<br>" +
      "<b>Цацрагийн манан:</b> цэлмэг (n бага), салхигүй шөнө газар урт долгионы цацрагаар хөрнө; хүйтэн хүнд агаар энгэрээр урсаж хотгорт хуримтлагдана (хотгорын манан, температурын урвуу). " +
      "Салхи ≥ 3–4 м/с бол холилдож нам үүл болно. Нар мандахад халж арилна.<br><b>Адвекцийн манан:</b> дулаан чийглэг агаар хүйтэн гадарга (Tw < Td) дээгүүр урсахад: T(x) = Tw + (T₀ − Tw)e<sup>−x/L</sup>.<br>" +
      "<b>Ууршилтын манан:</b> маш хүйтэн агаар дулаан ус дээр: холих шугамын дунд e > eₛ(T) — «уур савсах». <b>Харагдац</b> (Кункел): V = 3.912/(144.7·LWC<sup>0.88</sup>) км.<br>" +
      "Хөргөлтийн далайц, τ = 4.5 ц, L = 0.35·U км — сургалтын утга.",
    safety: "Манантай үед харагдац 50–200 м хүртэл буурч зам, нисэх, усан тээврийн осол ихэсдэг: хурдаа сааруулж, ойрын (бүдэг) гэрлээ асааж, урдах тээврийн хэрэгслээс зай барина. " +
      "Хотгорын хүйтэн мананд агаарын бохирдол (утаа) хуримтлагддаг — амьсгалын замын өвчтэй хүмүүс гадуур удаан бүү бай.",
    steps: ["Оройн T, чийгшлээр шүүдэр цэгийг уншиж, манан эхлэх цагийг таамаглана.", "«Шөнө эхлүүлэх» — ёроол, энгэрийн хөргөлт (T, Td) ба манан үүсэхийг ажиглана.",
      "Таамгаа шалгаж, салхи, үүлшлийг өөрчилж давтана.", "Адвекцийн ба ууршилтын манангийн нөхцөлийг (Tw) тохируулна.", "Харагдах зайн тэмдгээр харагдацыг хэмжиж манан, мананцарыг ялгана.", "«Дүгнэлт»."],
    params: [
      { k: "type", n: "Мананы төрөл", opts: Object.keys(FT).map((k) => [k, FT[k]]), v: "rad" },
      { k: "T0", n: "Оройн агаарын температур (18:00)", u: "°C", min: -15, max: 25, step: 0.5, v: 10 },
      { k: "rh", n: "Оройн харьцангуй чийгшил", u: "%", min: 30, max: 100, step: 1, v: 72 },
      { k: "U", n: "Салхины хурд", u: "м/с", min: 0, max: 8, step: 0.5, v: 1 },
      { k: "n", n: "Үүлшил", u: "/8", min: 0, max: 8, step: 1, v: 0 },
      { k: "Tw", n: "Усны температур Tw", u: "°C", min: -1, max: 25, step: 0.5, v: 6 },
      { k: "pred", n: "Таны таамаг: манан эхлэх (нар жаргаснаас хойш)", u: "ц", min: 0, max: 14, step: 0.5, v: 6 },
    ],
    actions: [{ k: "go", n: "Шөнө эхлүүлэх", icon: "play", pri: true }, { k: "fin", n: "Шууд дуусгах", icon: "arrow" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Нар жаргаснаас хойш, ц", y: "Температур, °C", type: "line", series: [{ n: "T ёроол / гадарга", c: "#2563eb" }, { n: "T энгэр", c: "#f97316" }, { n: "Шүүдэр цэг Td", c: "#16a34a" }] },
    cols: ["№", "Төрөл", "T₀, °C", "Td₀, °C", "U, м/с", "Үүл", "Tw, °C", "Манан эхлэв", "Таамаг", "Хамгийн бага харагдац", "Зузаан, м", "Ангилал"],
    view: K.view({ w: 15.4, h: 8.0, target: [0, 2.0, -0.4], dir: [0, 0.4, 1] }),
    reset() { st.seed = seed0(); st.on = 0; st.h = 0; st.n = 0; st.log = []; X.clearRows(); X.result(null); upd(true); plotAll(); },
    onParam(k) { if (k === "pred") { X.step(0); return; } st.on = 0; st.h = 0; upd(true); plotAll(); },
    onAction(k) {
      if (k === "go") { st.h = 0; st.on = 1; upd(true); plotAll(); X.note(`Шөнө эхлэв: Td₀ = ${nf(tdRH(+P.T0, +P.rh), 1)} °C`); }
      else if (k === "fin") { if (!st.on) { X.note("Эхлээд «Шөнө эхлүүлэх»", true); return; } st.h = HN; st.on = 0; upd(true); plotAll(); finish(); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (!st.on) return; st.h = Math.min(HN, st.h + dt * HN / DUR); const u = Math.round(st.h * 4); if (u !== lastU) { lastU = u; plotAll(); }
      if (st.h >= HN) { st.on = 0; upd(true); plotAll(); finish(); } else upd(false); },
    read: () => { const s = R || state(0), on = onset();
      return [["Цаг", hhmm(18 + st.h)], ["Шүүдэр цэг Td", nf(s.Td, 1), "°C"], ["Ёроолын T", nf(s.Tf, 1), "°C"], ["Энгэрийн T", nf(s.Tr, 1), "°C"], ["Харьцангуй чийгшил", nf(s.rh, 0), "%"],
        ["Харагдах зай", s.V < 1 ? nf(s.V * 1000, 0) : nf(s.V, 1), s.V < 1 ? "м" : "км"], ["Ангилал", visCls(s.V)], ["Мананы зузаан", s.fog === 1 ? nf(s.top, 0) : "—", "м"],
        ["Манан эхлэх (загвар)", st.h >= HN || st.n ? (on === on ? hhmm(18 + on) : "үгүй") : "—"]]; },
    busy: () => !!st.on,
    snap: () => pack({ seed: st.seed, on: st.on, h: st.h, n: st.n, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.on = s.on ? 1 : 0; st.h = num(s.h, 0, HN, 0); st.n = int(s.n, 0, 9999, 0);
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 7).map((r) => [oneOf(r[0], Object.keys(FT), "rad"), num(r[1], -1, 14, -1), num(r[2], 0, 14, 6), num(r[3], 0, 99, 99), r[4] ? 1 : 0,
        num(r[5], 0, 8, 1), num(r[6], 0, 8, 0)]);
      upd(true); plotAll();
    },
  };
};

GK.engine("gcld", M);
})();
