/* surgalt.mn — «hist» хөдөлгүүрийн нэмэлт үзэгдлүүд (2-р хэсэг): анагаахын ангийн эдийн түвшний 3D загвар.
   lab-sim-hist2.js-ийн суурийг (SGLab.histKit.x2) дахин ашиглана — ачаалах дараалал: hist → hist2 → hist2b.
   vessel — «Цусны судас»: артерийн хана (булчинлаг / эластик / артериол — давхаргаараа телескоп маягаар), хавхлагатай вен,
            хялгасан судасны 3 хэлбэр (тасралтгүй, цонхорхой, синусоид) ба микроциркуляцийн ор (артериол → метартериол →
            прекапилляр сфинктер → хялгасан судас → венул, АВ анастомоз) дотор урсах эритроцит, лейкоцит, ялтас эс.
   Шэйдерийн нэмэлт хээ (XEXT-ээр залгана):
     22 — судасны дунд давхарга: цилиндр координатад гөлгөр булчингийн эсийн тор (цагираг чиглэлд сунасан, цөмтэй) ба
          долгионт, цонхорхой эластик ялтас (hK = r0, r1, ялтасны тоо, зузаан; hK2 = эсийн зузаан, урт, өргөн, цөмийн хувь; hS — долгион). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;

const GL22 = `
vec3 hVw(vec3 pw, vec3 pl, out float h) {
  h = 0.0;
  vec3 up = normalize(hDir);
  vec3 e1 = normalize(cross(up, abs(up.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec3 e2 = cross(up, e1);
  float a = dot(pl, up);
  vec2 q = vec2(dot(pl, e1), dot(pl, e2));
  float r = length(q);
  float t = atan(q.y, q.x) * r;
  float fr = fwidth(r);
  float ft = fwidth(t) + fwidth(a) + 1e-6;
  float cyl = 1.0 - smoothstep(0.08, 0.35, fr / ft);
  float L = (r - hK.x) / hK2.x;
  float li = floor(L);
  float lf = mix(L - li, 0.5, cyl);
  float sh = hH(vec3(li, 1.7, 3.1));
  float ca = a / hK2.z + hH(vec3(li, 5.3, 0.7));
  float ai = floor(ca);
  float af = ca - ai;
  float ct = t / hK2.y + sh + 0.5 * mod(ai, 2.0);
  float ci = floor(ct);
  float cf = ct - ci;
  vec3 id = hH3(vec3(li, ci, ai));
  float fL = fwidth(L) + 1e-5;
  float fT = fwidth(ct) + 1e-5;
  float fA = fwidth(ca) + 1e-5;
  float vis = 1.0 - smoothstep(0.3, 0.8, max(fT, fA));
  float bL = (1.0 - smoothstep(0.0, 0.06 + fL, min(lf, 1.0 - lf))) * (1.0 - cyl);
  float bT = 1.0 - smoothstep(0.0, 0.025 + fT, min(cf, 1.0 - cf));
  float bA = 1.0 - smoothstep(0.0, 0.06 + fA, min(af, 1.0 - af));
  vec3 col = hC1 * (0.88 + 0.2 * id.x);
  col *= 0.94 + 0.12 * hN(pl / hK2.x * 0.7);
  col = mix(col, col * 0.78, max(max(bL, bT), bA * 0.7) * vis * 0.45);
  vec3 dn = vec3((lf - 0.5) / 0.3, (cf - 0.5 - (id.y - 0.5) * 0.25) / 0.32, (af - 0.5) / 0.34);
  float nuc = (1.0 - smoothstep(0.72, 1.0, length(dn))) * step(id.z, hK2.w);
  col = mix(col, hC2 * (0.78 + 0.35 * hN(pl / hK2.x * 3.0)), nuc * vis);
  h += nuc * 0.3;
  if (hK.z > 0.5) {
    float sp = (hK.y - hK.x) / hK.z;
    float rw = r + hS * sin(t / sp * 0.9 + a / sp * 0.35) + hS * 0.5 * sin(a / sp * 1.3 + 2.0);
    float lp = (rw - hK.x) / sp;
    float d = min(fract(lp), 1.0 - fract(lp));
    float fw = fwidth(lp) + 1e-5;
    float lam = 1.0 - smoothstep(hK.w * 0.5, hK.w * 0.5 + fw * 1.2, d);
    float hole = smoothstep(0.78, 0.86, hN(vec3(floor(lp + 0.5) * 3.7, t / sp * 0.8, a / sp * 0.8)));
    lam *= 1.0 - hole * 0.9;
    float lv = 1.0 - smoothstep(0.35, 0.9, fw);
    col = mix(col, hC3 * (0.85 + 0.25 * hN(pl / sp * 2.0)), lam * mix(0.55, 1.0, lv) * (1.0 - cyl * 0.6));
    h += lam * 0.35;
  }
  return col;
}
`;

function start(X2) {
const { TAU, clamp, lerp, sstep, fin, nf, fmtLen, rng, RM, md, mdAdd, volMD, flipMD, ringMD, lathe, XEXT, base, flat, takeFocus } = X2;
if (!XEXT.key.includes("v")) { XEXT.lib += GL22; XEXT.disp += "\n  if (hPat == 22) return hVw(pw, pl, h);"; XEXT.key += "v"; }

/* ======================= геометр ======================= */
// Хоёр тор (O — гадна, I — дотор; мөр i, багана j) хооронд хаалттай бие: гадна талын нормаль ∂j × ∂i.
// sec — нийтлэг оройтой (огтлолд), ren — гадаргуу бүр тусдаа оройтой (хурц ирмэг).
function shellMD(O, I, wrap) {
  const sec = md(), ren = md(), nx = O.length - 1, cols = O[0].length, nt = wrap ? cols : cols - 1;
  const ids = (d, g) => g.map((row) => row.map((p) => { d.p.push(p[0], p[1], p[2]); return d.p.length / 3 - 1; }));
  const grid = (d, A, flip) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nt; j++) { const j1 = (j + 1) % cols, a = A[i][j], b = A[i][j1], c = A[i + 1][j], e = A[i + 1][j1]; if (flip) d.i.push(a, e, b, a, c, e); else d.i.push(a, b, e, a, e, c); } };
  const strip = (d, a, b, flip) => { for (let k = 0; k < a.length - 1; k++) { if (flip) d.i.push(a[k], b[k + 1], a[k + 1], a[k], b[k], b[k + 1]); else d.i.push(a[k], a[k + 1], b[k + 1], a[k], b[k + 1], b[k]); } };
  const ring = (row) => (wrap ? row.concat([row[0]]) : row);
  const build = (d, split) => {
    const Oi = ids(d, O), Ii = split ? ids(d, I) : ids(d, I);
    grid(d, Oi, false); grid(d, Ii, true);
    const E = (g) => (split ? ids(d, g) : null);
    const O0 = split ? E([O[0]])[0] : Oi[0], I0 = split ? E([I[0]])[0] : Ii[0], O1 = split ? E([O[nx]])[0] : Oi[nx], I1 = split ? E([I[nx]])[0] : Ii[nx];
    strip(d, ring(O0), ring(I0), true); strip(d, ring(O1), ring(I1), false);
    if (!wrap) {
      const col = (g, j) => g.map((row) => row[j]);
      const c0o = split ? ids(d, [col(O, 0)])[0] : col(Oi, 0), c0i = split ? ids(d, [col(I, 0)])[0] : col(Ii, 0);
      const c1o = split ? ids(d, [col(O, cols - 1)])[0] : col(Oi, cols - 1), c1i = split ? ids(d, [col(I, cols - 1)])[0] : col(Ii, cols - 1);
      strip(d, c0o, c0i, false); strip(d, c1o, c1i, true);
    }
  };
  build(sec, false); build(ren, true);
  if (volMD(sec) < 0) { flipMD(sec); flipMD(ren); }
  return { ren, sec };
}
// Цилиндр координатын давхарга: x — тэнхлэг, θ нь +y-ээс +z рүү; rI(θ, x), rO(θ, x); бүтэн цагираг (wrap) эсвэл сектор
function secMD(rI, rO, th0, th1, x0, x1, nt, nx, wrap) {
  const cols = wrap ? nt : nt + 1, G = (f) => { const g = []; for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), row = []; for (let j = 0; j < cols; j++) { const th = lerp(th0, th1, j / nt), r = f(th, x); row.push([x, r * Math.cos(th), r * Math.sin(th)]); } g.push(row); } return g; };
  return shellMD(G(rO), G(rI), wrap);
}
// Зузаантай муруй хавтас: F(u, v) → [x, y, z], u, v ∈ [0, 1]
function sheetMD(F, nu, nv, th) {
  const P = [], N = [];
  for (let i = 0; i <= nv; i++) { const v = i / nv, rp = [], rn = []; for (let j = 0; j <= nu; j++) { const u = j / nu, p = F(u, v), e = 1e-3, pu = F(Math.min(1, u + e), v), pu0 = F(Math.max(0, u - e), v), pv = F(u, Math.min(1, v + e)), pv0 = F(u, Math.max(0, v - e));
    const du = [pu[0] - pu0[0], pu[1] - pu0[1], pu[2] - pu0[2]], dv = [pv[0] - pv0[0], pv[1] - pv0[1], pv[2] - pv0[2]], n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]], l = Math.hypot(n[0], n[1], n[2]) || 1;
    rp.push(p); rn.push([n[0] / l, n[1] / l, n[2] / l]); } P.push(rp); N.push(rn); }
  const off = (s) => P.map((row, i) => row.map((p, j) => [p[0] + N[i][j][0] * s, p[1] + N[i][j][1] * s, p[2] + N[i][j][2] * s]));
  return shellMD(off(th / 2), off(-th / 2), false).sec;
}
// Хоёр талаараа хотгор диск (Evans–Fung): голч 1, тэнхлэг y
function rbcProf(n) { const o = [[0, 0]]; for (let k = 0; k <= n; k++) { const x = Math.sin((k / n) * (Math.PI / 2)), T = Math.sqrt(Math.max(0, 1 - x * x)) * (0.81 + 7.83 * x * x - 4.39 * x ** 4) / 7.82; o.push([0.5 * x, 0.5 * Math.max(T, 0.004)]); } const top = o.slice(1); const bot = top.slice().reverse().map(([r, y]) => [r, -y]); return [[0, top[0][1]]].concat(top.slice(1), bot.slice(1, -1), [[0, -top[0][1]]]); }
// Цэгүүдийн дагуух полилин: τ (хугацаа) — хурдаар; at(τ) → {p, d, v}
function route(pts, sp) {
  const P = [], cum = [0]; for (let k = 0; k < pts.length; k++) P.push(pts[k]);
  for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); cum.push(cum[k - 1] + l / ((sp[k - 1] + sp[k]) / 2)); }
  const at = (tau) => { const T = cum[cum.length - 1]; tau = clamp(tau, 0, T); let lo = 0, hi = cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= tau) lo = m; else hi = m; } const f = (tau - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo]), a = P[lo], b = P[hi], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return { x: a[0] + dx * f, y: a[1] + dy * f, dx: dx / l, dy: dy / l, v: lerp(sp[lo], sp[hi], f), k: lo }; };
  return { P, sp, cum, T: cum[cum.length - 1], at };
}
// x-ээр монотон полилиний [xa, xb] хэсэг
function subX(path, xa, xb) { const o = [], yAt = (x) => { for (let k = 1; k < path.length; k++) { const a = path[k - 1], b = path[k]; if ((x - a[0]) * (x - b[0]) <= 0) { const f = (x - a[0]) / ((b[0] - a[0]) || 1); return a[1] + (b[1] - a[1]) * f; } } return x < path[0][0] ? path[0][1] : path[path.length - 1][1]; }; o.push([xa, yAt(xa)]); for (const p of path) if (p[0] > Math.min(xa, xb) + 1e-6 && p[0] < Math.max(xa, xb) - 1e-6) o.push(p.slice()); o.push([xb, yAt(xb)]); if (xa > xb) { const m = o.slice(1, -1).reverse(); return [o[0]].concat(m, [o[o.length - 1]]); } return o; }
const dens = (pts, step) => { const o = [pts[0]]; for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let s = 1; s <= n; s++) o.push([lerp(a[0], b[0], s / n), lerp(a[1], b[1], s / n)]); } return o; };

/* ======================= 3. ЦУСНЫ СУДАС (hist.vessel) ======================= */
// [монгол нэр, латин нэр, тайлбар, хэмжээ]
const VINFO = {
  // 1 · артерийн хана
  end: ["Эндотели", "endothelium", "Хөндийг доторлосон хавтгай эсийн нэг давхарга; эсүүд урсгалын дагуу сунасан, нягт ба завсрын холбоостой. NO, простациклин ялгаруулж судсыг тэлж, бүлэгнэлтийг саатуулна.", ["Эс ≈ 10–15 × 25–50 мкм", "Зузаан ≈ 0.2–0.5 мкм"]],
  sub: ["Эндотелийн доорх давхарга", "stratum subendotheliale", "Дотор давхаргын сул холбогч эд (коллаген, эластин, цөөн гөлгөр булчингийн эс). Насаар зузаарна; атеросклерозын товруу энд үүснэ.", []],
  iel: ["Дотор эластик мембран", "membrana elastica interna", "Цонхорхой эластин хавтан — дотор ба дунд давхаргын хил. Артери агшихад долгионтой харагдана; нүхээр нь бодис, эсийн сэжүүр нэвтэрнэ.", ["≈ 1–2 мкм"]],
  art: ["Дунд давхарга (булчинлаг артери)", "tunica media", "Цагираг (бага зэрэг мушгиа) байрласан 10–40 давхар гөлгөр булчингийн эс, тэдгээрийн хооронд эластик ба III хэвийн коллаген ширхэг. Агшиж, суларч голч ба урсгалыг тохируулна («хуваарилагч артери»).", ["Гөлгөр булчингийн эс ≈ 5 × 50–100 мкм"]],
  ela: ["Дунд давхарга (эластик артери)", "tunica media", "40–70 цонхорхой эластик ялтас ба хоорондох гөлгөр булчингийн эс: систолд сунаж энерги хуримтлуулан, диастолд буцаж агшин урсгалыг тасралтгүй болгоно (Windkessel). Гол судас, уушгины артери.", ["Ялтас хоорондын зай ≈ 15–20 мкм", "Дунд давхарга ≈ 1–1.5 мм"]],
  arl: ["Дунд давхарга (артериол)", "tunica media arteriolae", "1–2 давхар гөлгөр булчингийн эс. Агшилт нь захын эсэргүүцлийн гол хэсгийг үүсгэж, хялгасан сүлжээ рүү орох урсгалыг хуваарилна («эсэргүүцлийн судас»).", ["Хөндий ⌀ < 100 мкм"]],
  eel: ["Гадна эластик мембран", "membrana elastica externa", "Дунд ба гадна давхаргын хил дэх эластик давхарга; булчинлаг артерид тод, артериолд байхгүй.", ["≈ 1 мкм"]],
  adv: ["Гадна давхарга", "tunica adventitia (externa)", "Уртааш чиглэсэн I хэвийн коллаген, эластик ширхэг, фибробласт: судсыг орчны эдэд бэхэлж хэт сунахаас хамгаална; судасны судас, мэдрэлийг агуулна.", []],
  vv: ["Судасны судас", "vasa vasorum", "Том, дунд судасны гадна давхарга ба дунд давхаргын гадна хэсгийг тэжээх жижиг артери, вен; дотор хэсэг нь хөндийн цуснаас шингэлтээр тэжээгдэнэ. Артериолд байхгүй.", []],
  nv: ["Судасны мэдрэл", "nervi vasorum", "Симпатик миелингүй ширхэг: гадна давхаргад сүлжээ үүсгэж, ялгаруулсан норадреналин нь дунд давхарга руу шингэж судсыг агшаана.", []],
  fb: ["Фибробласт", "fibroblastus", "Гадна давхаргын коллаген, үндсэн бодисыг нийлэгжүүлэх хавтгай, сэрээт эс.", ["Цөм ≈ 10–15 мкм"]],
  // 2 · вен
  vend: ["Венийн эндотели", "endothelium venae", "Хөндийг доторлох хавтгай эс; хавхлагын хавтасны хоёр талыг ч бүрхэнэ.", []],
  vmed: ["Дунд давхарга (вен)", "tunica media venae", "Нимгэн: 2–4 давхар цагираг гөлгөр булчин, коллаген ихтэй. Даралт бага тул хана нимгэн, хөндий өргөн — огтлолд хавтгайрсан харагдана.", []],
  vadv: ["Гадна давхарга (вен)", "tunica adventitia venae", "Венийн хамгийн зузаан давхарга: уртааш коллаген, эластик ширхэг; томоохон венд уртааш гөлгөр булчингийн багцтай.", []],
  vlv: ["Венийн хавхлага", "valvula venosa", "Дотор давхаргын хоёр хавтас: эндотелиар бүрхэгдсэн, коллаген-эластик цөмтэй. Цус зүрх рүү урсахад хананд наалдаж нээгдэнэ; буцахад синус дүүрч хавтаснууд хаагдана — булчингийн шахуургатай хамт урсгалыг нэг чиглэлд байлгана.", []],
  // 3 · хялгасан судас
  cap: ["Тасралтгүй хялгасан судас", "capillare continuum", "Эндотели ба суурь мембран тасралтгүй, эс хооронд нягт холбоос; бодис цэврүүгээр (трансцитоз) ба эс хоорондын нарийн завсраар шилжинэ. Булчин, арьс, уушги, ТМС (цус-тархины хаалт).", ["⌀ 5–10 мкм", "Хана ≈ 0.2–0.5 мкм"]],
  cfe: ["Цонхорхой хялгасан судас", "capillare fenestratum", "Эндотелийн нимгэн хэсэгт 60–80 нм цонх (ихэвчлэн диафрагмтай), суурь мембран тасралтгүй — шингэн, жижиг молекул хурдан шилжинэ. Гэдэс, дотоод шүүрлийн булчирхай; бөөрний бөөрцөгт диафрагмгүй.", ["⌀ 5–10 мкм"]],
  csi: ["Синусоид (тасалдалтай) хялгасан судас", "capillare sinusoideum (discontinuum)", "Өргөн, жигд бус хөндий; эндотелийн эс хооронд том завсар, диафрагмгүй цонх, суурь мембран тасархай эсвэл байхгүй — эс, том уураг нэвтэрнэ. Элэг, дэлүү, улаан чөмөг.", ["⌀ 30–40 мкм хүртэл (загварт жижигрүүлсэн)"]],
  fen: ["Цонх (фенестра) ба диафрагм", "fenestra endothelialis, diaphragma", "Эндотелийн нимгэн хэсгийг нэвтэлсэн дугуй нүх; 4–5 нм нимгэн диафрагм (PV-1 уураг) хаана. Синусоидын цонх диафрагмгүй, бүлгээрээ («шигшүүр хавтан»).", ["⌀ 60–80 нм (загварт томруулсан)"]],
  bl: ["Суурь мембран (хавтан)", "lamina basalis", "IV хэвийн коллаген, ламинин бүхий нимгэн хавтан: эндотелийг бүрхэж, перицитийг хоёр давхаргынхаа дунд багтаана. Синусоидад тасархай.", ["≈ 50–100 нм (загварт томруулсан)"]],
  per: ["Перицит", "pericytus", "Хялгасан судас, венулыг сэрээгээрээ ороосон, суурь мембранд бүрхэгдсэн эс: агшиж урсгалыг тохируулна, эндотелийг тогтворжуулна, үүдэл эсийн шинжтэй.", []],
  enu: ["Эндотелийн цөм", "nucleus endotheliocyti", "Хавтгай, урсгалын дагуу сунасан цөм — хөндий рүү товойно.", ["≈ 10 × 3 мкм"]],
  tj: ["Эс хоорондын холбоос", "zonula occludens, macula adherens", "Хоёр эндотелийн эсийн давхацсан ирмэг: тасралтгүй хялгасанд нягт, ТМС-д бүрэн битүү (цус-тархины хаалт).", []],
  pv: ["Пиноцитын цэврүү, кавеол", "vesiculae pinocytoticae, caveolae", "Эсийн хоёр гадаргуу дахь цэврүү: уураг, шингэнийг эсийн дундуур зөөнө (трансцитоз). Тасралтгүй хялгасанд элбэг.", ["⌀ ≈ 70 нм (загварт томруулсан)"]],
  // 4 · микроциркуляци
  tar: ["Төгсгөлийн артериол", "arteriola terminalis", "Хялгасан сүлжээг тэжээх хамгийн жижиг артериол: нэг давхар гөлгөр булчинтай — сүлжээ рүү орох урсгалыг тохируулна.", ["⌀ 10–30 мкм"]],
  met: ["Метартериол, дамжин өнгөрөх суваг", "metarteriola, canalis praeferentialis", "Артериолоос венул руу шууд дамжих суваг: эхэн хэсэгт тасархай гөлгөр булчинтай, түүнээс хялгасан судас салаална; цааш булчингүй «дамжин өнгөрөх суваг» болно.", ["⌀ 10–20 мкм"]],
  pcs: ["Прекапилляр сфинктер", "sphincter precapillaris", "Хялгасан судасны эхэнд байх гөлгөр булчингийн цагираг: эдийн бодисын солилцоонд (CO₂, H⁺, аденозин, NO) суларч, нээлттэй хялгасны тоог өөрчилнө.", []],
  cpl: ["Жинхэнэ хялгасан судас", "vasa capillaria", "Эндотели + суурь мембран (+ перицит): цус ба эдийн солилцооны гол хэсэг. Эритроцит нэг эгнээгээр ≈ 0.3–1 мм/с хурдтай урсана.", ["⌀ 5–10 мкм", "Урт ≈ 0.5–1 мм"]],
  pcv: ["Капиллярын дараах венул", "venula postcapillaris", "Эндотели + перицит: гистамин, брадикинины нөлөөгөөр эс хооронд завсар үүсч, үрэвслийн үед шингэн, лейкоцит гарах гол газар.", ["⌀ 15–50 мкм"]],
  ava: ["Артерио-венийн анастомоз", "anastomosis arteriovenosa", "Зузаан булчинлаг ханатай шууд холбоос: нээгдэхэд цус хялгасан сүлжээг тойрч венул руу шилжинэ — арьсанд дулаан ялгаруулалтыг тохируулна.", ["⌀ 20–50 мкм"]],
  smc: ["Гөлгөр булчингийн эс (артериол)", "myocytus levis", "Артериол, метартериолыг цагирагаар ороосон эс: симпатик мэдрэл, орон нутгийн хүчин зүйлээр агшиж суларна.", []],
  rbc: ["Эритроцит", "erythrocytus", "Хоёр талаараа хотгор, цөмгүй диск: гемоглобиноор O₂, CO₂ зөөнө. Хялгасанд нугаралж, нэг эгнээгээр урсана.", ["⌀ 7.5 мкм", "Зузаан ≈ 2.5 мкм (ирмэг) / 0.8 мкм (төв)"]],
  wbc: ["Лейкоцит (нейтрофил)", "granulocytus neutrophilus", "Хэсэгчилсэн цөмтэй мөхлөгт эс: венулын хананд өнхөрч (селектин), наалдаж (интегрин), хана нэвтэлж эдэд гарна.", ["⌀ 10–12 мкм"]],
  plt: ["Ялтас эс (тромбоцит)", "thrombocytus", "Мегакариоцитын цөмгүй хэлтэрхий: судасны гэмтэлд наалдаж, бөөгнөрч бүлэгнэлтийг эхлүүлнэ.", ["⌀ 2–3 мкм"]],
};
// артерийн хэлбэр: мкм-ээр; um — 1 нэгж = мкм
const ATY = {
  mus: { n: "Булчинлаг артери (жижиг-дунд)", um: 190, lum: 175, end: 2, sub: 3, iel: 1.5, med: 75, eel: 1.2, adv: 60, smT: 5, lam: 0, mk: "art", sec: false },
  ela: { n: "Эластик артери (гол судас)", um: 1000, lum: 12500, end: 8, sub: 110, iel: 4, med: 1200, eel: 0, adv: 380, smT: 20, lam: 60, mk: "ela", sec: true },
  arl: { n: "Артериол", um: 20, lum: 15, end: 1, sub: 0.4, iel: 0.5, med: 8, eel: 0, adv: 6.5, smT: 4, lam: 0, mk: "arl", sec: false },
};
const VZ = { art: { y: 0, um: 190, n: "1 · Артерийн хана" }, vein: { y: -3.6, um: 500, n: "2 · Вен ба хавхлага" }, cap: { y: -6.9, um: 6, n: "3 · Хялгасан судасны 3 хэлбэр" }, mc: { y: -9.9, um: 60, n: "4 · Микроциркуляцийн ор" } };
const VZK = Object.keys(VZ);
const VM = {
  end: { pat: 1, c1: "#f3c6cf", c2: "#5b3a8c", c3: "#ffffff", s: 0.05, k: [0.08, 0.16, 0, 0], k2: [0.32, 0.12, 1, 0], dir: [1, 0, 0], rim: "#ffe6ec", rimK: 0.35, rough: 0.35 },
  sub: { pat: 2, c1: "#f6dbe2", c2: "#7a4a70", c3: "#ffffff", s: 0.02, k: [0.45, 0.6, 0.06, 2.0], dir: [1, 0, 0], rim: "#fff2f5", rimK: 0.3 },
  el: flat("#6a4596", "#4e3276", 0.02, { kx: 0.3, rim: "#d6c2ff", rimK: 0.4, rough: 0.25 }),
  adv: { pat: 2, c1: "#f3d9d2", c2: "#9a6a86", c3: "#fff4f0", s: 0.03, k: [0.42, 0.35, 0.08, 2.2], dir: [1, 0, 0], rim: "#fff6f0", rimK: 0.3 },
  art: flat("#d23a4c", "#a12235", 0.02, { rim: "#ff9aa8", rimK: 0.4 }),
  vein: flat("#4f63b8", "#33448a", 0.02, { rim: "#b4c2ff", rimK: 0.4 }),
  nrv: flat("#f3d572", "#d4ad3a", 0.02, { rim: "#fff2b8", rimK: 0.45 }),
  fb: flat("#8c6cc8", "#6a4ea8", 0.02, { kx: 0.4, rim: "#e6dcff" }),
  rbc: flat("#cf2f3f", "#b02234", 0.05, { kx: 0.2, rim: "#ff9aa6", rimK: 0.5, rough: 0.3 }),
};
// дунд давхаргын материал (hPat 22)
const v22 = (o) => ({ pat: 22, c1: o.c1 || "#d9737f", c2: o.c2 || "#4a2a7a", c3: o.c3 || "#5a3a8a", s: o.wav || 0, k: [o.r0, o.r1, o.lam || 0, o.lw || 0.12], k2: [o.smT, o.smL, o.smW, o.nf ?? 0.45], dir: [1, 0, 0], rough: 0.45, rim: o.rim || "#ffd2d8", rimK: 0.25, b: 0.1 });

function vesselLab(X) {
  const P = X.p;
  let built = false, aty = ATY[P.at] ? P.at : "mus", animOn = false, curLv = null, vClose = clamp(fin(P.vlv, 0), 0, 100) / 100, closed = !!P.sph, tA = 0;
  const ZZ = VZK.map((k) => ({ k, c: [0, VZ[k].y, -0.5], r: 2.4, um: VZ[k].um, n: VZ[k].n }));
  const C = base(X, { title: "Цусны судас: хана, хавхлага, хялгас, микроциркуляци", um: VZ.art.um, eps: 2e-4, minD: 0.02, maxD: 60, info: VINFO, onPlay: (on) => setAnim(on), zones: ZZ });
  const { W, V, T, U, hi, v3, M4 } = C;
  W.focusDir = [0.4, 0.3, 1];
  W.clipBox = new T.Box3(v3(-40, -40, -40), v3(40, 40, 0));
  W.jumps = { nv: ["nerve", "Миелингүй мэдрэлийн ширхгийг дэлгэрэнгүй", "cax"], smc: ["muscle", "Гөлгөр булчинг харьцуулах", "smc"], art: ["muscle", "Гөлгөр булчинг дэлгэрэнгүй", "smc"], enu: ["cell", "Эсийн цөмийг дэлгэрэнгүй", "nuc"] };
  const qX = C.qv([0, 1, 0], [1, 0, 0]);

  /* ======== 1 · артерийн хана (телескоп: давхарга бүр өөр x-ээс эхэлнэ; z = 0 — уртааш огтлол) ======== */
  const AR = { xr: 2.2, x: { end: -2.05, sub: -1.8, iel: -1.55, med: -1.25, eel: 0.25, adv: 0.5 } };
  let ARd = null;
  function buildArt() {
    const t = ATY[aty], u = t.um, Y = VZ.art.y, R = rng(1301), S0 = { lv: "art", qv: "art" };
    VZ.art.um = u; ZZ[0].um = u;
    const r = { lum: t.lum / u }; r.end = r.lum + t.end / u; r.sub = r.end + t.sub / u; r.iel = r.sub + t.iel / u; r.med = r.iel + t.med / u; r.eel = r.med + t.eel / u; r.adv = r.eel + t.adv / u;
    const sec = t.sec, mid = (r.lum + r.adv) / 2, half = sec ? 2.15 / mid : Math.PI, th0 = sec ? -half : 0, th1 = sec ? half : TAU, wrap = !sec;
    const nt = sec ? (hi ? 90 : 56) : hi ? 120 : 72, nx = hi ? 30 : 18, xr = AR.xr;
    // элэгдлийн y-байрлал: бүтэн гуурс — тэнхлэг y = Y; сектор — ханын дунд хэсэг y = Y
    const M = C.mat([0, sec ? Y - mid : Y, 0], null, 1);
    const wav = (amp, f1, f2) => (th, x) => amp * (0.65 * Math.sin(th * f1) + 0.35 * Math.sin(x * f2 + th * 3));
    const L = (key, rI, rO, x0, p, lv, ntt) => C.add(key, secMD(rI, rO, th0, th1, x0, xr, ntt || nt, nx, wrap), p, { ms: [M], level: lv, grp: "art", S: S0 });
    const aw = Math.min((t.iel / u) * 0.9, 0.02), nW = sec ? 0 : Math.round(clamp((TAU * r.iel) / 0.06, 16, 90) * (aty === "arl" ? 0.3 : 1));
    L("end", () => r.lum, () => r.end, AR.x.end, Object.assign({}, VM.end, { s: 12 / u }), 5);
    L("sub", () => r.end - 1e-4, () => r.sub + aw, AR.x.sub, Object.assign({}, VM.sub, { s: Math.max(0.006, 2 / u), k: [0.45, sec ? 0.8 : 0.5, sec ? 0.12 : 0.05, 2.0] }), 3);
    if (t.iel > 0 && !sec) { const w = wav(aw, nW, 9); L("iel", (th, x) => r.sub - aw * 0.4 + w(th, x), (th, x) => r.iel + w(th, x), AR.x.iel, VM.el, 6, hi ? Math.max(nt, nW * 4) : Math.max(nt, nW * 3)); }
    const med = v22({ r0: r.iel, r1: r.med, lam: t.lam, lw: 0.16, smT: t.smT / u, smL: (sec ? 80 : 60) / u, smW: Math.max(5, t.smT) / u, nf: 0.4, wav: sec ? 0.18 * (t.smT / u) : 0, c3: "#5a3a8a" });
    L(t.mk, () => r.iel - aw * 0.5, () => r.med + (t.eel ? 0 : 1e-4), AR.x.med, med, 2);
    if (t.eel > 0) L("eel", () => r.med - 1e-4, (th, x) => r.eel + 0.004 * Math.sin(th * nW * 0.6), AR.x.eel, VM.el, 6);
    L("adv", () => r.eel - 1e-4, () => r.adv, AR.x.adv, Object.assign({}, VM.adv, { s: Math.max(0.01, 5 / u) }), 1);
    // судасны судас ба мэдрэл (гадна давхаргад уртааш, салаа нь дотогш)
    const rA = (f) => r.eel + (r.adv - r.eel) * f, P3 = (rr, th, x) => [x, rr * Math.cos(th), rr * Math.sin(th)], vv = md(), vn = md(), nv = md();
    const thv = sec ? [-0.02, -0.45 * half] : [0, Math.PI, -0.6, -2.5], fv = (i) => (i < 2 ? 0.5 : 0.86);
    const rv = Math.min(0.05, Math.max(0.018, (sec ? 60 : t === ATY.arl ? 3 : 6) / u));
    if (aty !== "arl") thv.forEach((th, i) => { const tube = (dr, dth, rr, d) => mdAdd(d, C.tube([AR.x.adv + 0.1, 0.8, 1.4, 1.9, xr - 0.003].map((x, k) => P3(rA(fv(i) + dr) + 0.008 * Math.sin(k * 2 + i), th + dth + 0.012 * Math.cos(k + i) * (k < 4 ? 1 : 0), x)), rr, null, 30, 8), M);
      const g = rv / Math.max(0.2, rA(fv(i))); if (i === 1) return; if (i < 2) { tube(-0.1, 0, rv, vv); tube(0.3, 0, rv * 1.35, vn); } else { tube(0, -g * 1.3, rv, vv); tube(0, g * 1.4, rv * 1.35, vn); } });
    thv.forEach((th, i) => {
      if (sec) mdAdd(vv, C.tube([P3(rA(0.5), th, 1.2), P3(r.med - (r.med - r.iel) * 0.12, th + 0.05, 1.35), P3(r.med - (r.med - r.iel) * 0.3, th + 0.08, 1.45)], rv * 0.7, null, 16, 8), M);
      mdAdd(nv, C.tube([AR.x.adv + 0.15, 0.9, 1.5, xr - 0.003].map((x, k) => P3(rA(i < 2 ? 0.12 : 0.8) + 0.004 * Math.sin(k * 3 + i), th + (i < 2 ? 0 : 0.18) + 0.01 * Math.sin(k + i) * (k < 3 ? 1 : 0), x)), rv * 0.45, null, 24, 6), M); });
    if (vv.p.length) { C.add("vv", vv, VM.art, { level: 7, grp: "art", S: S0 }); C.add("vv2", vn, VM.vein, { level: 7, grp: "art" }); C.alias("vv2", "vv"); }
    C.add("nv", nv, VM.nrv, { level: 7, grp: "art", S: S0 });
    // фибробласт: огтлолын нүүр (θ = 90° — z = 0 хавтгай) ба гадна гадаргуу
    const fb = []; const sz = Math.min(0.09, Math.max(0.03, 12 / u));
    // огтлолын нүүрэн дээрх судас, мэдрэлтэй давхцахгүй байрлал
    const VL2 = []; thv.slice(0, 2).forEach((th, i) => { if (aty !== "arl" && i === 0) VL2.push([th, fv(i) - 0.1, rv], [th, fv(i) + 0.3, rv * 1.35]); VL2.push([th, 0.12, rv * 0.45]); });
    const free = (rr, th) => VL2.every(([t2, f2, r2]) => { const q = rA(f2); return Math.hypot(rr * Math.cos(th) - q * Math.cos(t2), rr * Math.sin(th) - q * Math.sin(t2)) > r2 + sz * 0.3; });
    let fbp = null;
    for (let k = 0; k < (hi ? 40 : 24); k++) { const x = lerp(AR.x.adv + 0.1, xr - 0.08, R()), th = sec ? lerp(th0 * 0.9, -0.02, R()) : k % 3 === 0 ? (aty === "arl" ? 0 : Math.PI) : k % 3 === 1 ? Math.PI : lerp(Math.PI * 1.55, Math.PI * 1.95, R()); // дээд нүүр — судас, мэдрэлд
      let f = 0.1 + R() * 0.8; for (let tr = 0; tr < 14 && !free(rA(f), th); tr++) f = 0.06 + R() * 0.9; if (!free(rA(f), th)) continue;
      const rr = rA(f), p = P3(rr, th, x); if (!fbp && th === Math.PI && x > 0.7 && x < 1.3) fbp = p;
      const nrm = [0, Math.cos(th), Math.sin(th)]; fb.push(M4().multiplyMatrices(M, C.mat(p, C.qv([0, 1, 0], nrm).multiply(C.q("y", R() * TAU)), [sz * 1.6, sz * 0.35, sz * 0.7]))); }
    C.add("fb", C.blob(1, 1, 31, 0.1), VM.fb, { ms: fb, level: 8, grp: "art", S: S0 });
    ARd = { r, t, sec, M, mid, fbp };
  }

  /* ======== 2 · вен ба хавхлага ======== */
  const VN = { lum: 0.85, end: 0.012, med: 0.06, adv: 0.12, xv: -0.35, Lc: 0.95, xr: 2.2, x0: -2.2 };
  const sinus = (x) => 0.2 * Math.exp(-(((x - (VN.xv + 0.75)) / 0.42) ** 2)); // хавхлагын синусын тэлэлт
  const rLum = (x) => VN.lum + sinus(x);
  let VLV = null;
  function cuspF(side, s) {
    // side = +1 (дээд, θ = 0 → +y) эсвэл −1 (доод); z = 0 огтлол хавтас бүрийг голоор нь огтолж уртааш зүсэлтийн
    // сонгодог дүрс (ханаас урсгалын дагуу сунасан 2 хавтас) гарна; s — хаалт (0 нээлттэй … 1 хаалттай)
    const thc = side > 0 ? 0 : Math.PI, Lc = VN.Lc, xv = VN.xv;
    return (u, v) => {
      const ph = (u - 0.5) * Math.PI * 0.98, th = thc + ph, c = Math.cos(th), sn = Math.sin(th);
      const xa = xv + Lc * (1 - Math.cos(ph)) * 0.95, ra = rLum(xa) - 0.004, xf = xv + Lc + 0.05 - 0.12 * s, rf = rLum(xf), ro = rf - 0.045;
      const A = [xa, ra * c, ra * sn], fO = [xf, ro * c, ro * sn], fC = [xf, side * (0.021 + 0.02 * Math.cos(ph)), rf * 0.96 * sn];
      const F = [lerp(fO[0], fC[0], s), lerp(fO[1], fC[1], s), lerp(fO[2], fC[2], s)], w = Math.pow(v, 0.85), bel = Math.sin(Math.PI * v) * (0.04 + 0.12 * s) * Math.cos(ph);
      return [lerp(A[0], F[0], w) - bel * 0.7, lerp(A[1], F[1], w) - side * bel * 0.3 * (1 - s), lerp(A[2], F[2], w)];
    };
  }
  function cuspGeo(s) { const d = md(), nu = hi ? 26 : 16, nv = hi ? 12 : 8; for (const sd of [1, -1]) mdAdd(d, sheetMD(cuspF(sd, s), nu, nv, 0.035)); return d; }
  function buildVein() {
    const Y = VZ.vein.y, S0 = { lv: "vein", qv: "vein" }, nt = hi ? 96 : 56, nx = hi ? 44 : 28, M = C.mat([0, Y, 0], null, 1), R = rng(2207);
    const L = (key, rI, rO, x0, x1, p, lv) => C.add(key, secMD(rI, rO, 0, TAU, x0, x1, nt, nx, true), p, { ms: [M], level: lv, grp: "vein", S: S0 });
    const rE = (th, x) => rLum(x) + VN.end, rM = (th, x) => rE(th, x) + VN.med, rA = (th, x) => rM(th, x) + VN.adv;
    L("vend", (th, x) => rLum(x), rE, VN.x0, VN.xr, Object.assign({}, VM.end, { s: 0.03 }), 5);
    L("vmed", (th, x) => rE(th, x) - 1e-4, rM, VN.x0 + 0.35, VN.xr, v22({ r0: VN.lum + VN.end, r1: VN.lum + VN.end + VN.med, smT: 0.015, smL: 0.12, smW: 0.012, nf: 0.35, c1: "#d98a92" }), 2);
    L("vadv", (th, x) => rM(th, x) - 1e-4, rA, VN.x0 + 0.7, VN.xr, Object.assign({}, VM.adv, { s: 0.012, k: [0.6, 0.35, 0.06, 2.2] }), 1);
    // уртааш гөлгөр булчингийн багц (гадна давхаргад)
    const bm = []; for (let k = 0; k < (hi ? 22 : 12); k++) { const th = (k / (hi ? 22 : 12)) * TAU + R() * 0.2, x = lerp(VN.x0 + 1.0, VN.xr - 0.3, R()), rr = VN.lum + VN.end + VN.med + VN.adv * 0.55 + sinus(x); bm.push(M4().multiplyMatrices(M, C.mat([x, rr * Math.cos(th), rr * Math.sin(th)], C.qv([0, 1, 0], [1, 0, 0]), [0.02, 0.16 + R() * 0.1, 0.02]))); }
    C.add("vlsm", X2.lathe(U, [[0, -1], [0.7, -0.8], [1, 0], [0.7, 0.8], [0, 1]], 8), Object.assign({}, VM.art, { c1: "#d9737f", c2: "#b85a68" }), { ms: bm, level: 3, grp: "vein" }); C.alias("vlsm", "vadv");
    VLV = C.add("vlv", cuspGeo(vClose), flat("#f3d3da", "#e2b4c0", 0.03, { kx: 0.4, rim: "#fff0f4", rimK: 0.45, rough: 0.3 }), { ms: [M], level: 6, grp: "vein", S: S0 });
    VLV.last = vClose;
  }
  function setValve(s) { vClose = clamp(s, 0, 1); if (!VLV || Math.abs(VLV.last - vClose) < 0.004) return; VLV.last = vClose; const g = U.toGeo(T, cuspGeo(vClose)); VLV.mesh.geometry.dispose(); VLV.mesh.geometry = g; if (VLV.src && VLV.src[0]) VLV.src[0].g = g; pendCut = true; }

  /* ======== 3 · хялгасан судасны 3 хэлбэр (z-ийн дагуу; урд нүүр z = 0 — хөндлөн огтлол) ======== */
  const CP = [{ x: -1.5, r: 0.55, k: "cap" }, { x: 0, r: 0.55, k: "cfe" }, { x: 1.5, r: 0.72, k: "csi" }], CZ = [-2.2, 0.35];
  function buildCap() {
    const Y = VZ.cap.y, R = rng(3301), S0 = { lv: "cap", qv: "cap" }, nt = hi ? 72 : 44, nx = hi ? 16 : 10, ew = 0.06, blw = 0.016;
    const toZ = C.q("y", -Math.PI / 2); // x-тэнхлэгийн гуурсыг z-ийн дагуу эргүүлнэ (x → −z… урд нь z1)
    const MZ = (cx) => C.mat([cx, Y, 0], toZ, 1);
    const endo = md(), endF = md(), endS = md(), blC = md(), perB = md(), nuc = [], fen = [], tjs = [], ves = [], rb = [];
    // эндотелийн эсийн ирмэгүүд: θ байрлал (хоёр эс — тасралтгүй, цонхорхой)
    for (const c of CP) {
      const M = MZ(c.x), r0 = c.r, sec = (rI, rO, a, b, z0, z1, n, wrap) => secMD(rI, rO, a, b, z0, z1, n, nx, wrap);
      if (c.k !== "csi") {
        // нэг гуурс (эсийн ирмэгийг шэйдер биш — холбоосын цухуйлтаар үзүүлнэ); нимгэн хэсэг (цонхны бүс) — цонхорхойд
        const thin = (th) => { if (c.k !== "cfe") return 1; const d = (((th - 1.9) % TAU) + TAU) % TAU - Math.PI; return 1 - 0.45 * Math.exp(-(d * d) / 0.9); };
        mdAdd(c.k === "cap" ? endo : endF, sec(() => r0, (th) => r0 + ew * thin(th), 0, TAU, CZ[0], CZ[1], nt, true).sec, M);
        mdAdd(blC, sec(() => r0 + ew + 0.004, () => r0 + ew + 0.004 + blw, 0, TAU, CZ[0], CZ[1], nt, true).sec, M);
        // эсийн хоорондын холбоос (2 эс: θ = 0.6, 3.9) — хоёр давхацсан ирмэг
        for (const th of [0.6, 3.9]) tjs.push(M4().multiplyMatrices(M, C.mat([lerp(CZ[0], CZ[1], 0.5), (r0 + ew * 0.5) * Math.cos(th), (r0 + ew * 0.5) * Math.sin(th)], C.qv([0, 1, 0], [1, 0, 0]).premultiply(new T.Quaternion()), [0.018, (CZ[1] - CZ[0]) / 2 - 0.02, 0.028])));
        // эндотелийн цөм (хөндий рүү товойсон)
        for (const [th, xx] of [[2.3, -0.4], [5.4, -1.5]]) nuc.push(M4().multiplyMatrices(M, C.mat([xx, (r0 + ew * 0.4) * Math.cos(th), (r0 + ew * 0.4) * Math.sin(th)], C.qv([0, 1, 0], [0, Math.cos(th), Math.sin(th)]), [0.5, 0.07, 0.17])));
        if (c.k === "cfe") for (let k = 0; k < (hi ? 160 : 90); k++) { const th = 1.9 + Math.PI + (R() - 0.5) * 1.8, x = lerp(CZ[0] + 0.1, CZ[1] - 0.05, R()), rr = r0 + ew * 0.55 * 0.5; fen.push(M4().multiplyMatrices(M, C.mat([x, rr * Math.cos(th), rr * Math.sin(th)], C.qv([0, 1, 0], [0, Math.cos(th), Math.sin(th)]), [0.026, ew * 0.42, 0.026]))); }
        if (c.k === "cap") for (let k = 0; k < (hi ? 120 : 60); k++) { const th = R() * TAU, x = R() < 0.7 ? (R() - 0.5) * 0.06 : lerp(CZ[0] + 0.05, CZ[1] - 0.05, R()), rr = r0 + (R() < 0.5 ? 0.01 : ew - 0.01); ves.push(M4().multiplyMatrices(M, C.mat([x, rr * Math.cos(th), rr * Math.sin(th)], null, 0.016))); }
        // перицит: бие (θ ≈ 4.6) + ороосон сэрээ
        const thp = c.k === "cap" ? 4.4 : 1.2, rp = r0 + ew + 0.03;
        const PRC = [[thp - 1.6, -1.15, -0.95], [thp + 0.9, -0.95, -0.78], [thp - 1.4, -0.55, -0.38], [thp + 1.2, -0.35, 0.25]];
        mdAdd(perB, sec(() => rp, () => rp + 0.045, thp - 0.35, thp + 0.35, -1.55, -0.3, 16, false).sec, M);
        for (const [a, z0, z1] of PRC) mdAdd(perB, sec(() => rp + 0.004, () => rp + 0.03, Math.min(thp, a), Math.max(thp, a), z0, z1, 14, false).sec, M);
        // суурь мембраны гадна давхарга: перицит эндотелийн (дотор) ба энэ давхаргын дунд багтана (Ross & Pawlina).
        // Бие дээр цөмийн товгорыг (төв rp + 0.06, хагас тэнхлэг 0.32 × 0.07 × 0.11, ±8 %) даган товойно.
        const nA = 0.32 * 1.08 * 1.25, nC = (0.11 * 1.08 * 1.25) / (rp + 0.06), nb = (th, x) => { const q = 1 - ((x + 0.95) / nA) ** 2 - ((th - thp) / nC) ** 2; return q > 0 ? 0.094 * Math.sqrt(q) : 0; };
        mdAdd(blC, sec((th, x) => rp + 0.049 + nb(th, x), (th, x) => rp + 0.049 + blw + nb(th, x), thp - 0.37, thp + 0.37, -1.57, -0.28, 24, false).sec, M);
        for (const [a, z0, z1] of PRC) mdAdd(blC, sec(() => rp + 0.034, () => rp + 0.034 + blw, Math.min(thp, a) - 0.02, Math.max(thp, a) + 0.02, z0 - 0.02, z1 + 0.02, 14, false).sec, M);
                perNuc.push(M4().multiplyMatrices(M, C.mat([-0.95, (rp + 0.06) * Math.cos(thp), (rp + 0.06) * Math.sin(thp)], C.qv([0, 1, 0], [0, Math.cos(thp), Math.sin(thp)]), [0.32, 0.07, 0.11])));
      } else {
        // синусоид: 4 тусдаа эс (завсартай), хавтас бүр цонхтой; суурь мембран тасархай
        const cells = [[0.15, 1.55], [1.75, 3.0], [3.2, 4.65], [4.85, 6.0]];
        for (const [a, b] of cells) mdAdd(endS, sec((th, x) => r0 + 0.04 * Math.sin(th * 3 + x * 2), (th, x) => r0 + 0.04 * Math.sin(th * 3 + x * 2) + ew * 0.8, a, b, CZ[0], CZ[1], 18, false).sec, M);
        for (const [a, b, z0, z1] of [[0.4, 1.3, -1.9, -0.9], [3.3, 4.2, -1.2, -0.2], [5.0, 5.8, -2.0, -1.4]]) mdAdd(blC, sec(() => r0 + ew + 0.05, () => r0 + ew + 0.05 + blw, a, b, z0, z1, 10, false).sec, M);
        for (const [a, b] of cells) for (let k = 0; k < (hi ? 40 : 22); k++) { const th = lerp(a + 0.1, b - 0.1, R()), x = lerp(CZ[0] + 0.1, CZ[1] - 0.1, R()), rr = r0 + 0.04 * Math.sin(th * 3 + x * 2) + ew * 0.4; fen.push(M4().multiplyMatrices(M, C.mat([x, rr * Math.cos(th), rr * Math.sin(th)], C.qv([0, 1, 0], [0, Math.cos(th), Math.sin(th)]), [0.045, ew * 0.5, 0.045]))); }
        for (const [th, xx] of [[2.4, -0.6], [5.4, -1.4]]) nuc.push(M4().multiplyMatrices(M, C.mat([xx, (r0 + ew * 0.5) * Math.cos(th), (r0 + ew * 0.5) * Math.sin(th)], C.qv([0, 1, 0], [0, Math.cos(th), Math.sin(th)]), [0.5, 0.07, 0.17])));
      }
      // хөндий дэх эритроцит (хялгасанд нугалсан)
      rb.push(M4().multiplyMatrices(M, C.mat([-1.15, -0.08, 0.06], C.qv([0, 1, 0], [1, 0.55, 0.35]), [c.r * 1.55, c.r * 1.7, c.r * 1.55])));
    }
    C.add("cap", endo, flat("#f2b9c4", "#e6a0ae", 0.02, { kx: 0.3, rim: "#ffe4ea", rimK: 0.4 }), { level: 4, grp: "cap", S: S0 });
    C.add("cfe", endF, flat("#f0b2c4", "#e09bb2", 0.02, { kx: 0.3, rim: "#ffe0ea", rimK: 0.4 }), { level: 4, grp: "cap", S: S0 });
    C.add("csi", endS, flat("#eeb6d0", "#dc9cbc", 0.02, { kx: 0.3, rim: "#ffe6f2", rimK: 0.4 }), { level: 4, grp: "cap", S: S0 });
    C.add("bl", blC, flat("#c9b6e8", "#b39ddc", 0.02, { kx: 0.2, rim: "#f0e8ff", rimK: 0.4 }), { level: 3, grp: "cap", S: S0 });
    C.add("per", perB, flat("#b98fd6", "#9a70c0", 0.03, { kx: 0.35, rim: "#f2e2ff", rimK: 0.35 }), { level: 5, grp: "cap", S: S0 });
    C.add("pnu", C.blob(1, 1, 17, 0.08), flat("#4a2c86", "#2e1a5a", 0.02, { rim: "#b9a2ff" }), { ms: perNuc, level: 6, grp: "cap" }); C.alias("pnu", "per");
    C.add("enu", C.blob(1, 1, 19, 0.06), flat("#5a3a96", "#3e2878", 0.02, { rim: "#c8b4ff" }), { ms: nuc.filter(Boolean), level: 6, grp: "cap", S: S0 });
    C.add("fen", ringMD([[0.55, -1], [1, -1], [1, 1], [0.55, 1]], 14), flat("#5b2a4a", "#3e1a34", 0.02, { rim: "#ff9ccc", rimK: 0.3 }), { ms: fen, level: 6, grp: "cap", S: S0 });
    C.add("tj", C.blob(1, 0, 23, 0.02), flat("#7a3a5e", "#5e2848", 0.02, { rim: "#ffc0dc" }), { ms: tjs, level: 6, grp: "cap", S: S0 });
    C.add("pv", C.blob(1, 0, 29, 0.0), flat("#f8e6ee", "#e6c8d6", 0.02, { rim: "#ffffff", rimK: 0.5 }), { ms: ves, level: 6, grp: "cap", S: S0 });
    C.add("rbc2", lathe(U, rbcProf(hi ? 14 : 8), hi ? 28 : 16), VM.rbc, { ms: rb, level: 5, grp: "cap", S: S0 }); // build()-д «rbc»-ийн alias болно
  }
  const perNuc = [];

  /* ======== 4 · микроциркуляцийн ор (x-y хавтгай, z = 0 — уртааш огтлол) ======== */
  const MC = {
    tar: [[-2.35, 0.95], [-1.7, 0.96], [-1.0, 0.97], [-0.4, 0.92]],
    met: [[-0.4, 0.92], [0.2, 0.56], [0.8, 0.16], [1.3, -0.2], [1.72, -0.55], [1.85, -0.78]],
    pcv: [[-2.35, -0.98], [-1.0, -0.96], [0.4, -0.93], [1.6, -0.9], [2.35, -0.88]],
    trib: [[2.02, 0.98], [2.05, 0.25], [2.0, -0.55], [2.0, -0.82]],
    ava: [[-1.7, 0.72], [-1.74, 0.0], [-1.7, -0.7]],
    caps: [{ from: "tar", x: -1.15, pts: [[-1.15, 0.7], [-1.27, 0.25], [-1.05, -0.2], [-1.2, -0.7]] }, { from: "tar", x: -0.75, pts: [[-0.75, 0.72], [-0.6, 0.3], [-0.76, -0.15], [-0.55, -0.72]] },
      { from: "met", x: 0.02, pts: [[0.02, 0.5], [-0.15, 0.1], [0.05, -0.3], [-0.1, -0.72]] }, { from: "met", x: 0.62, pts: [[0.62, 0.1], [0.5, -0.18], [0.66, -0.45], [0.5, -0.72]] },
      { from: "met", x: 1.17, pts: [[1.17, -0.18], [1.05, -0.45], [1.15, -0.72]] },
      { from: "met", x: 0.35, up: true, pts: [[0.35, 0.53], [0.9, 0.8], [1.5, 0.66], [1.95, 0.62]] }, { from: "met", x: 0.95, up: true, pts: [[0.95, 0.1], [1.35, 0.3], [1.62, 0.06], [1.96, 0.0]] }],
  };
  const RT = []; let RBC = [], WBCs = [], PLT = [], lastIn = [];
  function buildMC() {
    const Y = VZ.mc.y, R = rng(4409), S0 = { lv: "mc", qv: "mc" }, rad = hi ? 14 : 10;
    const P3 = (pts, z = 0) => pts.map(([x, y]) => [x, Y + y, z]);
    const tube = (pts, ro, ri, seg) => C.tube(P3(pts), ro, ri, seg || Math.max(16, pts.length * 10), rad);
    C.add("tar", tube(MC.tar, 0.3, 0.22, 40), flat("#e27b86", "#c85e6c", 0.02, { kx: 0.3, rim: "#ffc4cc", rimK: 0.35 }), { level: 3, grp: "mc", S: S0 });
    C.add("met", tube(MC.met, 0.17, 0.125, 50), flat("#e99aa4", "#d47c88", 0.02, { kx: 0.3, rim: "#ffd6dc", rimK: 0.35 }), { level: 3, grp: "mc", S: S0 });
    const pv = md(); mdAdd(pv, tube(MC.pcv, 0.34, 0.31, 50)); mdAdd(pv, tube(MC.trib, 0.22, 0.2, 30));
    C.add("pcv", pv, flat("#9fb0e6", "#8496d4", 0.02, { kx: 0.3, rim: "#dfe6ff", rimK: 0.4 }), { level: 3, grp: "mc", S: S0 });
    C.add("ava", tube(MC.ava, 0.26, 0.12, 30), flat("#d8606e", "#b84454", 0.02, { kx: 0.4, rim: "#ffb8c2", rimK: 0.35 }), { level: 3, grp: "mc", S: S0 });
    const cp = md(); for (const c of MC.caps) mdAdd(cp, tube(dens(c.pts, 0.25), 0.07, 0.055, 30));
    C.add("cpl", cp, flat("#f2b4bf", "#e49aa8", 0.02, { kx: 0.3, rim: "#ffe0e6", rimK: 0.4 }), { level: 4, grp: "mc", S: S0 });
    // гөлгөр булчингийн цагираг (артериол бүтэн, метартериолын эхэнд тасархай, АВА зузаан), прекапилляр сфинктер
    const tor = ringMD([[1, -0.09], [1.09, -0.06], [1.12, 0], [1.09, 0.06], [1, 0.09], [0.97, 0]], 12), smc = [], pcs = [];
    const ringsOn = (pts, rr, step, sk, th) => { const rt = route(pts, pts.map(() => 1)); for (let tau = step / 2; tau < rt.T; tau += step) { if (sk && sk(tau / rt.T)) continue; const a = rt.at(tau); smc.push(C.mat([a.x, Y + a.y, 0], C.qv([0, 1, 0], [a.dx, a.dy, 0]), [rr, th || 0.18, rr])); } };
    ringsOn(MC.tar, 0.258, 0.075); ringsOn(MC.met, 0.146, 0.11, (f) => f > 0.45 || (f > 0.2 && Math.floor(f * 40) % 2)); ringsOn(MC.ava, 0.222, 0.06, null, 0.3);
    MC.caps.forEach((c) => { const a = c.pts[0], b = c.pts[1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); pcs.push({ p: [a[0] + (b[0] - a[0]) * (0.12 / d), a[1] + (b[1] - a[1]) * (0.12 / d)], d: [(b[0] - a[0]) / d, (b[1] - a[1]) / d] }); });
    C.add("smc", tor, flat("#c0404f", "#a32a3a", 0.02, { kx: 0.3, rim: "#ff9cac", rimK: 0.35 }), { ms: smc, level: 5, grp: "mc", S: S0 });
    const torP = ringMD(Array.from({ length: 10 }, (_, k) => [1 + 0.32 * Math.cos((k / 10) * TAU), 0.32 * Math.sin((k / 10) * TAU)]), 14);
    MCv.pcs = pcs; C.add("pcs", torP, flat("#9e2234", "#7e1426", 0.02, { kx: 0.3, rim: "#ff8c9c", rimK: 0.4 }), { ms: pcs.map(() => M4()), dyn: true, level: 6, grp: "mc", S: Object.assign({ focus: { c: [-0.95, Y + 0.6, 0], h: [0.35, 0.22, 0.05] }, dir: [0.12, 0.4, 1] }, S0) }); layPCS(closed ? 1 : 0);
    // перицит (хялгас, венул дээр)
    const pr = []; MC.caps.forEach((c, i) => { const rt = route(dens(c.pts, 0.2), dens(c.pts, 0.2).map(() => 1)), a = rt.at(rt.T * (0.45 + 0.1 * (i % 3))); pr.push(C.mat([a.x, Y + a.y + 0.05 * -a.dx, -0.06], C.qv([0, 1, 0], [a.dx, a.dy, 0]), [0.04, 0.12, 0.03])); });
    C.add("per2", C.blob(1, 1, 37, 0.1), flat("#b98fd6", "#9a70c0", 0.03, { kx: 0.35, rim: "#f2e2ff", rimK: 0.35 }), { ms: pr, level: 6, grp: "mc" }); C.alias("per2", "per");
    // урсгалын замууд: τ — хугацаа (хурд: артериол 0.9, метартериол 0.55, АВА 1.0, хялгас 0.17, венул 0.36 нэгж/с)
    RT.length = 0;
    const vT = 0.9, vM = 0.55, vC = 0.17, vV = 0.36, vA = 1.0;
    const mk = (segs, kind, ci) => { const pts = [], sp = [], mark = []; for (const [pp, v, tag] of segs) { const d2 = dens(pp, 0.06); d2.forEach((p, k) => { if (pts.length && k === 0) return; pts.push(p); sp.push(v); mark.push(tag); }); } const r = route(pts, sp); let c0 = -1, c1 = -1; mark.forEach((m, k) => { if (m === 1) { if (c0 < 0) c0 = r.cum[Math.max(0, k - 1)]; c1 = r.cum[k]; } }); r.kind = kind; r.ci = ci; r.c0 = c0; r.c1 = c1; RT.push(r); return r; };
    const venTo = (x) => subX(MC.pcv, x, 2.35);
    RT.met = mk([[MC.tar, vT, 0], [MC.met, vM, 0], [venTo(1.85), vV, 0]], "met");
    RT.ava = mk([[subX(MC.tar, -2.35, -1.7), vT, 0], [MC.ava, vA, 0], [venTo(-1.7), vV, 0]], "ava");
    MC.caps.forEach((c, i) => {
      const head = c.from === "tar" ? [[subX(MC.tar, -2.35, c.x), vT, 0]] : [[MC.tar, vT, 0], [subX(MC.met, -0.4, c.x), vM, 0]];
      const e = c.pts[c.pts.length - 1], tail = c.up ? [[MC.trib.filter((p) => p[1] < e[1]).length ? [[2.0, e[1]]].concat(MC.trib.filter((p) => p[1] < e[1] - 0.02)) : MC.trib, vV * 0.8, 0], [venTo(2.0), vV, 0]] : [[venTo(e[0]), vV, 0]];
      mk(head.concat([[c.pts, vC, 1]], tail), "cap", i);
    });
    lastIn = MC.caps.map(() => -9);
    // эритроцит
    const N = hi ? 170 : 90; RBC = []; const capR = RT.filter((r) => r.kind === "cap");
    for (let i = 0; i < N; i++) { const r = pickRoute(R); let tau = R() * r.T; if (r.kind === "cap" && tau > r.c0 && tau < r.c1) { const slot = Math.floor((tau - r.c0) / 0.45); tau = r.c0 + slot * 0.45 + 0.2; } RBC.push({ r, tau, o1: (R() - 0.5) * 1.3, o2: -R() * 0.85 + 0.1, sd: R() * TAU, ax: [R() - 0.5, R() - 0.5, R() - 0.5] }); }
    // давхцлыг цэгцлэх: хялгас бүрт нэг эгнээ
    for (const r of capR) { const inC = RBC.filter((b) => b.r === r && b.tau > r.c0 && b.tau < r.c1).sort((a, b) => a.tau - b.tau); let last = -9; for (const b of inC) { if (b.tau - last < 0.42) b.r = RT.met; else last = b.tau; } }
    C.add("rbc", lathe(U, rbcProf(hi ? 8 : 5), hi ? 16 : 10), VM.rbc, { ms: RBC.map(() => M4()), dyn: true, noClip: true, noCap: true, fix: [[0, Y, 0], 3.2], level: 7, grp: "mc", S: S0 });
    WBCs = [{ path: route(subX(MC.pcv, -2.35, 2.35), subX(MC.pcv, -2.35, 2.35).map(() => 0.05)), tau: 4, roll: 1 }, { path: route(subX(MC.pcv, -2.35, 2.35), subX(MC.pcv, -2.35, 2.35).map(() => 0.05)), tau: 30, roll: 1 }, { path: route(MC.tar.concat(MC.met.slice(1)), MC.tar.concat(MC.met.slice(1)).map(() => 0.5)), tau: 1.0, roll: 0 }];
    C.add("wbc", C.blob(1, hi ? 2 : 1, 41, 0.12), flat("#ece4f4", "#c9b8e0", 0.02, { kx: 0.6, rim: "#ffffff", rimK: 0.4 }), { ms: WBCs.map(() => M4()), dyn: true, noClip: true, noCap: true, fix: [[0, Y, 0], 3.2], level: 7, grp: "mc", S: S0 });
    PLT = []; for (let i = 0; i < (hi ? 18 : 10); i++) { const r = i % 2 ? RT.met : RT.ava; PLT.push({ r, tau: R() * r.T, o1: (R() < 0.5 ? -1 : 1) * 0.7, sd: R() * TAU }); }
    C.add("plt", C.blob(1, 1, 43, 0.15), flat("#c79ad6", "#a878c0", 0.02, { kx: 0.5, rim: "#f4e0ff" }), { ms: PLT.map(() => M4()), dyn: true, noClip: true, noCap: true, fix: [[0, Y, 0], 3.2], level: 7, grp: "mc", S: S0 });
    layFlow(0);
  }
  const MCv = { pcs: [] };
  function pickRoute(R) { const w = RT.map((r) => (r.kind === "cap" ? (closed ? 0 : 1) : r.kind === "met" ? (closed ? 3 : 1.4) : closed ? 1.2 : 0.4)), s = w.reduce((a, b) => a + b, 0); let x = R() * s; for (let i = 0; i < RT.length; i++) { x -= w[i]; if (x <= 0) return RT[i]; } return RT.met; }
  function layPCS(f) { const S = W.S.get("pcs"); if (!S) return; const m = S.mesh, Y = VZ.mc.y; MCv.pcs.forEach((p, i) => m.setMatrixAt(i, C.mat([p.p[0], Y + p.p[1], 0], C.qv([0, 1, 0], [p.d[0], p.d[1], 0]), [0.085 - 0.026 * f, 0.1 + 0.05 * f, 0.085 - 0.026 * f]))); m.instanceMatrix.needsUpdate = true; C.syncSrc(S); MCv.f = f; }
  const _q = new T.Quaternion(), _q2 = new T.Quaternion(), _v = new T.Vector3(), _s = new T.Vector3(), _m = new T.Matrix4(), _p = new T.Vector3(), UPY = new T.Vector3(0, 1, 0);
  const fR = rng(99);
  function layFlow(dt) {
    const S = W.S.get("rbc"); if (!S) return; const m = S.mesh, Y = VZ.mc.y, now = W.t;
    RBC.forEach((b, i) => {
      const r = b.r; let t1 = b.tau + dt;
      if (r.kind === "cap") {
        if (b.tau >= r.c0 && b.tau < r.c1 && MCv.f > 0.5) t1 = b.tau; // сфинктер хаалттай — хялгас дахь урсгал зогсоно
        else if (b.tau < r.c0 && t1 >= r.c0) { if (MCv.f > 0.5 || now - lastIn[r.ci] < 0.45) b.r = RT.met; else lastIn[r.ci] = now; }
      }
      if (t1 >= b.r.T) { t1 -= b.r.T; b.r = pickRoute(fR); if (b.r.kind === "cap") t1 = Math.min(t1, b.r.c0 - 0.01); }
      b.tau = t1;
      const a = b.r.at(b.tau), inCap = b.r.kind === "cap" && b.tau >= b.r.c0 && b.tau <= b.r.c1, big = !inCap ? (a.v > 0.7 ? 0.17 : a.v > 0.45 ? 0.08 : 0.24) : 0;
      _p.set(a.x - a.dy * b.o1 * big, Y + a.y + a.dx * b.o1 * big, b.o2 * big);
      _v.set(a.dx, a.dy, 0); if (!inCap) { _v.x += b.ax[0] * 1.6; _v.y += b.ax[1] * 1.6; _v.z += b.ax[2] * 1.6 + 0.3; } _v.normalize();
      _q.setFromUnitVectors(UPY, _v); _q2.setFromAxisAngle(UPY, b.sd); _q.multiply(_q2);
      const d = 0.125; _s.set(d, inCap ? d * 1.25 : d, d); if (inCap) { _s.x *= 0.88; _s.z *= 0.88; }
      m.setMatrixAt(i, _m.compose(_p, _q, _s));
    });
    m.instanceMatrix.needsUpdate = true;
    const Sw = W.S.get("wbc"); if (Sw) { WBCs.forEach((w, i) => { w.tau = (w.tau + dt) % w.path.T; const a = w.path.at(w.tau), off = w.roll ? 0.31 - 0.1 : 0; _p.set(a.x - a.dy * off, Y + a.y + a.dx * off, w.roll ? -0.05 : 0); _q.setFromAxisAngle(new T.Vector3(0, 0, 1), -w.tau * 0.6); Sw.mesh.setMatrixAt(i, _m.compose(_p, _q, _s.set(0.095, 0.095, 0.095))); }); Sw.mesh.instanceMatrix.needsUpdate = true; }
    const Sp = W.S.get("plt"); if (Sp) { PLT.forEach((p, i) => { p.tau = (p.tau + dt) % p.r.T; const a = p.r.at(p.tau), big = a.v > 0.7 ? 0.17 : a.v > 0.45 ? 0.09 : 0.24; _p.set(a.x - a.dy * p.o1 * big, Y + a.y + a.dx * p.o1 * big, -0.03); _q.setFromAxisAngle(UPY, p.sd + p.tau); Sp.mesh.setMatrixAt(i, _m.compose(_p, _q, _s.set(0.022, 0.009, 0.018))); }); Sp.mesh.instanceMatrix.needsUpdate = true; }
  }

  /* ---- шошго ---- */
  const DL = {};
  function addLabels() {
    for (const k in DL) delete DL[k];
    const mk = (txt, pos, k, lv, q = {}) => { const l = W.lab(txt, pos, Object.assign({ k, px: 12, prio: 4, off: [0, 0, 0], far: 30 }, q)); l.vf = q.ov ? () => curLv === null || curLv === lv : () => curLv === lv; return l; };
    const ttl = { px: 13, prio: 9, near: 0, far: 400, bg: "#0b2340", ov: true }, FR = [0, 0.15, 1], top = { art: 1.75, vein: 1.45, cap: 1.25, mc: 1.4 };
    for (const k of VZK) mk(VZ[k].n, [-1.95, VZ[k].y + top[k], -0.5], null, k, Object.assign({ off: [0, 0.15, 0] }, ttl));
    // 1 · артери (огтлолын нүүр z = 0, θ = 0 → +y тал)
    const a = ARd, Y = VZ.art.y, yr = (rr) => (a.sec ? Y - a.mid + rr : Y + rr);
    mk("Эндотели", [AR.x.end + 0.12, yr(a.r.lum + 0.002), -0.02], "end", "art", { off: [-0.2, -0.45, 0.15] });
    if (W.S.get("iel")) mk("Дотор эластик мембран", [AR.x.iel + 0.2, yr(a.r.iel - 0.004), 0], "iel", "art", { off: [-0.15, 0.55, 0.1], nrm: FR });
    mk("Эндотелийн доорх давхарга", [AR.x.sub + 0.15, yr((a.r.end + a.r.sub) / 2), 0], "sub", "art", { off: [-0.35, 0.4, 0.1], nrm: FR });
    mk(a.t.lam ? "Дунд давхарга: эластик ялтас" : "Дунд давхарга: гөлгөр булчин", [-0.4, yr((a.r.iel + a.r.med) / 2), 0], a.t.mk, "art", { off: [0.1, 0.5, 0.1], nrm: FR });
    if (W.S.get("eel")) mk("Гадна эластик мембран", [AR.x.eel + 0.12, yr(a.r.med + 0.002), 0], "eel", "art", { off: [0.15, 0.55, 0.1], nrm: FR });
    mk("Гадна давхарга", [1.2, yr((a.r.eel + a.r.adv) / 2), 0], "adv", "art", { off: [0.3, 0.45, 0.1], nrm: FR });
    if (W.S.get("vv")) mk("Судасны судас", [1.75, yr(a.r.eel + (a.r.adv - a.r.eel) * 0.4), 0], "vv", "art", { off: [0.35, 0.35, 0.1], nrm: FR });
    mk("Судасны мэдрэл", [1.4, yr(a.r.eel + (a.r.adv - a.r.eel) * 0.12), 0], "nv", "art", { off: [0.3, -0.35, 0.1], nrm: FR });
    mk("Фибробласт", a.fbp ? [a.fbp[0], (a.sec ? Y - a.mid : Y) + a.fbp[1], 0.01] : [0.95, yr(a.r.eel + (a.r.adv - a.r.eel) * 0.5), 0], "fb", "art", { off: [-0.2, -0.45, 0.15], nrm: FR });
    // 2 · вен
    const Yv = VZ.vein.y;
    mk("Хавхлагын хавтас", [VN.xv + 0.14, Yv + rLum(VN.xv + 0.14) - 0.045, -0.01], "vlv", "vein", { off: [-0.45, -0.35, 0.15], nrm: FR });
    mk("Синус (тэлэлт)", [VN.xv + 0.75, Yv + rLum(VN.xv + 0.75) - 0.02, 0], "vend", "vein", { off: [0.2, 0.5, 0.1], nrm: FR });
    mk("Дунд давхарга (нимгэн)", [1.4, Yv - VN.lum - VN.end - VN.med * 0.5, 0], "vmed", "vein", { off: [0.3, -0.45, 0.1], nrm: FR });
    mk("Гадна давхарга (зузаан)", [0.9, Yv - VN.lum - VN.end - VN.med - VN.adv * 0.5, 0], "vadv", "vein", { off: [-0.2, -0.5, 0.1], nrm: FR });
    DL.flow = mk("Урсгал → зүрх рүү", [-1.6, Yv, -0.4], null, "vein", { px: 11, bg: "#3a4a5c", off: [0, 0, 0] });
    // 3 · хялгас
    const Yc = VZ.cap.y;
    mk("Тасралтгүй", [CP[0].x, Yc + 0.95, 0], "cap", "cap", { off: [0, 0.3, 0.1], nrm: FR });
    mk("Цонхорхой", [CP[1].x, Yc + 0.95, 0], "cfe", "cap", { off: [0, 0.3, 0.1], nrm: FR });
    mk("Синусоид", [CP[2].x, Yc + 1.1, 0], "csi", "cap", { off: [0, 0.2, 0.1], nrm: FR });
    mk("Перицит", [CP[0].x - 0.65 * Math.sin(4.4), Yc + 0.65 * Math.cos(4.4), -0.3], "per", "cap", { off: [-0.35, -0.3, 0.15] });
    mk("Суурь мембран", [CP[1].x - 0.63 * Math.sin(0.3), Yc + 0.63 * Math.cos(0.3), 0], "bl", "cap", { off: [0.15, 0.4, 0.1], nrm: FR });
    mk("Цонх, диафрагм", [CP[1].x - 0.58 * Math.sin(1.9 + Math.PI), Yc + 0.58 * Math.cos(1.9 + Math.PI), -0.8], "fen", "cap", { off: [0.1, -0.45, 0.2] });
    mk("Эндотелийн цөм", [CP[0].x - 0.58 * Math.sin(2.3), Yc + 0.58 * Math.cos(2.3), -0.4], "enu", "cap", { off: [0.25, -0.45, 0.15] });
    mk("Эс хоорондын холбоос", [CP[0].x - 0.58 * Math.sin(0.6), Yc + 0.58 * Math.cos(0.6), 0], "tj", "cap", { off: [0.3, 0.35, 0.1], nrm: FR });
    mk("Цэврүү (кавеол)", [CP[0].x - 0.56, Yc - 0.12, -0.5], "pv", "cap", { off: [-0.3, -0.35, 0.15] });
    mk("Эритроцит", [CP[2].x, Yc - 0.05, 0.1], "rbc", "cap", { off: [0.25, -0.75, 0.15] });
    // 4 · микроциркуляци
    const Ym = VZ.mc.y;
    mk("Төгсгөлийн артериол", [-2.0, Ym + 0.95, 0], "tar", "mc", { off: [0, 0.45, 0.1] });
    mk("Метартериол", [0.8, Ym + 0.16, 0], "met", "mc", { off: [0.35, 0.4, 0.1] });
    mk("Прекапилляр сфинктер", [MC.caps[1].pts[0][0] + 0.03, Ym + 0.6, 0], "pcs", "mc", { off: [0.3, 0.42, 0.1] });
    mk("Хялгасан судас", [-1.06, Ym - 0.2, 0], "cpl", "mc", { off: [0.35, -0.3, 0.1] });
    mk("Венул", [-0.5, Ym - 0.95, 0], "pcv", "mc", { off: [0.2, -0.5, 0.1] });
    mk("АВ анастомоз", [-1.74, Ym, 0], "ava", "mc", { off: [-0.4, 0.25, 0.1] });
    mk("Гөлгөр булчин", [-1.35, Ym + 1.24, 0], "smc", "mc", { off: [0.1, 0.4, 0.1] });
    DL.wbc = mk("Лейкоцит (өнхөрнө)", [0, Ym - 0.7, 0], "wbc", "mc", { off: [0.3, 0.4, 0.15] });
  }
  function moveDL() { if (!DL.wbc || !WBCs[0]) return; const a = WBCs[0].path.at(WBCs[0].tau); DL.wbc.a.position.set(a.x, VZ.mc.y + a.y + 0.21, -0.05); }

  /* ---- харагдац, жагсаалт ---- */
  function setViews() {
    const Ya = VZ.art.y, Yv = VZ.vein.y, Yc = VZ.cap.y, Ym = VZ.mc.y, a = ARd, yr = (rr) => (a.sec ? Ya - a.mid + rr : Ya + rr), rin = a ? (a.r.lum + a.r.iel) / 2 : 0.8;
    W.views([
      { k: "all", n: "Ерөнхий (4 шат)", dir: [0.5, 0.22, 1], c: [0, -4.95, -0.5], h: [2.4, 6.6, 1.2], m: 0.96 },
      { k: "art", n: "1 · Артерийн хана", dir: [0.42, 0.32, 1], c: [0, Ya, -0.4], h: [2.3, 1.75, 1.2] },
      { k: "artx", n: "Артерийн хөндлөн огтлол", dir: [1, 0.15, 0.25], c: [AR.xr, Ya - (a && a.sec ? 0 : 0.0), -0.7], h: [0.05, 1.6, 1.6] },
      { k: "arti", n: "Дотор давхарга, IEL", dir: [0.15, 0.12, 1], c: [AR.x.med - 0.1, yr(a ? a.r.iel + 0.03 : rin) + 0.12, 0], h: [0.75, 0.62, 0.05] },
      { k: "arta", n: "Гадна давхарга, судас, мэдрэл", dir: [0.4, 0.55, 1], c: [1.3, yr(a ? (a.r.eel + a.r.adv) / 2 : 1.3), -0.2], h: [0.95, 0.5, 0.5] },
      { k: "vein", n: "2 · Вен ба хавхлага", dir: [0.35, 0.3, 1], c: [0, Yv, -0.4], h: [2.3, 1.3, 1.1] },
      { k: "veinv", n: "Хавхлагын хавтас", dir: [1.2, 0.45, 0.7], c: [VN.xv + 0.5, Yv, -0.35], h: [0.95, 1.1, 0.6] },
      { k: "cap", n: "3 · Хялгасан судас", dir: [0.3, 0.3, 1], c: [0, Yc, -0.8], h: [2.3, 1.1, 1.3] },
      { k: "capx", n: "Хөндлөн огтлол (ЭМ шиг)", dir: [0.05, 0.05, 1], c: [0, Yc, 0], h: [2.3, 0.95, 0.05] },
      { k: "capf", n: "Цонхорхой: цонх, диафрагм", dir: [-0.4, 0.12, 1], c: [CP[1].x + 0.3, Yc + 0.05, -0.9], h: [0.35, 0.5, 0.9] },
      { k: "caps", n: "Синусоид: завсар, цонх", dir: [0.2, 0.75, 1], c: [CP[2].x, Yc + 0.3, -0.9], h: [0.85, 0.6, 0.9] },
      { k: "mc", n: "4 · Микроциркуляцийн ор", dir: [0.12, 0.2, 1], c: [0, Ym, -0.1], h: [2.35, 1.25, 0.4] },
      { k: "mcs", n: "Прекапилляр сфинктер", dir: [0.12, 0.55, 1], c: [-0.75, Ym + 0.6, -0.05], h: [0.65, 0.42, 0.3] },
      { k: "mcv", n: "Венул: лейкоцит, эритроцит", dir: [0.15, 0.3, 1], c: [0.2, Ym - 0.9, -0.1], h: [0.8, 0.45, 0.3] },
    ]);
  }
  function setLegend() {
    W.legend([{ k: "g.in", n: "Дотор давхарга (эндотели, IEL)", c: "#f3c6cf", ks: ["end", "sub", "iel", "vend"] }, { k: "g.med", n: "Дунд давхарга", c: "#d9737f", ks: ["art", "ela", "arl", "eel", "vmed"] },
      { k: "g.adv", n: "Гадна давхарга, фибробласт", c: "#f4e1d6", ks: ["adv", "vadv", "vlsm", "fb"] }, { k: "g.vv", n: "Судасны судас, мэдрэл", c: VM.art.c1, ks: ["vv", "vv2", "nv"] }, { k: "vlv", n: "Венийн хавхлага", c: "#f3d3da" },
      { k: "g.cap", n: "Хялгасны эндотели, цөм", c: "#f2b9c4", ks: ["cap", "cfe", "csi", "enu", "tj", "pv", "fen"] }, { k: "g.bl", n: "Суурь мембран, перицит", c: "#c9b6e8", ks: ["bl", "per", "pnu", "per2"] },
      { k: "g.mv", n: "Микро судас", c: "#e27b86", ks: ["tar", "met", "pcv", "ava", "cpl", "smc", "pcs"] }, { k: "g.bc", n: "Цусны эс", c: VM.rbc.c1, ks: ["rbc", "rbc2", "wbc", "plt"] }], "Бүтэц");
  }

  /* ---- зүсэлт, хавхлага, урсгал, график ---- */
  let half = true, pendCut = false, lastCut = 0;
  function setCut() { half = P.half !== false; W.plane(0, [0, 0, -1], 0, half); W.clipBox.max.z = half ? 0 : 40; }
  function setChart() {
    X.chartCfg({ x: "Судасны хэсэг (гол судас → хөндий вен)", y: "Дундаж даралт, мм МУБ", xr: [0, 7], yr: [0, 100], series: [{ n: "Даралт", c: "#dc2626" }, { n: "Сонгосон", c: "#2563eb" }],
      lines: [{ x: 0.2, n: "гол", c: "#64748b" }, { x: 2, n: "артери", c: "#64748b" }, { x: 3, n: "артериол", c: "#64748b" }, { x: 4, n: "хялгас", c: "#64748b" }, { x: 5, n: "венул", c: "#64748b" }, { x: 6, n: "вен", c: "#64748b" }] });
    X.plotSet(0, [[0, 95], [1, 94], [2, 88], [2.6, 80], [3, 60], [3.5, 38], [4, 32], [4.5, 20], [5, 15], [5.5, 12], [6, 8], [7, 3]]);
    markChart();
  }
  function markChart() { const z = curLv || "art", x = z === "art" ? (aty === "ela" ? 0.2 : aty === "arl" ? 3.2 : 2) : z === "vein" ? 6 : z === "cap" ? 4.2 : 4.5, y = { 0.2: 95, 2: 88, 3.2: 55, 6: 8, 4.2: 27, 4.5: 20 }[x]; X.plotSet(1, [[x, y]]); }
  function setAnim(on) { animOn = !!on; if (V.playing !== animOn) V.playing = animOn; X.act("anim", { n: animOn ? "Урсгалыг зогсоох" : "Урсгал, хавхлага (анимаци)", on: animOn }); if (!animOn) X.setParam("vlv", Math.round(vClose * 100)); }
  function setXr() {
    for (const k of ["adv", "vadv", "eel", "sub", "bl", "vend", "vmed"]) { const S = W.S.get(k); if (S) S.xr = true; }
    const qx = { vv: ["adv"], nv: ["adv"], fb: ["adv"], eel: ["adv"], iel: ["sub"], vlv: [], per: ["bl"], pv: [], fen: ["bl"], enu: [] };
    for (const [k, v] of Object.entries(qx)) { const S = W.S.get(k); if (S) S.qx = v; }
  }

  /* ---- барих ---- */
  function build() {
    const t0 = performance.now();
    W.clear(); C.ovr = {}; perNuc.length = 0; curLv = null; VLV = null;
    buildArt(); buildVein(); buildCap(); buildMC();
    C.alias("rbc2", "rbc"); // хялгас дахь эритроцит = «rbc» (lv/qv нь өөрийн «cap» хэвээр)
    for (const S of W.list) { const S1 = W.S.get(S.alias || S.key) || S; if (!S.lv) S.lv = S1.lv; if (!S.qv) S.qv = S1.qv; }
    setXr(); setCut(); W.recut(true);
    addLabels(); setViews(); setLegend(); setChart(); C.applyVis();
    W.buildMs = performance.now() - t0; built = true; W.reveal();
  }
  // артерийн хэлбэр солиход зөвхөн 1-р шатыг дахин барина
  function rebuildArt(v) {
    if (!ATY[v] || v === aty) return; aty = v; if (W.quiz.on) W.quiz.stop();
    const sel = W.sel; build(); if (sel && W.S.get(sel)) W.select(sel); W.fly("art", 0.9);
  }
  const POOL = () => C.pool(VINFO);
  const pk = new Set(), seenT = new Set([aty]);
  W.step = (what, v) => {
    if (what === "pick") {
      X.step(0); pk.add(v);
      if (["end", "iel", "art", "ela", "arl", "eel", "adv"].filter((k) => pk.has(k)).length >= 3) X.step(1);
      if (pk.has("vlv")) X.step(3);
      if (pk.has("fen") && pk.has("per")) X.step(4);
      if (pk.has("csi") && pk.has("bl")) X.step(6);
    } else if (what === "quiz" && v >= 70) X.step(7);
  };
  C.onPrep = (S) => { if (S.lv) curLv = S.lv; };
  function startQuiz() { if (animOn) setAnim(false); C.ovr = {}; C.xr = false; if (P.xray) X.setParam("xray", false); C.applyVis(); W.quiz.start(POOL()); }

  /* ---- кадр ---- */
  let scaleOn = true, cyc = 0;
  const _fr = new T.Frustum(), _pm = new T.Matrix4(), _bx = new T.Box3(), culled = new Set();
  const ZBX = { art: [-1.8, 1.8, -1.8, 0.4], vein: [-1.4, 1.4, -1.4, 0.4], cap: [-1.1, 1.3, -2.4, 0.5], mc: [-1.3, 1.6, -0.6, 0.6] };
  function cull() {
    const cam = V.camera; cam.updateMatrixWorld(); _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
    const out = new Set(); for (const k of VZK) { const y = VZ[k].y, b = ZBX[k]; _bx.min.set(-2.6, y + b[0], b[2]); _bx.max.set(2.6, y + b[1], b[3]); if (!_fr.intersectsBox(_bx) || (!hi && curLv && k !== curLv)) out.add(k); }
    for (const S of W.list) {
      const off = !!S.lv && out.has(S.lv) && !S.fading && W.sel !== (S.alias || S.key);
      if (off) { if (S.mesh.visible) S.mesh.visible = false; if (S.cap && S.cap.visible) S.cap.visible = false; culled.add(S); }
      else if (culled.has(S)) { culled.delete(S); S.mesh.visible = S.state !== 2; if (S.cap) S.cap.visible = S.mesh.visible && !!S.hasCap && S.state === 0 && !S.fading; }
    }
    return out;
  }
  function tick(dt) {
    dt = Math.min(fin(dt, 0), 0.1); W.tick(dt);
    const z = W.zoneAt(), dd = V.cc ? V.cc.distance : 10, nk = W.nearK(); // шатны босго — kit-ийн нэг дүрэм (утсанд × 2)
    const lv0 = curLv; curLv = C.qOn && W.sel ? (W.S.get(W.sel) || {}).lv || null : z && dd < 11 * nk ? z.k : null; if (lv0 !== curLv) markChart();
    const out = cull();
    const sc = !!z && dd < 12 * nk; if (sc !== scaleOn && W.UI.scale) { scaleOn = sc; W.UI.scale.style.visibility = sc ? "" : "hidden"; }
    // урсгал ба сфинктер: анимацийн үед, эсвэл сфинктер шилжиж байх үед
    const tf = closed ? 1 : 0; if (MCv.f !== undefined && Math.abs(MCv.f - tf) > 0.01) layPCS(MCv.f + Math.sign(tf - MCv.f) * Math.min(Math.abs(tf - MCv.f), dt * 1.5));
    if (animOn && !RM) {
      if (!out.has("mc")) { layFlow(dt); moveDL(); }
      if (!out.has("vein")) { cyc = (cyc + dt) % 3.6; const s = cyc < 1.6 ? 0 : cyc < 2.0 ? sstep((cyc - 1.6) / 0.4) : cyc < 3.2 ? 1 : 1 - sstep((cyc - 3.2) / 0.4); setValve(s); } // слайдерыг (X.p.vlv) зөвхөн зогсооход шинэчилнэ — хамтын синкт дагагчийн анимаци, камерыг тасалдуулахгүй
    }
    if (pendCut && W.t - lastCut > 0.1) { pendCut = false; lastCut = W.t; C.recutSome([VLV, W.S.get("pcs")]); }
  }

  const PART_OPTS = [["", "— бүтэц сонгох —"]].concat(Object.keys(VINFO).map((k) => [k, VINFO[k][0]]));
  return {
    title: "Цусны судас: артери, вен, хялгасан судас, микроциркуляци (3D)",
    goal: "Судасны ханын <b>3 давхаргыг</b> (дотор, дунд, гадна) артери ба венд харьцуулж, <b>эластик, булчинлаг артери, артериолын</b> ялгааг хана/хөндийн харьцаагаар тайлбарлах; <b>венийн хавхлагын</b> ажиллагааг харах; хялгасан судасны <b>3 хэлбэр</b> (тасралтгүй, цонхорхой, синусоид), перицит, суурь мембраныг таних; <b>микроциркуляцийн орд</b> прекапилляр сфинктерийг хааж урсгал хэрхэн өөрчлөгдөхийг ажиглах.",
    kit: ["Артерийн хана: булчинлаг / эластик / артериол (давхарга бүр тусдаа, телескоп маягаар)", "Хавхлагатай вен (нээх / хаах)", "Хялгасан судасны 3 хэлбэр: ЭМ шиг хөндлөн огтлол", "Микроциркуляцийн ор: эритроцит, лейкоцит, ялтас эсийн урсгал", "Шат бүрийн бодит масштабын шугам, даралтын график", "«Шалгах» горим: 10 асуулт"],
    theory: "<p><b>Ханын 3 давхарга:</b> дотор (tunica intima: эндотели, эндотелийн доорх давхарга, дотор эластик мембран), дунд (tunica media: гөлгөр булчин, эластик ба коллаген ширхэг; гадна эластик мембран), гадна (tunica adventitia: коллаген, фибробласт, судасны судас ба мэдрэл).</p>" +
      "<p><b>Эластик артери</b> (гол судас): дунд давхаргад 40–70 цонхорхой эластик ялтас — систолын энергийг хуримтлуулна. <b>Булчинлаг артери</b>: 10–40 давхар гөлгөр булчин, тод IEL ба EEL — урсгалыг эрхтнүүдэд хуваарилна. <b>Артериол</b> (⌀ < 100 мкм): 1–2 давхар гөлгөр булчин — захын эсэргүүцэл ба даралтын хамгийн их уналт энд. Хана / хөндийн харьцаа артериолд хамгийн их, эластик артерид хамгийн бага.</p>" +
      "<p><b>Вен:</b> хана нимгэн, хөндий өргөн, гадна давхарга хамгийн зузаан; доод мөчний дунд венд дотор давхаргын нугалаа — <b>хавхлага</b> — цусыг зүрх рүү нэг чиглэлд урсгана (булчингийн шахуурга).</p>" +
      "<p><b>Хялгасан судас:</b> тасралтгүй (булчин, ТМС), цонхорхой (гэдэс, дотоод шүүрэл, бөөр), синусоид (элэг, дэлүү, чөмөг). Перицит суурь мембран дотор байрлаж агшиж урсгалыг тохируулна. <b>Микроциркуляцийн ор:</b> төгсгөлийн артериол → метартериол → прекапилляр сфинктер → хялгас → капиллярын дараах венул; АВ анастомоз ба метартериол нь хялгасыг тойрох замууд.</p>" +
      "<p><b>Загварын масштаб.</b> Шат бүр өөрийн бодит масштабтай; эндотели, суурь мембран, цонх, цэврүүг харагдахуйц томруулсан. Эластик ширхгийг эластин будгийн өнгөөр (хар-ягаан), бусдыг H&E-д ойролцоо өнгөөр харуулав. Урсгалын хурдыг харьцангуйгаар (хурдасгаж) үзүүлэв.</p>",
    steps: ["Бүтэц дээр дарж (товшиж) монгол ба латин нэр, үүрэг, бодит хэмжээг унших",
      "Артерийн хананаас эндотели, дотор эластик мембран, дунд, гадна давхаргын 3-ыг олох",
      "Артерийн хэлбэрийг (эластик, булчинлаг, артериол) сольж хана / хөндийн харьцааг харьцуулах",
      "Венийн хавхлагыг нээж хааж, хавтсыг сонгох",
      "Цонхорхой хялгасны цонх ба перицитыг олох",
      "Прекапилляр сфинктерийг хааж эритроцит метартериол, АВ анастомозоор урсахыг ажиглах",
      "Синусоид ба суурь мембраныг олж тасархай байгааг харах",
      "«Шалгах» горимд 70 %-иас дээш оноо авах"],
    params: [
      { k: "lv", n: "Шат руу очих", opts: [["all", "Ерөнхий"], ["art", "1 · Артерийн хана"], ["vein", "2 · Вен, хавхлага"], ["cap", "3 · Хялгасан судас"], ["mc", "4 · Микроциркуляци"]], v: "all" },
      { k: "at", n: "Артерийн хэлбэр", opts: [["mus", "Булчинлаг артери"], ["ela", "Эластик артери (гол судас)"], ["arl", "Артериол"]], v: "mus" },
      { k: "vlv", n: "Венийн хавхлага: хаалт", u: "%", min: 0, max: 100, step: 1, v: 0 },
      { k: "sph", n: "Прекапилляр сфинктерийг хаах", bool: true, v: false },
      { k: "half", n: "Уртааш зүсэлт (урд хагасыг авах)", bool: true, v: true },
      { k: "xray", n: "Рентген: гадна давхарга, мембраныг тунгалаг болгох", bool: true, v: false },
      { k: "part", n: "Бүтэц сонгох (жагсаалтаас)", opts: PART_OPTS, v: "" },
      { k: "lbl", n: "Шошго", bool: true, v: true },
    ],
    actions: [{ k: "anim", n: "Урсгал, хавхлага (анимаци)", icon: "play", pri: true }, { k: "xs", n: "Хөндлөн огтлол харах", icon: "arrow" }, { k: "quiz", n: "Шалгах", icon: "check" }],
    chart: { x: "Судасны хэсэг", y: "Дундаж даралт, мм МУБ", type: "line", xr: [0, 7], yr: [0, 100], series: [{ n: "Даралт", c: "#dc2626" }, { n: "Сонгосон", c: "#2563eb" }], lines: [] },
    view: { pos: [6, -3, 15], target: [0, -5, 0] },
    reset() {
      const F = L.histFocus;
      aty = ATY[P.at] ? P.at : "mus"; closed = !!P.sph; vClose = clamp(fin(P.vlv, 0), 0, 100) / 100;
      const FT = { art: "mus", ela: "ela", arl: "arl" }; if (F && F.scene === "vessel" && FT[F.key] && aty !== FT[F.key]) { aty = FT[F.key]; X.setParam("at", aty); if (built) build(); }
      if (!built) build();
      setValve(vClose); V.labels && V.labels(P.lbl !== false);
      const lv = P.lv && VZ[P.lv] ? P.lv : "all"; W.fly(lv, 0); takeFocus(W, "vessel");
    },
    onParam(k, v) {
      if (k === "lv") W.fly(v || "all", 1.4);
      else if (k === "at") { rebuildArt(v); seenT.add(v); if (seenT.size >= 2) X.step(2); }
      else if (k === "vlv") { const pc = clamp(fin(v, 0), 0, 100); if (animOn) setAnim(false); setValve(pc / 100); X.setParam("vlv", pc); if (curLv !== "vein") W.fly("veinv", 1.2); }
      else if (k === "sph") { closed = !!v; if (closed) X.step(5); for (const b of RBC) if (b.r.kind === "cap" && closed && b.tau < b.r.c0) b.r = RT.met; if (curLv !== "mc") W.fly("mc", 1.2); if (!animOn) setAnim(true); }
      else if (k === "half") { setCut(); }
      else if (k === "xray") { C.xr = !!v; C.applyVis(); }
      else if (k === "lbl") V.labels && V.labels(!!v);
      else if (k === "part") { if (v && (v === "ela" || v === "arl" || v === "art") && !W.S.get(v)) { rebuildArt(v === "art" ? "mus" : v); X.setParam("at", aty); } C.part(v); }
    },
    onAction(k) {
      if (k === "anim") { setAnim(!animOn); if (animOn && curLv !== "mc" && curLv !== "vein") W.fly("mc", 1.2); }
      else if (k === "xs") { const to = { art: "artx", vein: "veinv", cap: "capx", mc: "mcs" }[curLv || "art"] || "artx"; W.fly(to, 1.3); }
      else if (k === "quiz") { if (W.quiz.on) W.quiz.stop(); else startQuiz(); }
    },
    tick,
    read() {
      const d = V.cc ? V.cc.distance : 10, cam = V.camera, z0 = W.zoneAt(), z = z0 && d < 12 * W.nearK() ? z0 : null, fw = 2 * d * Math.tan(((cam.fov || 35) * Math.PI) / 360) * (cam.aspect || 1) * (z ? z.um : VZ.art.um);
      const sel = ["Сонгосон бүтэц", W.sel && VINFO[W.sel] ? VINFO[W.sel][0] : "—"], fld = ["Харах талбайн өргөн", z ? fmtLen(fw) : "—"];
      if (curLv === "vein") { const wall = (VN.end + VN.med + VN.adv) * VZ.vein.um, dl = 2 * VN.lum * VZ.vein.um; return [["Хөндийн голч", fmtLen(dl)], ["Ханын зузаан", fmtLen(wall)], ["Хана / хөндий", nf(wall / dl, 2)], ["Хавхлага", vClose > 0.9 ? "хаалттай" : vClose < 0.1 ? "нээлттэй" : Math.round(vClose * 100) + " % хаагдсан"], sel, fld]; }
      if (curLv === "cap") return [["Хялгасны голч", "5–10", "мкм"], ["Хана (эндотели)", "0.2–0.5", "мкм"], ["Цонхны голч", "60–80", "нм"], ["Суурь мембран", "50–100", "нм"], sel, fld];
      if (curLv === "mc") { const open = closed ? 0 : MC.caps.length; return [["Прекапилляр сфинктер", closed ? "хаалттай" : "нээлттэй"], ["Урсгалтай хялгас", open + " / " + MC.caps.length], ["Хялгас дахь хурд (бодит)", "≈ 0.3–1", "мм/с"], ["Эритроцит (загварт)", RBC.length], sel, fld]; }
      const t = ATY[aty], wall = t.end + t.sub + t.iel + t.med + t.eel + t.adv, dl = 2 * t.lum;
      return [["Артерийн хэлбэр", t.n], ["Хөндийн голч", fmtLen(dl)], ["Ханын зузаан", fmtLen(wall)], ["Хана / хөндий", nf(wall / dl, 2)], ["Дунд давхарга", t.lam ? "≈ " + t.lam + " эластик ялтас" : "≈ " + Math.round(t.med / t.smT) + " давхар гөлгөр булчин"], sel, fld];
    },
    busy: () => animOn,
    snap: () => C.snap({ at: aty, vl: Math.round(vClose * 100), sp: closed, an: animOn }),
    // an: анимаци явж байвал сэргээсэн төлөв (дагагч) ч анимацитай үргэлжилнэ — хавхлага өөрөө хөдөлж, слайдер (X.p.vlv) удирдагчийнхтай адил хэвээр;
    // зогссон бол хавхлагыг s.vl-д тавьж слайдерыг түүнтэй тааруулна (удирдагч зогссон үед p.vlv = vl тул дараагийн синкт onParam дуудагдахгүй)
    load(s) { if (s && typeof s === "object") { if (ATY[s.at] && s.at !== aty) { rebuildArt(s.at); X.setParam("at", aty); } if (s.an === true) { if (!animOn) setAnim(true); } else { if (s.an === false && animOn) setAnim(false); if (Number.isFinite(+s.vl)) { setValve(clamp(+s.vl, 0, 100) / 100); X.setParam("vlv", Math.round(vClose * 100)); } } if (typeof s.sp === "boolean") { closed = s.sp; X.setParam("sph", closed); } } C.load(s, POOL()); },
    dispose() { animOn = false; W.dispose(); },
  };
}

/* ======================= бүртгэл ======================= */
const SCN = { vessel: vesselLab };
Object.assign(L.histKit.scenes, SCN);
}

(function wait(n) { const K = L.histKit; if (K && K.x2 && K.scenes && K.world) { start(K.x2); return; } if (n < 600) setTimeout(() => wait(n + 1), 50); })(0);
})();
