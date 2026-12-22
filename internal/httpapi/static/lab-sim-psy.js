/* surgalt.mn — лабораторийн хөдөлгүүр «psy» (Сэтгэл судлал). Нийтлэг kit: lab-sim-bizk.js (SGBizKit) ← lab-sim-itk.js (SGLabKit).
   Туршилтын гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-bizk.js-ийн толгойд; дүрэм — tools/labdev/plan/spec-00-common.txt, spec-W7-swk-psy.txt.
   rt     — [Э] урвалын хугацаа, Хикийн хууль (1/2/4/8 сонголт)          attn   — [Э] орон зайн анхаарлын дохио (зөв/саармаг/буруу)
   mem    — [Э] богино хугацааны ойн хайлт, цифрийн зай                   stroop — [Э] өнгө–үгийн зөрчил (өнгө ба БАЙРЛАЛЫН хувилбар)
   design — [Ш/О] судалгааны загвар, түүврийн хэмжээ, эмпирик чадал       online — [С/Ш] онлайн цуглуулалт ба цагийн нарийвчлал
   stat   — [Ш] t-тест, дисперсийн шинжилгээ, корреляц (4 даалгавар)      viz    — [Ш] үр дүнгийн дүрслэл, алдааны шугам (5 даалгавар)
   Бүтэц: горим бүр «===== нэр =====» хэсэгт — цэвэр загвар + M.<нэр> = (X, K, B) => инстанс; цэвэр загвар M.<нэр>.model-д (node-оор шалгахад).
   Kit-д дутсан, энд бичсэн туслах: lfit (энгийн шугаман тохируулга), pAPA (p-г «< .001» хэлбэрээр), jb (Жарке–Бера), levene (Браун–Форсайт). */
(() => {
"use strict";
const KIT = window.SGLabKit, BIZ = window.SGBizKit; if (!KIT || !BIZ) return;
const { clamp, fin, nf, nfi, seed0, esc, tx, rr, keep, pack, meter, C } = KIT, { rx, hash, st, pct } = BIZ;
const M = {}, MINUS = "\u2212";
const NOTE = "Сургалтын загвар — мэргэжлийн үнэлгээ, оношилгоо, бодит ярилцлагыг орлохгүй.", thNote = `<p><i>${NOTE}</i></p>`, noteR = `<br><i>${NOTE}</i>`;

/* ======================= нийтлэг туслах ======================= */
const avg = (a) => (a.length ? st.mean(a) : NaN), med = (a) => (a.length ? st.median(a) : NaN), sdv = (a) => (a.length > 1 ? st.sd(a) : NaN);
const ms = (v) => (Number.isFinite(v) ? nfi(v) + " мс" : "—"), ms1 = (v) => (Number.isFinite(v) ? nf(v, 1) + " мс" : "—");
const sg = (v, d = 0) => (Number.isFinite(v) ? (v > 0 ? "+" : v < 0 ? MINUS : "") + Math.abs(v).toFixed(d) : "—");
// lfit([[x, y] …]) → {a (сул гишүүн), b (налуу), r2} | null
function lfit(P) {
  const n = P.length; if (n < 2) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  for (const [x, y] of P) { sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; }
  const d = n * sxx - sx * sx; if (!(Math.abs(d) > 1e-12)) return null; const b = (n * sxy - sx * sy) / d, a = (sy - b * sx) / n, tt = syy - sy * sy / n;
  const ss = P.reduce((s, [x, y]) => s + (y - a - b * x) ** 2, 0); return { a, b, r2: tt > 1e-12 ? clamp(1 - ss / tt, 0, 1) : 1 };
}
// p-утга сэтгэл судлалын тайлангийн хэлбэрээр: «< .001», «.023», «.41»
const pAPA = (p) => !Number.isFinite(p) ? "—" : p < 0.001 ? "< .001" : p >= 0.995 ? "> .99" : p.toFixed(3).replace(/^0/, "");
const pEq = (p) => (Number.isFinite(p) && p < 0.001 ? "p < .001" : "p = " + pAPA(p));
const n2 = (v) => (Number.isFinite(v) ? v.toFixed(2).replace(/^(-?)0\./, "$1.").replace("-", MINUS) : "—"); // r, η² — тэгийн өмнөх цифргүй
// Жарке–Бера: хэвийн тархалтын шалгуур → {s (хазайлт), k (илүүдэл эгц), p}
function jb(a) { const n = a.length; if (n < 4) return { s: 0, k: 0, p: 1 }; const m = st.mean(a); let m2 = 0, m3 = 0, m4 = 0;
  for (const v of a) { const d = v - m; m2 += d * d; m3 += d ** 3; m4 += d ** 4; } m2 /= n; m3 /= n; m4 /= n; if (!(m2 > 0)) return { s: 0, k: 0, p: 1 };
  const s = m3 / m2 ** 1.5, k = m4 / (m2 * m2) - 3, J = n / 6 * (s * s + k * k / 4); return { s, k, p: clamp(1 - st.chi2Cdf(J, 2), 0, 1) }; }
// Левений (медианаас) дисперсийн тэнцүү байдлын шалгуур
const levene = (G) => { const r = st.anova(G.map((g) => { const m = med(g); return g.map((v) => Math.abs(v - m)); })); return r.ok ? r : { F: 0, p: 1, df1: 1, df2: 1 }; };
const KEYOK = (e) => !(e.ctrlKey || e.metaKey || e.altKey) && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName || "") && !e.target?.isContentEditable;
const WHO = { k: "who", n: "Хэн хариулах", opts: [["self", "Өөрөө (гар, товч)"], ["sim", "Загварчилсан оролцогч"]], v: "self" };
const TIMING = "<p><b>Хөтчийн цагийн нарийвчлал.</b> RT = хариу дарсан агшны performance.now() − өдөөгчийг зурсан кадрын performance.now(). Дэлгэц кадраар (60 Гц-д 16.7 мс) "
  + "шинэчлэгдэж, гар/мэдрэгч дэлгэцийн оролт өөрийн хоцрогдолтой тул нэг оролдлогын хэмжилт ±8–17 мс алдаатай; олон оролдлогын дундаж, нөхцөл хоорондын "
  + "<i>ялгаа</i>-нд тогтмол хоцрогдол хасагдана. &lt; 100 мс = «эрт дарсан», &gt; 1 500 мс = «хэтэрсэн» — шинжилгээнээс хасна; эхний 3 оролдлого дасгал.</p>";

/* ======================= [Э] бодит цагийн туршилтын нийтлэг гүйцэтгэгч =======================
   snap = {seed, res: [[rt мс, ok 0/1, cond] …] ≤ 120, i, run}. Оролдлогын төлөвлөгөө = f(seed, params) — snap-д орохгүй.
   Хэмжилтийг зөвхөн «Эхлүүлэх» дарсан тал (own — локал флаг) хийнэ; хамтрагч res-ийг аваад одоогийн оролдлогыг статик харуулна.
   Үе шат tick(dt)-ээр урагшилна (загварчилсан оролцогч ч — автомат тест, хамтын синк гацахгүй). Анивчилт: дэвсгэр тогтмол, оролдлого ≥ 1 с. */
const PRAC = 3, EARLY = 100, SLOW = 1500, BG = "#111827", INK = "#e5e7eb", MUT = "#94a3b8";
function exper(X, K, B, cfg) {
  let S = { seed: 1, res: [], i: 0, run: 0 }, plan = [], pk = "", own = false, ph = null, onset = null, keys = [], fb = null, simR = null, A = null, ak = "", litT = 0;
  const sim = () => X.p.who === "sim", lim = (T) => (cfg.lim ? cfg.lim(T) : SLOW / 1000);
  const getPlan = () => { const k = S.seed + "|" + cfg.pk.map((q) => X.p[q]).join("|"); if (k !== pk) { pk = k; plan = cfg.plan(rx(hash(S.seed, "plan")), X.p); A = null; } return plan; };
  const an = () => { getPlan(); const k = pk + "|" + S.res.length; if (!A || ak !== k) { ak = k; A = cfg.an(S.res, plan, X.p); } return A; };
  // 3D: суурь хавтан, туршилтын дэлгэц (камер шууд харсан), хариултын самбар
  K.put(K.plate(12, 5.6, "#d5dce6"), 0, 0, 0.4);
  const scr = K.board({ w: 8.2, h: 4.6, at: [0, 0.12, -1.3], y: 0.42, px: 1024, hz: 120, bg: BG, frame: "#1e293b", title: "Туршилтын дэлгэц", draw });
  const nb = cfg.keyN.length, gap = Math.min(0.78, 6.6 / nb), pw = nb * gap + 0.5;
  K.put(K.sculpt(`psypad|${nb}`, (s) => s.rbox(pw, 0.2, 1.1, 0.06, 0, 0, 0, "#334155")), 0, 0.12, 1.55);
  const caps = K.inst(K.boxGeo(), nb), capX = (j) => (j - (nb - 1) / 2) * gap, capT = cfg.keyN.map((s, j) => {
    const t = K.text(s, { h: 0.26, size: 56, color: "#0f172a" }); t.rotation.x = -Math.PI / 2; K.put(t, capX(j), 0.47, 1.55); return t; });
  let litK = -1; const padSet = () => { for (let j = 0; j < nb; j++) { const on = j === litK; caps.set(j, capX(j), 0.32, 1.55, gap * 0.78, on ? 0.08 : 0.14, 0.62); caps.color(j, on ? "#facc15" : "#e2e8f0");
    capT[j].position.y = on ? 0.41 : 0.47; } };
  const light = (v) => { const j = Array.isArray(v) ? v[v.length - 1] : v; if (!(j >= 0 && j < nb)) return; litK = j; litT = 0.25; padSet(); };
  padSet();
  function draw(c, W, H) {
    c.fillStyle = BG; c.fillRect(0, 0, W, H);
    const T = plan[S.i], f = (s, x, y, o) => tx(c, s, x, y, Object.assign({ c: INK, a: "center", max: W - 60 }, o));
    if (ph && ph.k === "stim" && onset == null && own) onset = performance.now(); // өдөөгчийг ЗУРСАН кадр
    if (!ph) {
      if (plan.length && S.i >= plan.length) { f("Блок дууслаа", W / 2, H * 0.34, { s: 56, w: 800 }); f(cfg.endLine(an()), W / 2, H * 0.52, { s: 32, c: MUT }); f("Үр дүн — хажуугийн самбарт", W / 2, H * 0.66, { s: 26,
        c: MUT }); }
      else if (!own && S.run && T) { cfg.base?.(c, W, H, T, X.p); cfg.draw(c, W, H, { k: "stim", T, keys: [] }, X.p); f(`Хамтрагчийн туршилт · оролдлого ${S.i + 1}/${plan.length}`, W / 2, 34, { s: 26, c: MUT }); }
      else { f(S.i ? `Үргэлжлүүлэхэд бэлэн (${S.i}/${plan.length})` : "Бэлэн", W / 2, H * 0.2, { s: 46, w: 800 }); cfg.help(X.p).forEach((s, i) => f(s, W / 2, H * 0.36 + i * 46, { s: 29, c: i ? MUT : INK }));
        f(sim() ? "«Эхлүүлэх» — загварчилсан оролцогч хариулна" : "«Эхлүүлэх» дарж эхэлнэ · хариултын товч эсвэл гар", W / 2, H * 0.86, { s: 26, c: "#fbbf24" }); }
    } else {
      cfg.base?.(c, W, H, T, X.p);
      if (ph.k === "iti") {
        const q = fb.early ? ["Эрт дарлаа — өдөөгчийг хүлээ", "#fbbf24"] : fb.none ? (fb.ok ? ["✓ Зөв — хариу өгөөгүй", "#4ade80"] : ["Хэтэрлээ — хариу ирсэнгүй", "#fbbf24"])
          : fb.ok ? [`✓ ${nfi(fb.rt)} мс`, "#4ade80"] : [`✗ Буруу · ${nfi(fb.rt)} мс`, "#f87171"];
        f(q[0], W / 2, H * 0.46, { s: 50, w: 800, c: q[1], halo: BG });
      } else if (ph.k === "pre") { const q = T.seq[ph.j]; if (q[0] === "fix") f("+", W / 2, H * 0.46, { s: 96, w: 600 }); else cfg.draw(c, W, H, { k: q[0], a: q[2], T, keys }, X.p); }
      else cfg.draw(c, W, H, { k: "stim", T, keys }, X.p);
      if (S.i < PRAC || (ph.k === "iti" && S.i <= PRAC)) f("ДАСГАЛ", 26, 34, { s: 24, c: "#fbbf24", a: "left" });
    }
    meter(c, 24, H - 16, W - 48, 6, plan.length ? S.i / plan.length : 0, "#475569", "#1f2937");
  }
  const rowOf = (j) => { const r = S.res[j], T = plan[j]; if (!r || !T) return; const none = cfg.isNone(r, T);
    X.row([j + 1, cfg.cn(T), none ? "—" : r[0], r[1] ? "✓" : "✗", j < PRAC ? "дасгал" : none ? (T.ctch ? "хариу өгөөгүй" : "хэтэрсэн") : r[0] < EARLY && !cfg.multi ? "эрт дарсан" : ""]); };
  function finish(resp, rt, early) {
    const T = plan[S.i], none = resp == null, ok = none ? (T.ctch ? 1 : 0) : early ? 0 : cfg.ok(T, resp) ? 1 : 0;
    S.res.push([none ? Math.round(lim(T) * 1000) + 1 : clamp(Math.round(fin(rt)), 0, 99999), ok, T.c]); S.i = S.res.length;
    fb = { ok, rt: Math.round(fin(rt)), early: !!early, none }; ph = { k: "iti", t: 0 }; rowOf(S.i - 1); if (S.i === PRAC) X.step(1); refresh(); scr.dirty();
  }
  function end() { S.run = 0; ph = null; own = false; refresh(); X.step(cfg.stepEnd ?? 3); scr.dirty(); }
  const simOf = (j) => cfg.sim(plan[j], rx(hash(S.seed, "sim", j)), plan[j - 1], X.p);
  function respond(v, now) {
    if (!own || !S.run || !ph) return false;
    if (sim()) { X.note("Загварчилсан оролцогч хариулж байна — «Хэн хариулах»-ыг «Өөрөө» болго"); return false; }
    const T = plan[S.i];
    if (cfg.valid && !cfg.valid(T, v)) return false;
    if (ph.k === "pre") { const q = T.seq[ph.j][0]; if (cfg.multi || (q !== "fix" && q !== "cue")) return false; light(v); finish(v, 0, true); return true; }
    if (ph.k !== "stim" || (cfg.valid && !cfg.valid(T, v))) return false;
    light(v); if (cfg.multi) { keys.push(v); if (keys.length < T.L) { scr.dirty(); return true; } }
    finish(cfg.multi ? keys.slice() : v, onset == null ? 0 : now - onset); return true;
  }
  // гарын товч: фокустай товч (жишээ нь «Эхлүүлэх») Space/Enter-ээр давхар дарагдахаас сэргийлж keyup-ийг ч залгина
  let ate = "";
  const onKey = (e) => {
    if (e.repeat || !KEYOK(e) || !own || !S.run || e.target?.closest?.(".lab-btn.hold")) return;
    const v = cfg.key(e, plan[S.i], X.p); if (v == null) return; const t = e.timeStamp > 0 && Math.abs(e.timeStamp - performance.now()) < 1000 ? e.timeStamp : performance.now();
    if (respond(v, t)) { e.preventDefault(); ate = e.code; X.sync(); }
  }, onUp = (e) => { if (ate && e.code === ate) { e.preventDefault(); ate = ""; } };
  document.addEventListener("keydown", onKey); document.addEventListener("keyup", onUp);
  function refresh() {
    const a = an(); cfg.plot(a, X.p); K.ui(cfg.ui(a, X.p)); X.result(!S.run && plan.length && S.i >= plan.length ? cfg.verdict(a,
      X.p) + "<br><small>Хэмжилт: " + (sim() ? "загварчилсан оролцогч (seed)" : "хөтчийн цаг, ±8–17 мс") + ".</small>" + noteR : null);
  }
  function clearRun() { cfg.names?.(X); S.res = []; S.i = 0; S.run = 0; own = false; ph = null; fb = null; X.clearRows(); getPlan(); refresh(); scr.dirty(); }
  const inst = {
    title: cfg.title, goal: cfg.goal, kit: cfg.kit, theory: cfg.theory + TIMING, steps: cfg.steps,
    params: [WHO, ...cfg.params],
    actions: [{ k: "start", n: "Эхлүүлэх", icon: "play", pri: true }, ...cfg.keyA.map((n, j) => ({ k: "r" + j, n, icon: cfg.icon || "rec", hold: true })),
      { k: "sim", n: "Үлдсэнийг загварчлах", icon: "zap" }, { k: "new", n: "Шинэ туршилт", icon: "shuffle" }],
    chart: cfg.chart, cols: ["№", "Нөхцөл", "RT, мс", "Зөв", "Тэмдэглэл"],
    view: K.view({ w: 9.4, h: 6.3, target: [0, 2.55, 0.25], dir: [0, 0.2, 1] }),
    reset() { S = { seed: seed0(), res: [], i: 0, run: 0 }; clearRun(); },
    onParam(k) {
      if (cfg.pk.includes(k)) { const had = S.res.length; clearRun(); if (had) X.note("Тохиргоо өөрчлөгдсөн — оролдлого шинээр эхэлнэ"); }
      else { cfg.names?.(X); refresh(); } scr.dirty();
    },
    onAction(k, down) {
      if (k === "start") {
        getPlan(); if (S.i >= plan.length) { X.note("Блок дууссан — «Шинэ туршилт» дарж дахин эхэлнэ"); return; }
        if (own && S.run) { X.note("Туршилт явж байна"); return; } own = true; S.run = 1; ph = { k: "pre", j: 0, t: 0 }; fb = null; X.step(0); scr.dirty(); refresh(); return;
      }
      if (k === "sim") {
        getPlan(); if (S.i >= plan.length) { X.note("Бүх оролдлого дууссан"); return; }
        for (let j = S.i; j < plan.length; j++) { const T = plan[j], r = simOf(j), L = lim(T) * 1000, none = r.resp == null || r.rt >= L;
          S.res.push([none ? Math.round(L) + 1 : Math.round(r.rt), none ? (T.ctch ? 1 : 0) : cfg.ok(T, r.resp) ? 1 : 0, T.c]); S.i = S.res.length; rowOf(j); }
        X.step(2); X.note(`Загварчилсан оролцогч үлдсэн оролдлогыг гүйцэтгэлээ (seed ${S.seed})`); end(); return;
      }
      if (k === "new") { S = { seed: seed0(), res: [], i: 0, run: 0 }; clearRun(); return; }
      if (k[0] === "r" && down === true) { if (respond(+k.slice(1), performance.now())) return; if (!S.run || !own) X.note("Эхлээд «Эхлүүлэх» дарна уу"); }
    },
    tick(dt) {
      if (litT > 0 && (litT -= dt) <= 0) { litK = -1; padSet(); }
      if (!own || !S.run || !ph) return; const T = plan[S.i]; if (!T) { end(); return; } ph.t += dt;
      if (ph.k === "pre") { if (ph.t >= T.seq[ph.j][1]) { ph.j++; ph.t = 0; if (ph.j >= T.seq.length) { ph = { k: "stim", t: 0 }; onset = null; keys = []; simR = sim() ? simOf(S.i) : null; } scr.dirty(); } }
      else if (ph.k === "stim") {
        const L = lim(T) * 1000;
        if (simR) { if (simR.resp == null) { if (ph.t * 1000 >= L) finish(null); } else if (ph.t * 1000 >= Math.min(simR.rt, L)) { if (simR.rt >= L) finish(null); else { light(simR.resp); finish(simR.resp, simR.rt);
          } } }
        else if (ph.t * 1000 >= L) finish(null);
      } else if (ph.k === "iti" && ph.t >= cfg.iti(X.p)) { if (S.i >= plan.length) end(); else { ph = { k: "pre", j: 0, t: 0 }; simR = null; } scr.dirty(); }
    },
    read() { const a = an(), r = S.res[S.res.length - 1]; return [["Оролдлого", `${S.i} / ${plan.length}`], ["Сүүлийн хариу", r ? (cfg.isNone(r, plan[S.res.length - 1]) ? "—" : ms(r[0])) : "—"], ...cfg.reads(a, X.p)]; },
    busy: () => own && !!S.run,
    snap: () => ({ seed: S.seed, res: S.res.map((r) => r.slice()), i: S.i, run: S.run }),
    load(s) {
      const t = keep({ seed: S.seed, res: [], i: 0, run: 0 }, s), sd = clamp(Math.floor(fin(+t.seed, 1)), 1, 2147483647), old = JSON.stringify([S.seed, S.res, S.run]);
      // өөрөө хэмжиж байхад (own && run) хамтрагчийн ≤ 1.2 с хоцорсон хуулбар res/run-ийг дарж бичихгүй — бодит оролдлого алдагдана; seed солигдвол л тасална
      // (тохиргоо өөрчлөгдвөл onParam → clearRun аль хэдийн own = false болгосон)
      if (own && S.run && sd === S.seed) { scr.dirty(); return; }
      S.seed = sd; getPlan(); const res = [];
      for (const r of Array.isArray(t.res) ? t.res.slice(0, plan.length) : []) { const T = plan[res.length];
        if (!Array.isArray(r) || r.length !== 3 || !T || Math.round(+r[2]) !== T.c) break; res.push([clamp(Math.round(fin(+r[0])), 0, 99999), r[1] ? 1 : 0, T.c]); }
      S.res = res; S.i = res.length; S.run = t.run && S.i < plan.length ? 1 : 0; own = false; ph = null; fb = null; simR = null; K.settle();
      if (JSON.stringify([S.seed, S.res, S.run]) !== old) { A = null; X.clearRows(); S.res.forEach((_, j) => rowOf(j)); } refresh(); scr.dirty();
    },
    dispose() { document.removeEventListener("keydown", onKey); document.removeEventListener("keyup", onUp); },
  };
  return inst;
}
const condTbl = (head, rows) => `<table style="width:100%;border-collapse:collapse;margin:4px 0;font-size:13px"><tr>${head.map(
  (h) => `<th style="text-align:left;border-bottom:1px solid #cbd5e1">${esc(h)}</th>`).join("")}</tr>`
  + rows.map((r) => `<tr>${r.map((v, i) => `<td style="${i ? "text-align:right;" : ""}padding:2px 4px">${esc(v)}</td>`).join("")}</tr>`).join("") + "</table>";
// нэг нөхцлийн оролдлогын статистик: зөв, хүчинтэй RT; алдаа = буруу/(хариулсан хүчинтэй); эрт, хэтэрсэн
function condStat(res, c, cond = (r) => r[2] === c) {
  const tr = res.filter((r, j) => j >= PRAC && cond(r, j)), val = tr.filter((r) => r[0] >= EARLY && r[0] < SLOW), rt = val.filter((r) => r[1]).map((r) => r[0]);
  return { n: tr.length, rt, mean: avg(rt), med: med(rt), sd: sdv(rt), err: val.length ? val.filter((r) => !r[1]).length / val.length : NaN, early: tr.filter((r) => r[0] < EARLY).length,
    slow: tr.filter((r) => r[0] >= SLOW).length };
}
const isNone0 = (r) => r[0] > SLOW;

/* ======================= rt — урвалын хугацаа, Хикийн хууль [Э] =======================
   Нөхцөл 1, 2, 4, 8 сонголт (блокоор, дараалал seed-ээс); n хайрцгийн нэг асна. Загварчилсан оролцогч: RT = 220 + 150·log₂n − τ + N(0, 35) + Exp(τ = 60). */
const RT = { mu: (c) => 220 + 150 * c, err: [0, 0.02, 0.04, 0.06] };
const rtPlan = (R, P) => { const m = Math.max(1, Math.round(P.n / 4)), ord = R.shuffle([0, 1, 2, 3]), out = [];
  const tr = (c) => { const k = 2 ** c; return { c, k, tgt: R.int(0, k - 1), seq: [["fix", R.int(500, 900) / 1000]] }; };
  for (let j = 0; j < PRAC; j++) out.push(tr(ord[0])); for (const c of ord) for (let j = 0; j < m; j++) out.push(tr(c)); return out; };
const rtSim = (T, R) => { const tau = 60, rt = Math.max(140, RT.mu(T.c) - tau + R.norm(0, 35) + R.exp(tau)); return { rt, resp: T.k > 1 && R.bern(RT.err[T.c]) ? (T.tgt + 1 + R.int(0, T.k - 2)) % T.k : T.tgt }; };
function rtAn(res) {
  const cs = [0, 1, 2, 3].map((c) => condStat(res, c)), pts = cs.map((q, c) => [c, q.mean]).filter((p) => Number.isFinite(p[1])), f = lfit(pts);
  const all = condStat(res, -1, () => true); return { cs, f, all, pts };
}
M.rt = (X, K, B) => exper(X, K, B, {
  title: "Урвалын хугацаа ба Хикийн хууль",
  goal: "1, 2, 4, 8 хайрцгийн аль нэг асахад тохирох товчийг аль болох хурдан дарж, сонголтын тоо 2 дахин өсөх бүрт урвалын хугацаа тогтмол хэмжээгээр уртсах <b>Хикийн хуулийг</b> (RT = a + b·log₂n) шалгана.",
  kit: ["Туршилтын дэлгэц (1–8 хайрцаг)", "8 товчтой хариултын самбар", "Хөтчийн цаг (performance.now)", "Загварчилсан оролцогч (seed)"],
  theory: "<p><b>Хикийн хууль:</b> RT = a + b·log₂n. log₂n — сонголтын тодорхой бус байдал (бит); a — мэдрэхүй, хөдөлгөөний тогтмол хугацаа, b — нэг бит мэдээллийг "
    + "боловсруулах хугацаа. Мэдээлэл боловсруулах хурд = 1000 / b бит/с.</p><p>Загварчилсан оролцогч: RT = 220 + 150·log₂n + N(0, σ) + Exp(τ) мс (ex-Гауссын тархалт — баруун тийш "
    + "сунасан сүүл), алдаа 0/2/4/6 %. Шинжилгээнд зөвхөн зөв, хүчинтэй оролдлогын дундажийг ашиглана.</p>",
  steps: ["«Хэн хариулах»-ыг сонгоно (өөрөө эсвэл загварчилсан оролцогч), оролдлогын тоог тохируулна.", "«Эхлүүлэх» дарж эхний 3 дасгал оролдлогыг гүйцэтгэнэ.",
    "Хайрцаг асахад тохирох 1–8 товчийг (1 сонголтод Space/F/J) хурдан дарна; хүсвэл «Үлдсэнийг загварчлах».", "Блок дуусахад нөхцөл бүрийн медиан, дундаж, алдааг уншина.",
    "Графикт log₂n–RT шугаман тохируулгын a, b, R²-ыг тайлбарлана."],
  params: [{ k: "n", n: "Үндсэн оролдлого (4 блок)", min: 16, max: 96, step: 4, v: 48 }], pk: ["n"],
  keyN: ["1", "2", "3", "4", "5", "6", "7", "8"], keyA: ["1", "2", "3", "4", "5", "6", "7", "8"],
  plan: rtPlan, sim: rtSim, ok: (T, v) => T.k === 1 || v === T.tgt, iti: () => 0.6, isNone: isNone0, cn: (T) => `${T.k} сонголт`,
  key(e, T) { const d = /^(Digit|Numpad)([1-8])$/.exec(e.code); if (d) return +d[2] - 1; return T?.k === 1 && /^(Space|KeyF|KeyJ)$/.test(e.code) ? 0 : null; },
  help: () => ["Хайрцаг асмагц доорх дугаартай товчийг дар", "1 сонголтод: Space, F, J эсвэл «1»", "Компьютерт гарын 1–8 тоо ажиллана"],
  base(c, W, H, T) { const n = T.k, s = Math.min(96, (W - 160) / 8 - 14), g = s + 16, x0 = W / 2 - (n * g - 16) / 2;
    for (let j = 0; j < n; j++) { rr(c, x0 + j * g, H * 0.62, s, s, 10); c.strokeStyle = "#64748b"; c.lineWidth = 4; c.stroke(); tx(c, j + 1, x0 + j * g + s / 2, H * 0.62 + s + 28, { s: 26, c: MUT, a: "center" }); } },
  draw(c, W, H, V) { const T = V.T; if (V.k !== "stim" || !T) return; const n = T.k, s = Math.min(96, (W - 160) / 8 - 14), g = s + 16, x = W / 2 - (n * g - 16) / 2 + T.tgt * g;
    rr(c, x, H * 0.62, s, s, 10); c.fillStyle = "#f8fafc"; c.fill(); c.beginPath(); c.arc(x + s / 2, H * 0.62 + s / 2, s * 0.22, 0, 7); c.fillStyle = "#0f172a"; c.fill(); },
  an: rtAn,
  plot(A) { X.plotSet(0, A.pts); X.plotSet(1, A.cs.flatMap((q, c) => q.rt.map((v, k) => [c + (k % 7 - 3) * 0.025, v]))); },
  reads: (A) => [["a (тогтмол)", A.f ? ms(A.f.a) : "—"], ["b (налуу)", A.f ? nf(A.f.b, 0) + " мс/бит" : "—"], ["R²", A.f ? nf(A.f.r2, 3) : "—"],
    ["Боловсруулах хурд", A.f && A.f.b > 5 ? nf(1000 / A.f.b, 1) + " бит/с" : "—"], ["Алдаа", pct(A.all.err)]],
  ui: (A) => condTbl(["Сонголт", "n", "Медиан", "Дундаж", "SD", "Алдаа"], A.cs.map((q, c) => [`${2 ** c} (${c} бит)`, q.n, ms(q.med), ms(q.mean), ms(q.sd), pct(q.err)])),
  endLine: (A) => A.f ? `RT = ${nfi(A.f.a)} + ${nfi(A.f.b)}·log₂n мс · R² = ${nf(A.f.r2, 2)}` : "Хүчинтэй өгөгдөл хүрэлцээгүй",
  verdict(A) {
    if (!A.f) return "<b>Блок дууслаа.</b> Хүчинтэй зөв оролдлого 2-оос цөөн нөхцөлд л байсан тул шулуун тохируулах боломжгүй.";
    const lo = A.cs[0], hi = A.cs[3];
    return `<b>Блок дууслаа:</b> RT = ${nfi(A.f.a)} + ${nfi(A.f.b)}·log₂n мс, R² = ${nf(A.f.r2, 3)}.<br>1 сонголтод ${ms(lo.mean)}, 8 сонголтод ${ms(hi.mean)}; алдаа ${pct(A.all.err)}, `
      + `эрт ${A.all.early}, хэтэрсэн ${A.all.slow} оролдлогыг хассан.<br><b>Яагаад:</b> сонголт 2 дахин өсөх бүрт 1 бит тодорхой бус байдал нэмэгдэж, тархи түүнийг ≈ ${nfi(A.f.b)} мс-д `
      + `боловсруулсан — хурд ≈ ${A.f.b > 5 ? nf(1000 / A.f.b, 1) : "—"} бит/с. Сул гишүүн a = ${nfi(A.f.a)} мс нь сонголтоос үл хамаарах мэдрэх, хөдлөх хугацаа.`;
  },
  chart: { x: "log₂n (бит)", y: "RT, мс", type: "scatter", fit: true, xr: [-0.3, 3.3], series: [{ n: "Нөхцлийн дундаж", c: "#0f172a" }, { n: "Оролдлого", c: "#93c5fd" }] },
});
M.rt.model = { plan: rtPlan, sim: rtSim, an: rtAn, RT };

/* ======================= attn — орон зайн анхаарлын дохио [Э] =======================
   Төвийн сум (таамаглах чадвар 80 %) эсвэл саармаг «↔» → дохио–бай завсар (ДБЗ) → бай зүүн/баруун хайрцагт; 10 % «бай гарахгүй» (дарвал худал түгшүүр).
   cond: 0 зөв, 1 саармаг, 2 буруу, 3 байгүй. Загвар: 300 / 330 / 370 мс. */
const AT = { mu: [300, 330, 370], err: [0.02, 0.02, 0.04], fa: 0.06, N: ["Зөв дохио", "Саармаг", "Буруу дохио", "Байгүй"] };
function attnPlan(R, P) {
  const n = P.n, nc = Math.round(n * 0.1), rest = n - nc, nn = Math.round(rest * 0.25), cued = rest - nn, nv = Math.round(cued * 0.8), cs = [];
  for (let j = 0; j < n; j++) cs.push(j < nv ? 0 : j < cued ? 2 : j < cued + nn ? 1 : 3); R.shuffle(cs);
  const tr = (c) => { const side = R.int(0, 1); return { c, side, ctch: c === 3, cue: c === 0 ? side : c === 2 ? 1 - side : -1, seq: [["fix", R.int(500, 900) / 1000], ["cue", P.ctoa / 1000]] }; };
  const out = []; for (let j = 0; j < PRAC; j++) out.push(tr(R.bern(0.8) ? 0 : 2)); cs.forEach((c) => out.push(tr(c))); return out;
}
const attnSim = (T, R) => { const tau = 50; if (T.ctch) return R.bern(AT.fa) ? { rt: 280 + R.exp(120), resp: R.int(0, 1) } : { rt: 0, resp: null };
  return { rt: Math.max(150, AT.mu[T.c] - tau + R.norm(0, 35) + R.exp(tau)), resp: R.bern(AT.err[T.c]) ? 1 - T.side : T.side }; };
function attnAn(res) {
  const cs = [0, 1, 2].map((c) => condStat(res, c)), ct = res.filter((r, j) => j >= PRAC && r[2] === 3), fa = ct.filter((r) => !r[1]).length;
  return { cs, ben: cs[1].mean - cs[0].mean, cost: cs[2].mean - cs[1].mean, fa, nc: ct.length, all: condStat(res, -1, (r) => r[2] !== 3) };
}
M.attn = (X, K, B) => exper(X, K, B, {
  title: "Орон зайн анхаарлын дохионы туршилт",
  goal: "Төвийн сум байг хаана гарахыг 80 %-д зөв заана. Зөв, саармаг, буруу дохионы урвалын хугацааг харьцуулж анхаарлын <b>ашиг</b> (саармаг − зөв) ба <b>зардлыг</b> (буруу − саармаг) хэмжинэ.",
  kit: ["Туршилтын дэлгэц: төвийн цэг, 2 хайрцаг, сум", "Хариултын 2 товч (F — зүүн, J — баруун)", "Хөтчийн цаг", "Загварчилсан оролцогч (seed)"],
  theory: "<p><b>Дохионы парадигм:</b> сум (←, →) байг 80 %-д зөв заана; «↔» нь саармаг. Анхаарал дохионы зүг урьдчилан шилжиж, бай тэнд гарвал хурдан (ашиг), "
    + "эсрэг талд гарвал анхаарлыг салгаж, зөөж, дахин холбох шаардлагатай тул удаан (зардал).</p><p>Дохио–бай завсар (ДБЗ) 100–800 мс. 10 % оролдлогод бай гарахгүй — "
    + "энэ үед дарвал худал түгшүүр (хүлээлтээр хариулах хандлагыг хянана). Загвар: зөв 300, саармаг 330, буруу 370 мс.</p>",
  steps: ["ДБЗ ба оролдлогын тоог тохируулна.", "«Эхлүүлэх» дарж 3 дасгал оролдлого хийнэ.", "Төвийн цэгээс харцаа салгалгүй, бай гарсан талын товчийг дарна; бай гарахгүй бол юу ч дарахгүй.",
    "Блок дуусахад гурван нөхцлийн дундаж RT, ашиг, зардал, худал түгшүүрийг уншина.", "ДБЗ-ийг өөрчилж ашиг, зардал хэрхэн өөрчлөгдөхийг харьцуулна."],
  params: [{ k: "n", n: "Үндсэн оролдлого", min: 40, max: 100, step: 10, v: 60 }, { k: "ctoa", n: "Дохио–бай завсар", u: "мс", min: 100, max: 800, step: 50, v: 300 }], pk: ["n", "ctoa"],
  keyN: ["F", "J"], keyA: ["Зүүн (F)", "Баруун (J)"], icon: "back",
  plan: attnPlan, sim: attnSim, ok: (T, v) => !T.ctch && v === T.side, iti: () => 0.7, isNone: isNone0, cn: (T) => AT.N[T.c],
  key: (e) => (/^(KeyF|ArrowLeft|Digit1|Numpad1)$/.test(e.code) ? 0 : /^(KeyJ|ArrowRight|Digit2|Numpad2)$/.test(e.code) ? 1 : null),
  help: () => ["Төвийн «+» дээр харцаа тогтоо; сум байг 80 %-д зөв заана", "Бай (■) гарсан талын товч: F/← — зүүн, J/→ — баруун", "Бай гарахгүй бол юу ч бүү дар"],
  base(c, W, H) { for (const x of [W * 0.2, W * 0.8]) { rr(c, x - 62, H * 0.46 - 62, 124, 124, 12); c.strokeStyle = "#64748b"; c.lineWidth = 4; c.stroke(); } },
  draw(c, W, H, V) { const T = V.T; if (!T) return; const cue = (s) => tx(c, s, W / 2, H * 0.46, { s: 96, w: 800, c: INK, a: "center" });
    cue(T.cue < 0 ? "↔" : T.cue ? "→" : "←");
    if (V.k === "stim" && !T.ctch) { const x = T.side ? W * 0.8 : W * 0.2; c.fillStyle = "#f8fafc"; c.fillRect(x - 34, H * 0.46 - 34, 68, 68); } },
  an: attnAn,
  plot(A) { X.bars(A.cs.map((q, c) => [AT.N[c], Number.isFinite(q.mean) ? Math.round(q.mean) : 0, ["#16a34a", "#64748b", "#dc2626"][c]])); },
  reads: (A) => [["RT зөв / саармаг / буруу", A.cs.map((q) => (Number.isFinite(q.mean) ? nfi(q.mean) : "—")).join(" / "), "мс"], ["Ашиг (саармаг − зөв)", ms(A.ben)],
    ["Зардал (буруу − саармаг)", ms(A.cost)], ["Алдаа", pct(A.all.err)], ["Худал түгшүүр", A.nc ? `${A.fa} / ${A.nc}` : "—"]],
  ui: (A) => condTbl(["Нөхцөл", "n", "Дундаж", "Медиан", "Алдаа"], A.cs.map((q, c) => [AT.N[c], q.n, ms(q.mean), ms(q.med), pct(q.err)]).concat([["Байгүй", A.nc, "—", "—", A.nc ? pct(A.fa / A.nc) : "—"]])),
  endLine: (A) => `Ашиг ${ms(A.ben)} · зардал ${ms(A.cost)}`,
  verdict: (A, P) => `<b>Блок дууслаа:</b> зөв ${ms(A.cs[0].mean)}, саармаг ${ms(A.cs[1].mean)}, буруу ${ms(A.cs[2].mean)} (ДБЗ ${P.ctoa} мс).<br>`
    + `Ашиг ${ms(A.ben)}, зардал ${ms(A.cost)}; алдаа ${pct(A.all.err)}, худал түгшүүр ${A.fa}/${A.nc}.<br><b>Яагаад:</b> сум байг 80 %-д зөв заасан тул анхаарал `
    + `дохионы зүг урьдчилан шилжсэн — бай тэнд гарахад ${ms(A.ben)} хэмнэж, эсрэг талд гарахад анхаарлыг буцаан зөөхөд ${ms(A.cost)} зарцуулсан.`,
  chart: { x: "Нөхцөл", y: "Дундаж RT, мс", type: "line", series: [{ n: "RT" }] },
});
M.attn.model = { plan: attnPlan, sim: attnSim, an: attnAn, AT };

/* ======================= mem — богино хугацааны ойн хайлт, цифрийн зай [Э] =======================
   Хайлт: 2/4/6 цифр (1 с/цифр, давтагдахгүй) → 1.5 с завсар → сорил: багцад байсан уу (тийм/үгүй 50/50). RT = 400 + 38·хэмжээ (+30 «үгүй»).
   cond = хэмжээ (тийм) эсвэл 10 + хэмжээ (үгүй). Цифрийн зай: урт 3–9 (тус бүр 2 удаа) → 0–9 товчоор дарааллыг оруулна; cond = урт. */
const MEM = { b: 38, a: 400, no: 30 };
function memPlan(R, P) {
  const out = [], perm = () => R.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  if (P.task === "span") {
    const tr = (L) => { const d = perm().slice(0, L); return { c: L, L, d, seq: [["fix", R.int(500, 900) / 1000], ...d.map((v, k) => ["d", 1, k]), ["gap", 1]] }; };
    for (let j = 0; j < PRAC; j++) out.push(tr(3)); for (let L = 3; L <= 9; L++) for (let r = 0; r < 2; r++) out.push(tr(L)); return out;
  }
  const m = Math.max(1, Math.round(P.n / 6)), cs = []; for (const z of [2, 4, 6]) for (let k = 0; k < m; k++) { cs.push(z); cs.push(10 + z); } R.shuffle(cs);
  const tr = (c) => { const z = c % 10, yes = c < 10, p = perm(), d = p.slice(0, z); return { c, z, yes, d, probe: yes ? d[R.int(0, z - 1)] : p[z + R.int(0, 9 - z)],
    seq: [["fix", R.int(500, 900) / 1000], ...d.map((v, k) => ["d", 1, k]), ["gap", 1.5]] }; };
  for (let j = 0; j < PRAC; j++) out.push(tr(R.pick([2, 4, 12, 14]))); cs.forEach((c) => out.push(tr(c))); return out;
}
function memSim(T, R) {
  if (T.L) { const span = 6.2 + R.fork("span").norm(0, 0.15), ok = R.bern(1 / (1 + Math.exp(1.7 * (T.L - span - 0.4)))); const resp = T.d.slice(); if (!ok) { const k = R.int(0, T.L - 2); [resp[k],
    resp[k + 1]] = [resp[k + 1], resp[k]]; }
    return { rt: 900 + 420 * T.L + R.norm(0, 250), resp }; }
  const tau = 70; return { rt: Math.max(200, MEM.a + MEM.b * T.z + (T.yes ? 0 : MEM.no) - tau + R.norm(0, 45) + R.exp(tau)), resp: R.bern(0.02 + 0.01 * T.z) ? (T.yes ? 1 : 0) : (T.yes ? 0 : 1) };
}
function memAn(res, plan, P) {
  if (P.task === "span") {
    const by = []; for (let L = 3; L <= 9; L++) { const t = res.filter((r, j) => j >= PRAC && r[2] === L); by.push({ L, n: t.length, k: t.filter((r) => r[1]).length }); }
    let span = 0; for (const q of by) { if (q.n && q.k) span = q.L; else if (q.n) break; } const tot = by.reduce((s, q) => s + q.n, 0), okN = by.reduce((s, q) => s + q.k, 0);
    return { span: true, by, sp: span, acc: tot ? okN / tot : NaN, tot };
  }
  const cs = [2, 4, 6].map((z) => condStat(res, 0, (r) => r[2] % 10 === z)), yes = [2, 4, 6].map((z) => condStat(res, 0, (r) => r[2] === z)), no = [2, 4, 6].map((z) => condStat(res, 0, (r) => r[2] === 10 + z));
  const fit = (q) => lfit(q.map((s, k) => [2 + 2 * k, s.mean]).filter((p) => Number.isFinite(p[1]))), all = condStat(res, -1, () => true);
  return { cs, yes, no, f: fit(cs), fy: fit(yes), fn: fit(no), acc: Number.isFinite(all.err) ? 1 - all.err : NaN, all };
}
M.mem = (X, K, B) => exper(X, K, B, {
  title: "Богино хугацааны ойн хайлт",
  goal: "2, 4 эсвэл 6 цифр цээжилсний дараа сорил цифр багцад байсан эсэхийг хариулна. Багцын хэмжээ нэгээр өсөхөд урвалын хугацаа хэдэн мс-ээр уртсахыг (<b>хайлтын налуу</b>) хэмжинэ; хүсвэл цифрийн зайг тодорхойлно.",
  kit: ["Туршилтын дэлгэц (цифр 1 с тутам)", "Тийм/Үгүй товч, 0–9 цифрийн товч", "Хөтчийн цаг", "Загварчилсан оролцогч (seed)"],
  theory: "<p><b>Ойн хайлт:</b> RT = a + b·хэмжээ. Налуу b ≈ 35–40 мс/цифр — ой дахь зүйл бүрийг цувааг дараалан харьцуулдаг. «Тийм» ба «үгүй» хариултын налуу "
    + "ижил байвал хайлт <b>бүрэн</b> (тохирохыг олсон ч зогсолгүй бүгдийг шалгана); тийм хариултынх хагас байвал өөрөө зогсдог хайлт.</p>"
    + "<p><b>Цифрийн зай:</b> урт 3–9 дарааллыг тус бүр 2 удаа; хоёулаа буруу болтол хамгийн урт зөв давтсан дараалал = зай (ихэнх хүнд 7 ± 2).</p>",
  steps: ["Даалгаврыг сонгоно: ойн хайлт эсвэл цифрийн зай.", "«Эхлүүлэх» дарж 3 дасгал оролдлого хийнэ.", "Цифрүүдийг цээжилж, сорилд «Тийм» (F) эсвэл «Үгүй» (J) дарна; зайн даалгаварт дарааллыг 0–9 товчоор оруулна.",
    "Блок дуусахад багцын хэмжээ бүрийн дундаж RT, налуу, нарийвчлалыг уншина.", "Тийм ба үгүй хариултын налууг харьцуулж хайлтын төрлийг тодорхойлно."],
  params: [{ k: "task", n: "Даалгавар", opts: [["search", "Ойн хайлт (2/4/6)"], ["span", "Цифрийн зай (3–9)"]], v: "search" }, { k: "n", n: "Үндсэн оролдлого (хайлт)", min: 24, max: 96, step: 6, v: 48 }],
  pk: ["task", "n"],
  keyN: ["Т", "Ү", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9"], keyA: ["Тийм (F)", "Үгүй (J)", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9"], icon: "check",
  get multi() { return this._span; }, _span: false,
  names(X2) { this._span = X2.p.task === "span"; X2.chartCfg(this._span ? { x: "Дарааллын урт", y: "Зөв, %" } : { x: "Багцын хэмжээ (цифр)", y: "RT, мс" }); },
  valid: (T, v) => (T.L ? v >= 2 : v <= 1),
  plan: memPlan, sim: (T, R) => { const r = memSim(T, R); if (Array.isArray(r.resp)) r.resp = r.resp.map((v) => v + 2); return r; },
  ok: (T, v) => T.L ? Array.isArray(v) && v.length === T.L && v.every((q, k) => q - 2 === T.d[k]) : v === (T.yes ? 0 : 1),
  lim: (T) => (T.L ? 3 + 1.5 * T.L : SLOW / 1000), iti: () => 0.8, isNone: (r, T) => r[0] > (T?.L ? 1000 * (3 + 1.5 * T.L) : SLOW),
  cn: (T) => (T.L ? `зай ${T.L}` : `${T.z} цифр · ${T.yes ? "тийм" : "үгүй"}`),
  key(e, T) { const d = /^(Digit|Numpad)([0-9])$/.exec(e.code); if (T?.L) return d ? +d[2] + 2 : null; return /^(KeyF|ArrowLeft)$/.test(e.code) ? 0 : /^(KeyJ|ArrowRight)$/.test(e.code) ? 1 : null; },
  help: (P) => P.task === "span" ? ["Цифрүүд 1 с тутам гарна — дарааллаар нь цээжил", "Дараа нь 0–9 товчоор ижил дарааллаар оруул", "Урт 3-аас 9 хүртэл өснө"]
    : ["2, 4 эсвэл 6 цифр 1 с тутам гарна — цээжил", "Сорил цифр багцад байсан бол «Тийм» (F), үгүй бол «Үгүй» (J)", "Аль болох хурдан, зөв хариул"],
  draw(c, W, H, V) { const T = V.T; if (!T) return; const big = (s, o) => tx(c, s, W / 2, H * 0.44, Object.assign({ s: 170, w: 800, c: INK, a: "center" }, o));
    if (V.k === "d") big(T.d[V.a]); else if (V.k === "gap") big("…", { c: MUT });
    else if (T.L) { const n = T.L, g = Math.min(96, (W - 120) / n), x0 = W / 2 - n * g / 2; tx(c, "Дарааллыг оруул", W / 2, H * 0.2, { s: 36, c: MUT, a: "center" });
      for (let k = 0; k < n; k++) { rr(c, x0 + k * g + 6, H * 0.4, g - 12, g - 12, 8); c.strokeStyle = "#64748b"; c.lineWidth = 3; c.stroke(); if (V.keys[k] != null) tx(c, V.keys[k] - 2, x0 + k * g + g / 2,
        H * 0.4 + (g - 12) / 2, { s: g * 0.55, w: 800, c: INK, a: "center" }); } }
    else { big(T.probe); tx(c, "Багцад байсан уу?  Тийм (F) · Үгүй (J)", W / 2, H * 0.74, { s: 32, c: MUT, a: "center" }); } },
  an: memAn,
  plot(A) { if (A.span) { X.plotSet(0, []); X.plotSet(1, []); X.bars(A.by.map((q) => [`${q.L}`, q.n ? Math.round(100 * q.k / q.n) : 0, q.k ? "#16a34a" : "#94a3b8"])); return; }
    X.bars(null); X.plotSet(0, A.cs.map((q, k) => [2 + 2 * k, q.mean]).filter((p) => Number.isFinite(p[1]))); X.plotSet(1, A.cs.flatMap((q, k) => q.rt.map((v, i) => [2 + 2 * k + (i % 7 - 3) * 0.05, v]))); },
  reads: (A) => A.span ? [["Цифрийн зай", A.sp ? `${A.sp}` : "—"], ["Нарийвчлал", pct(A.acc)], ["Үндсэн оролдлого", `${A.tot}`]]
    : [["Налуу b", A.f ? nf(A.f.b, 1) + " мс/цифр" : "—"], ["Огтлолцол a", A.f ? ms(A.f.a) : "—"], ["Налуу тийм / үгүй", `${A.fy ? nf(A.fy.b, 0) : "—"} / ${A.fn ? nf(A.fn.b, 0) : "—"}`, "мс"],
      ["Нарийвчлал", pct(A.acc)], ["R²", A.f ? nf(A.f.r2, 3) : "—"]],
  ui: (A) => A.span ? condTbl(["Урт", "Оролдлого", "Зөв"], A.by.map((q) => [q.L, q.n, q.n ? `${q.k} / ${q.n}` : "—"]))
    : condTbl(["Хэмжээ", "Дундаж", "Тийм", "Үгүй", "Алдаа"], A.cs.map((q, k) => [2 + 2 * k, ms(q.mean), ms(A.yes[k].mean), ms(A.no[k].mean), pct(q.err)])),
  endLine: (A) => A.span ? `Цифрийн зай: ${A.sp || "—"}` : A.f ? `RT = ${nfi(A.f.a)} + ${nf(A.f.b, 1)}·хэмжээ мс` : "Хүчинтэй өгөгдөл хүрэлцээгүй",
  verdict(A) {
    if (A.span) return `<b>Цифрийн зай: ${A.sp || "—"}.</b> Нарийвчлал ${pct(A.acc)} (${A.tot} оролдлого).<br><b>Яагаад:</b> дарааллын урт ${A.sp ? A.sp + 1 : 4}-ээс давахад зүйлсийг `
      + "ажлын ойд давтан хадгалах (дотроо давтах) багтаамж хүрэлцэхээ больж, дараалал солигдох алдаа гарсан.";
    if (!A.f) return "<b>Блок дууслаа.</b> Хүчинтэй зөв оролдлого хүрэлцээгүй тул налуу тооцох боломжгүй.";
    const d = A.fy && A.fn ? Math.abs(A.fy.b - A.fn.b) : NaN;
    return `<b>Блок дууслаа:</b> RT = ${nfi(A.f.a)} + ${nf(A.f.b, 1)}·хэмжээ мс, нарийвчлал ${pct(A.acc)}.<br>Налуу «тийм» ${A.fy ? nf(A.fy.b, 1) : "—"}, «үгүй» ${A.fn ? nf(A.fn.b, 1) : "—"} мс/цифр.<br>`
      + `<b>Яагаад:</b> багцад нэг цифр нэмэгдэх бүрт ойд дахин нэг харьцуулалт хийж ${nf(A.f.b, 0)} мс зарцуулсан; ${d < 15 ? "тийм ба үгүй хариултын налуу ойролцоо тул хайлт бүрэн (зогсолтгүй) байна."
        : "налуунууд ялгаатай — оролдлого цөөн эсвэл хайлт зарим үед эрт зогссон байж болно."}`;
  },
  chart: { x: "Багцын хэмжээ (цифр)", y: "RT, мс", type: "scatter", fit: true, xr: [1.5, 6.5], series: [{ n: "Дундаж (зөв)", c: "#0f172a" }, { n: "Оролдлого", c: "#93c5fd" }] },
});
M.mem.model = { plan: memPlan, sim: memSim, an: memAn, MEM };

/* ======================= stroop — өнгө–үгийн зөрчил [Э] =======================
   Өнгөний хувилбар: УЛААН, НОГООН, ЦЭНХЭР, ШАР — бэхийн өнгөөр; саармаг = ХХХХ. БАЙРЛАЛЫН хувилбар (өнгө ялгахад бэрхшээлтэй хэрэглэгчид): ДЭЭД, ДООД,
   ЗҮҮН, БАРУУН үг дэлгэцийн дээд/доод/зүүн/баруун талд — хариу нь байрлал. cond: 0 нийцтэй, 1 саармаг, 2 нийцгүй.
   Загвар (өнгө нэрлэх): 620 / 650 / 740 мс, алдаа 2/3/7 %, нийцгүйн дараах нийцгүй −25 мс; саатал нийцтэйн хувиар 0.85–1.15 дахин. */
const SW = { w: ["УЛААН", "НОГООН", "ЦЭНХЭР", "ШАР"], ink: ["#ef4444", "#22c55e", "#3b82f6", "#facc15"], pos: ["ДЭЭД", "ДООД", "ЗҮҮН", "БАРУУН"], N: ["Нийцтэй", "Саармаг", "Нийцгүй"],
  ac: ["Улаан (У)", "Ногоон (Н)", "Цэнхэр (Ц)", "Шар (Ш)"], ap: ["Дээд (↑)", "Доод (↓)", "Зүүн (←)", "Баруун (→)"] };
function stroopPlan(R, P) {
  const n = P.n, nn = Math.round(n / 4), rest = n - nn, nc = Math.round(rest * P.prop / 100), cs = []; for (let j = 0; j < n; j++) cs.push(j < nc ? 0 : j < rest ? 2 : 1); R.shuffle(cs);
  const word = P.task === "word", tr = (c) => { const k = R.int(0, 3), w = c === 0 ? k : c === 2 ? (k + 1 + R.int(0, 2)) % 4 : -1;
    // үг уншихад «саармаг» = үг саармаг (цагаан) бэхээр / байрлалд — төвд
    const T = word ? { c, w: c === 1 ? k : w, k: c === 1 ? -1 : k } : { c, w, k }; T.ans = word ? T.w : T.k; T.seq = [["fix", R.int(500, 900) / 1000]]; return T; };
  const out = []; for (let j = 0; j < PRAC; j++) out.push(tr(j % 3)); cs.forEach((c) => out.push(tr(c))); return out;
}
function stroopSim(T, R, prev, P) {
  const word = P.task === "word", pos = P.var === "pos", base = word ? [520, 525, 545] : pos ? [560, 585, 650] : [620, 650, 740], g = word ? 1 : 0.7 + 0.6 * P.prop / 100;
  let mu = T.c === 2 ? base[0] + (base[2] - base[0]) * g : base[T.c]; if (T.c === 2 && prev?.c === 2) mu -= word ? 5 : 25;
  const tau = 70, pe = (word ? [0.01, 0.01, 0.02] : [0.02, 0.03, 0.07])[T.c], wrong = T.c === 2 ? (word ? T.k : T.w) : (T.ans + 1 + R.int(0, 2)) % 4;
  return { rt: Math.max(250, mu - tau + R.norm(0, 55) + R.exp(tau)), resp: R.bern(pe) ? wrong : T.ans };
}
function stroopAn(res, plan) {
  const cs = [0, 1, 2].map((c) => condStat(res, c)), seqI = (pc) => condStat(res, 2, (r, j) => r[2] === 2 && plan[j - 1]?.c === pc);
  const ii = seqI(2), ci = seqI(0);
  return { cs, inter: cs[2].mean - cs[0].mean, fac: cs[1].mean - cs[0].mean, seq: ii.mean - ci.mean, ii, ci, all: condStat(res, -1, () => true) };
}
M.stroop = (X, K, B) => exper(X, K, B, {
  title: "Өнгө–үгийн зөрчлийн (Струпын) туршилт",
  goal: "Үгийн <b>бэхийн өнгийг</b> (эсвэл БАЙРЛАЛЫН хувилбарт — үгийн <b>байрлалыг</b>) нэрлэнэ. Үгийн утга хариутай зөрчилдөхөд урвалын хугацаа хэр уртсахыг (саатал = нийцгүй − нийцтэй) хэмжинэ.",
  kit: ["Туршилтын дэлгэц (өнгөт үг эсвэл байрлалын үг)", "4 хариултын товч (У, Н, Ц, Ш эсвэл ↑ ↓ ← →)", "Хөтчийн цаг", "Загварчилсан оролцогч (seed)"],
  theory: "<p><b>Струпын нөлөө:</b> унших нь автомат процесс тул үгийн утга өнгө нэрлэхэд саад болно: саатал = RT<sub>нийцгүй</sub> − RT<sub>нийцтэй</sub> "
    + "(≈ 100 мс), хөнгөвчлөл = RT<sub>саармаг</sub> − RT<sub>нийцтэй</sub>. Үг уншихад өнгө бараг саад болохгүй (урвуу Струп бага).</p>"
    + "<p><b>Дарааллын нөлөө:</b> нийцгүй оролдлогын дараа хяналт чангарч дараагийн нийцгүйд саатал багасна (≈ 25 мс). Нийцтэй оролдлого олон байх тусам "
    + "хяналт сулрах тул саатал өснө.</p><p><b>Байрлалын хувилбар</b> нь өнгө ялгахад бэрхшээлтэй хэрэглэгчид зориулсан: ДЭЭД, ДООД, ЗҮҮН, БАРУУН үг "
    + "дэлгэцийн аль нэг талд гарч, байрлал ба үгийн утга зөрчилдөнө — мэдээллийг өнгөөр биш байрлалаар ялгана.</p>",
  steps: ["Хувилбар (өнгө / байрлал), даалгавар, нийцтэй оролдлогын хувь, завсрыг сонгоно.", "«Эхлүүлэх» дарж 3 дасгал оролдлого хийнэ.",
    "Бэхийн өнгө (эсвэл байрлал)-ыг 4 товчоор аль болох хурдан, зөв хариулна.", "Блок дуусахад гурван нөхцлийн RT, алдаа, саатал, хөнгөвчлөлийг уншина.",
    "Нийцтэйн хувь эсвэл даалгаврыг (үг унших) өөрчилж саатлыг харьцуулна."],
  params: [{ k: "var", n: "Хувилбар", opts: [["color", "Өнгө"], ["pos", "Байрлал (өнгөгүй)"]], v: "color" }, { k: "task", n: "Даалгавар", opts: [["color", "Өнгө / байрлал нэрлэх"], ["word", "Үг унших"]], v: "color" },
    { k: "prop", n: "Нийцтэй оролдлого", opts: [[25, "25 %"], [50, "50 %"], [75, "75 %"]], v: 50 }, { k: "n", n: "Үндсэн оролдлого", min: 24, max: 96, step: 12, v: 48 },
    { k: "iti", n: "Оролдлого хоорондын завсар", u: "мс", min: 300, max: 1500, step: 100, v: 700 }], pk: ["var", "task", "prop", "n"],
  keyN: ["1", "2", "3", "4"], keyA: SW.ac, icon: "tag",
  names(X2) { const L = X2.p.var === "pos" ? SW.ap : SW.ac; L.forEach((n, j) => X2.act("r" + j, { n })); },
  plan: stroopPlan, sim: stroopSim, ok: (T, v) => v === T.ans, iti: (P) => P.iti / 1000, isNone: isNone0, cn: (T) => SW.N[T.c],
  key(e, T, P) { const d = /^(Digit|Numpad)([1-4])$/.exec(e.code); if (d) return +d[2] - 1;
    if (P.var === "pos") { const a = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(e.key); return a >= 0 ? a : null; } const q = "унцш".indexOf((e.key || "").toLowerCase()); return q >= 0 ? q : null; },
  help: (P) => P.var === "pos" ? [P.task === "word" ? "Үгийн УТГЫГ хариул (байрлалыг үл тоо)" : "Үг дэлгэцийн аль талд гарсныг хариул (үгийг үл тоо)", "↑ дээд · ↓ доод · ← зүүн · → баруун (эсвэл 1–4)",
    "Өнгө ашиглахгүй хувилбар"]
    : [P.task === "word" ? "Үгийг УНШ (бэхийн өнгийг үл тоо)" : "Бэхийн ӨНГИЙГ нэрлэ (үгийг үл тоо)", "У — улаан · Н — ногоон · Ц — цэнхэр · Ш — шар (эсвэл 1–4)", "Аль болох хурдан, зөв"],
  draw(c, W, H, V, P) { const T = V.T; if (!T || V.k !== "stim") return;
    if (P.var === "pos") { const at = [[W / 2, H * 0.17], [W / 2, H * 0.78], [W * 0.17, H * 0.47], [W * 0.83, H * 0.47]], p = T.k < 0 ? [W / 2, H * 0.47] : at[T.k];
      tx(c, T.w < 0 ? "ХХХХ" : SW.pos[T.w], p[0], p[1], { s: 84, w: 800, c: INK, a: "center", max: W * 0.3 }); return; }
    tx(c, T.w < 0 ? "ХХХХ" : SW.w[T.w], W / 2, H * 0.46, { s: 120, w: 800, c: T.k < 0 ? INK : SW.ink[T.k], a: "center", max: W - 80 }); },
  an: stroopAn,
  plot(A) { X.bars(A.cs.map((q, c) => [SW.N[c], Number.isFinite(q.mean) ? Math.round(q.mean) : 0, ["#16a34a", "#64748b", "#dc2626"][c]])); },
  reads: (A) => [["RT нийцтэй / саармаг / нийцгүй", A.cs.map((q) => (Number.isFinite(q.mean) ? nfi(q.mean) : "—")).join(" / "), "мс"], ["Саатал (нийцгүй − нийцтэй)", ms(A.inter)],
    ["Хөнгөвчлөл (саармаг − нийцтэй)", ms(A.fac)], ["Дарааллын нөлөө", ms(A.seq)], ["Алдаа нийцгүй", pct(A.cs[2].err)]],
  ui: (A) => condTbl(["Нөхцөл", "n", "Дундаж", "Медиан", "Алдаа"], A.cs.map((q, c) => [SW.N[c], q.n, ms(q.mean), ms(q.med), pct(q.err)]))
    + `<p style="margin:4px 0;font-size:13px">Нийцгүйн өмнө нийцгүй: ${ms(A.ii.mean)} (n = ${A.ii.rt.length}); өмнө нийцтэй: ${ms(A.ci.mean)} (n = ${A.ci.rt.length}).</p>`,
  endLine: (A) => `Саатал ${ms(A.inter)} · хөнгөвчлөл ${ms(A.fac)}`,
  verdict: (A, P) => `<b>Блок дууслаа:</b> нийцтэй ${ms(A.cs[0].mean)}, саармаг ${ms(A.cs[1].mean)}, нийцгүй ${ms(A.cs[2].mean)}; алдаа нийцгүйд ${pct(A.cs[2].err)}.<br>`
    + `Саатал ${ms(A.inter)}, хөнгөвчлөл ${ms(A.fac)}, нийцгүйн дараах нийцгүй ${ms(A.seq)}.<br><b>Яагаад:</b> ${P.task === "word" ? "уншихад өнгө/байрлал бараг саад болоогүй — "
      + "унших нь илүү автомат процесс тул эсрэг чиглэлийн зөрчил бага." : `үгийн утга ${P.var === "pos" ? "байрлал" : "өнгө"} нэрлэхээс өмнө автоматаар идэвхжиж, нийцгүй үед `
      + `хариултын өрсөлдөөнийг шийдвэрлэхэд ${ms(A.inter)} нэмэгдсэн; нийцтэй ${P.prop} % үед хяналт ${P.prop > 50 ? "сул" : P.prop < 50 ? "чанга" : "дунд"} байв.`}`,
  chart: { x: "Нөхцөл", y: "Дундаж RT, мс", type: "line", series: [{ n: "RT" }] },
});
M.stroop.model = { plan: stroopPlan, sim: stroopSim, an: stroopAn, SW };

/* ======================= design — судалгааны загвар, түүврийн хэмжээ [Ш/О] =======================
   n/бүлэг = 2·(z_(α/2) + z_β)²/d_эфф² (st.nFor): бүлэг доторх d_эфф = d/√(1 − ρ), холимог (бүлэг хоорондын гол нөлөө, 2 түвшний дундаж) d/√((1 + ρ)/2); ρ = 0.5.
   Урих = N / (дуусгах хувь · шалгуур давах хувь). Загварчлал: завсардалт (хугацаа, урамшуулал), хайхрамжгүй 5–15 % (seed; шалгуур бүр 50 %-ийг барина),
   дарааллын нөлөө байрлал бүрд +0.2 SD (тэнцвэржүүлээгүй бол нөхцлийн нөлөөтэй холилдоно) → ажигласан d, p; 200 давталтын эмпирик чадал. */
const DZ = { rho: 0.5, pos: 0.2, reps: 200, cap: 60000, L: ["А", "Б", "В", "Г"] };
// хөнгөн t (давталтад st.tTest-ийн завсрын tInv-ийг тооцохгүй): Уэлч эсвэл хосолсон → {t, df, diff, se, p}
function tFast(a, b, paired) {
  const n1 = a.length, n2 = b.length; if (n1 < 2 || n2 < 2) return { t: 0, df: 1, diff: 0, se: 0, p: 1 }; let t, df, diff, se;
  if (paired) { const d = a.map((v, i) => v - b[i]), m = st.mean(d), sd = st.sd(d); diff = m; se = sd / Math.sqrt(n1); t = se > 0 ? m / se : 0; df = n1 - 1; }
  else { const va = st.var(a) / n1, vb = st.var(b) / n2; se = Math.sqrt(va + vb); diff = st.mean(a) - st.mean(b); t = se > 0 ? diff / se : 0; df = se > 0 ? (va + vb) ** 2 / (va * va / (n1 - 1) + vb * vb / (n2 - 1)) : 1;
    }
  return { t, df, diff, se, p: clamp(2 * (1 - st.tCdf(Math.abs(t), df)), 0, 1) };
}
const dzOrders = (k, cb) => { if (cb === "none") return [[...Array(k).keys()]]; if (cb === "latin") return [...Array(k).keys()].map((r) => [...Array(k).keys()].map((j) => (r + j) % k));
  const out = [], perm = (a, m) => { if (!a.length) { out.push(m); return; } a.forEach((v, i) => perm(a.filter((_, j) => j !== i), [...m, v])); }; perm([...Array(k).keys()], []); return out; };
function dzPlan(P, seed) {
  const k = P.dz === "mixed" ? 2 : P.k, de = P.dz === "within" ? P.d / Math.sqrt(1 - DZ.rho) : P.dz === "mixed" ? P.d / Math.sqrt((1 + DZ.rho) / 2) : P.d;
  const n = st.nFor(de, P.pow, P.alpha), N = P.dz === "within" ? n : P.dz === "mixed" ? 2 * n : k * n, q = 0.05 + 0.1 * rx(hash(seed, "care"))();
  const drop = clamp((0.04 + 0.012 * Math.max(0, P.dur - 10)) * [1, 0.7, 0.45][P.inc], 0.01, 0.6), pass = (1 - q) * 0.98 ** P.chk + q * 0.5 ** P.chk;
  return { k, de, n, N, q, drop, pass, inv: Math.ceil(N / ((1 - drop) * pass)) };
}
function dzStudy(P, A, R, o = {}) {
  const k = A.k, G = P.dz === "within" ? 1 : P.dz === "mixed" ? 2 : k, drop = o.drop ?? A.drop, q = o.q ?? A.q, att = o.att ?? 0.98, inv = o.inv ?? A.inv, rh = DZ.rho, ords = dzOrders(k, P.cb), su = Math.sqrt(rh),
    se = Math.sqrt(1 - rh);
  const fl = { inv, drop: 0, out: 0, care: 0, done: 0, list: [] }, grp = Array.from({ length: G }, () => []), pairs = []; let blk = [];
  const mu = (c) => (c === 1 ? P.d : c >= 2 ? P.d / 2 : 0);
  for (let i = 0; i < inv; i++) {
    const dr = R.bern(drop), care = R.bern(q); let ps = true; if (!dr) for (let c = 0; c < P.chk; c++) if (!R.bern(care ? 0.5 : att)) ps = false;
    const g = G === 1 ? 0 : P.alloc === "block" ? (blk.length ? blk : (blk = R.shuffle([...Array(G).keys()]))).pop() : R.int(0, G - 1);
    if (fl.list.length < 40) fl.list.push([dr ? 1 : 0, ps ? 0 : 1, care ? 1 : 0, g]);
    if (dr) { fl.drop++; continue; } if (!ps) { fl.out++; continue; } fl.done++; if (care) fl.care++;
    const u = R.norm(0, su), ord = ords[(fl.done - 1) % ords.length], y = (c, pos, b = 0) => (care ? R.norm(0, 1) : u + b + mu(c) + DZ.pos * pos + R.norm(0, se));
    if (P.dz === "between") grp[g].push(y(g, 0));
    else if (P.dz === "within") { const v = []; ord.forEach((c, pos) => { v[c] = y(c, pos); }); pairs.push(v); }
    else { const v = []; ord.forEach((c, pos) => { v[c] = y(c, pos, g ? P.d : 0); }); grp[g].push((v[0] + v[1]) / 2); }
  }
  const w = P.dz === "within", a = w ? pairs.map((v) => v[1]) : grp[1], b = w ? pairs.map((v) => v[0]) : grp[0], t = tFast(a, b, w);
  const dObs = t.diff / (Math.sqrt((st.var(a) + st.var(b)) / 2) || 1) * (P.dz === "mixed" ? Math.sqrt((1 + rh) / 2) : 1);
  return { p: t.p, t: t.t, df: t.df, dObs, fl };
}
function dzPower(P, A, seed, o = {}) { const reps = clamp(Math.floor(DZ.cap / Math.max(1, o.inv ?? A.inv)), 20, DZ.reps); let hit = 0; const ds = [];
  for (let r = 1; r <= reps; r++) { const s = dzStudy(P, A, rx(hash(seed, "rep", r)), o); if (s.p < P.alpha) hit++; ds.push(s.dObs); } return { pw: hit / reps, reps, ds, dm: st.mean(ds) }; }
M.design = (X, K, B) => {
  let S = { seed: 1, t: 0, run: 0 }, A = null, E = null, ek = "", stu = null;
  const TA = 9, P = () => X.p, ran = () => S.t > 0, dzN = { between: "хоорондын", within: "доторх", mixed: "холимог" };
  const calc = () => { A = dzPlan(P(), S.seed); if (!ran()) { E = null; stu = null; ek = ""; return; } const k = S.seed + JSON.stringify(P());
    if (ek !== k) { ek = k; stu = dzStudy(P(), A, rx(hash(S.seed, "study"))); E = dzPower(P(), A, S.seed); } };
  // 3D: урсгалын зангилаа, оролцогчдын цэг (завсардсан, хасагдсан бүс), төлөвлөгөөний самбар
  K.put(K.plate(16, 7.2, "#d5dce6"), 0, 0, 0);
  const NX = { inv: -6.4, con: -4.2, al: -1.9, c: 1.4, db: 4.8 }, cz = (j) => (j - 1.5) * 1.15 + 1.35, CC = ["#2563eb", "#f97316", "#16a34a", "#e11d48"];
  const NG = B.nodes([{ id: "inv", n: "Урилга", at: [NX.inv, 1.35], c: "#64748b" }, { id: "con", n: "Зөвшөөрөл", at: [NX.con, 1.35], c: "#7c3aed" }, { id: "al", n: "Хуваарилалт", at: [NX.al, 1.35], c: "#0891b2" },
    ...[0, 1, 2, 3].map((j) => ({ id: "c" + j, n: "Нөхцөл " + DZ.L[j], at: [NX.c, cz(j)], c: CC[j] })), { id: "db", n: "Тайлбарлан ярилцах", at: [NX.db, 1.35], c: "#15803d" }],
    [["inv", "con"], ["con", "al"], ...[0, 1, 2, 3].flatMap((j) => [["al", "c" + j], ["c" + j, "db"]])]);
  const crowd = B.crowd(40, { palette: ["#1e293b", "#dc2626", "#d97706", ...CC, "#15803d"], s: 0.7, v: 3.2 }), g10 = KIT.gate(10);
  K.put(B.zone(2, 0.9, "#fecaca", "Завсардсан"), NX.con, 0.13, 3.05); K.put(B.zone(2, 0.9, "#fde68a", "Хасагдсан"), NX.al, 0.13, 3.05);
  const D = B.dash({ w: 13.2, h: 4.9, at: [0, 0, -2.75], y: 0.22, cols: 3, rows: 2, title: "Судалгааны төлөвлөгөө" });
  const pc = (n) => st.power2(A.de, n, P().alpha), curve = (m) => { const n1 = Math.max(8, Math.ceil(A.n * 2.2)), pts = []; for (let i = 0; i <= m; i++) { const n = 2 + (n1 - 2) * i / m; pts.push([+n.toFixed(1),
    pc(n)]); } return pts; };
  D.tile(0, 0, 2, 1, (c, x, y, w, h) => B.draw.lines(c, x, y, w, h, [{ pts: curve(40), c: "#2563eb", n: "аналитик" }, ...(E ? [{ pts: [[A.n, E.pw]], c: "#e11d48", line: false, dots: 9, n: "эмпирик" }] : [])],
    { yr: [0, 1], xl: "n / бүлэг", lines: [{ y: P().pow, n: "зорилт" }, { x: A.n, c: "#64748b" }], s: 19 }), "Чадал ба түүврийн хэмжээ");
  D.tile(2, 0, 1, 1, (c, x, y, w, h) => B.draw.tablex(c, x, y, w, h, { cols: ["Үзүүлэлт", "Утга"], rows: [["n / бүлэг", nfi(A.n)], ["Нийт N", nfi(A.N)], ["Урих", nfi(A.inv)],
    ["Дуусгах", pct(1 - A.drop, 0)], ["Шалгуур давах", pct(A.pass, 0)]] }, { s: 20 }), "Тооцоо");
  D.tile(0, 1, 1, 1, (c, x, y, w, h) => { const f = stu?.fl; B.draw.funnel(c, x, y, w, h, f ? [["Урьсан", f.inv], ["Дуусгасан", f.inv - f.drop], ["Шинжилгээнд", f.done]] : [["Урих", A.inv], ["Шаардлагатай", A.N]],
    { s: 19 }); }, "Оролцогчийн урсгал");
  D.tile(1, 1, 1, 1, (c, x, y, w, h) => { if (!E) { tx(c, "«Загварчлах» дарна уу", x + w / 2, y + h / 2, { s: 22, a: "center", c: "#64748b" }); return; } B.draw.hist(c, x, y, w, h, E.ds, { bins: 14, s: 18 }); },
    "Ажигласан d (давталт)");
  D.tile(2, 1, 1, 1, (c, x, y, w, h) => B.draw.kpi(c, x, y, w, h, { n: "Эмпирик чадал", v: E ? pct(E.pw, 0) : "—", light: E ? (E.pw >= P().pow - 0.05 ? "ok" : "warn") : null }), "Үр дүн");
  function flow(snap) {
    const p = P(), k = A.k, live = p.dz === "within" ? 1 : p.dz === "mixed" ? 2 : k, w = p.dz === "within";
    for (let j = 0; j < 4; j++) NG.set("c" + j, { h: j < k ? 0.45 : 0.04 }); NG.state("con", p.consent ? "idle" : "bad");
    const L = stu?.fl.list || []; if (!ran()) { crowd.clear(); return; }
    L.forEach((q, i) => {
      const t = S.t - i * 0.12, dz = ((i % 5) - 2) * 0.13; if (t < 0) { crowd.hide(i); return; }
      let x = NX.inv, z = 1.35 + dz, ci = 0; const stp = w ? Math.min(k - 1, Math.floor((t - 2.6) / 0.6)) : q[3] % live;
      if (t > 0.8) x = NX.con; if (t > 1.6) { if (q[0]) { z = 3.05 + dz * 0.5; ci = 1; } else x = NX.al; }
      if (t > 2.6 && !q[0]) { if (q[1]) { z = 3.05 + dz * 0.5; ci = 2; } else { x = NX.c; z = cz(stp) + dz; ci = 3 + stp; } }
      if (!q[0] && !q[1] && t > 2.6 + 0.6 * (w ? k : 1)) { x = NX.db; z = 1.35 + dz; ci = 7; }
      crowd.set(i, x + ((i * 7) % 5 - 2) * 0.09, z, 0, ci);
    });
    for (let i = L.length; i < 40; i++) crowd.hide(i); if (snap) crowd.settle();
  }
  const ui = () => { const p = P(), cbNote = p.dz === "between" ? "Бүлэг хоорондын загварт оролцогч нэг л нөхцөлд орох тул тэнцвэржүүлэлт хамаагүй." : p.cb === "none"
      ? `Тэнцвэржүүлээгүй: бүх оролцогч ижил дарааллаар — байрлалын нөлөө (+${DZ.pos} SD) нөхцлийн нөлөөтэй холилдоно.` : `${p.cb === "full" ? "Бүрэн" : "Латин квадратын"} тэнцвэржүүлэлт: ${dzOrders(A.k,
        p.cb).length} дараалал.`;
    K.ui(`<p style="margin:4px 0;font-size:13px">${esc(cbNote)}${p.dz === "mixed" ? " Холимог загвар 2×2 тул нөхцлийн тоо 2." : ""}</p><p style="margin:4px 0;font-size:13px">Хайхрамжгүй хариулагч (энэ seed): ${pct(A.q,
      0)}; `
      + `анхаарал шалгах ${p.chk} асуулт тэдний ${pct(1 - 0.5 ** p.chk, 0)}-ийг хасна.${p.consent ? "" : " <b>Мэдээлэлтэй зөвшөөрөл аваагүй — судалгааг эхлүүлэх боломжгүй.</b>"}</p>`); };
  function verdict() { const p = P(), bias = E.dm - p.d, leak = A.q * 0.5 ** p.chk / Math.max(1e-9, A.pass);
    const why = Math.abs(bias) > 0.08 && p.dz !== "between" && p.cb === "none" ? `тэнцвэржүүлээгүй тул нөхцөл ${DZ.L[1]} үргэлж 2-р байранд орж, дадлагын нөлөө (+${DZ.pos} SD) ажигласан d-г ${sg(bias,
      2)}-оор хэлбийлгэсэн.`
      : leak > 0.04 ? `хайхрамжгүй хариулагчдын нэг хэсэг шалгуурыг давж үлдсэн (шинжилгээний ${pct(leak, 0)}) — тэдний санамсаргүй хариу нөлөөг сулруулж (дундаж d = ${nf(E.dm, 2)}), эмпирик чадлыг ${pct(E.pw,
        0)} болгосон.`
      : `урих тоог дуусгах (${pct(1 - A.drop, 0)}) ба шалгуур давах (${pct(A.pass, 0)}) хувиар тооцсон тул завсардалт чадлыг бууруулаагүй; эмпирик ${pct(E.pw, 0)} нь зорилт ${pct(p.pow, 0)}-д ойр.`;
    return `<b>Загварчлал:</b> ${nfi(A.inv)} урьж ${nfi(stu.fl.done)} оролцогч шинжилгээнд орсон; ажигласан d = ${nf(stu.dObs, 2)}, ${pEq(stu.p)}.<br>`
      + `Аналитик n = ${nfi(A.n)} / бүлэг (d<sub>эфф</sub> = ${nf(A.de, 2)}); ${E.reps} давталтын эмпирик чадал ${pct(E.pw, 0)}, дундаж d = ${nf(E.dm, 2)}.<br><b>Яагаад:</b> ${why}`; }
  function refresh(snap) {
    calc(); flow(snap); D.dirty(); ui(); X.plotSet(0, curve(30)); X.plotSet(1, E ? [[A.n, E.pw]] : []); X.chartCfg({ lines: [{ y: P().pow, n: "зорилт", c: "#e11d48" }] });
    X.result(E && stu ? verdict() + noteR : null);
  }
  return {
    title: "Судалгааны загвар ба түүврийн хэмжээ",
    goal: "Загвар, тэнцвэржүүлэлт, анхаарал шалгах асуулт, хугацаа, урамшууллаа сонгож хүрэлцэх <b>түүврийн хэмжээ</b> ба <b>урих тоог</b> тооцоод, загварчилсан оролцогчдоор эмпирик чадлыг шалгана.",
    kit: ["Урсгалын зангилаа: урилга → зөвшөөрөл → хуваарилалт → нөхцөл → тайлбарлан ярилцах", "Оролцогчдын цэг (завсардсан, хасагдсан бүс)", "Төлөвлөгөөний самбар", "200 давталтын загварчлал (seed)"],
    theory: "<p><b>Түүврийн хэмжээ:</b> n/бүлэг = 2·(z<sub>α/2</sub> + z<sub>β</sub>)²/d² (+ z<sub>α/2</sub>²/4 засвар). Бүлэг доторх загварт хүн хоорондын хэлбэлзэл хасагдаж "
      + "n = n<sub>хоорондын</sub>·(1 − ρ); холимог загварын бүлэг хоорондын нөлөөнд хоёр хэмжилтийн дундаж ашиглагдаж ×(1 + ρ)/2 (ρ = 0.5).</p>"
      + "<p><b>Урих тоо</b> = N / (дуусгах хувь × шалгуур давах хувь). Урт судалгаа, урамшуулалгүй үед завсардалт өснө. Хайхрамжгүй хариулагч (5–15 %) санамсаргүй хариулж "
      + "нөлөөг сулруулна; анхаарал шалгах асуулт бүр тэдний 50 %-ийг барина.</p><p><b>Тэнцвэржүүлэлт:</b> бүлэг доторх загварт дадлага, ядаргааны нөлөө байрлалаас хамаарна — "
      + "бүх оролцогч ижил дараалалтай бол нөхцлийн нөлөөтэй холилдоно; бүрэн (k!) эсвэл Латин квадратын (k) дараалал түүнийг тэнцүүлнэ.</p>"
      + "<p><b>Ёс зүй:</b> мэдээлэлтэй зөвшөөрөлгүй судалгааг эхлүүлэхгүй; төгсгөлд тайлбарлан ярилцана.</p>",
    steps: ["Загвар, нөхцлийн тоо, хүлээгдэх нөлөө d, α, чадлыг сонгоно.", "Тэнцвэржүүлэлт, хуваарилалт, анхаарал шалгах асуулт, хугацаа, урамшууллыг тохируулна.",
      "Самбараас n/бүлэг, нийт N, урих тоог уншина.", "«Загварчлах» дарж ажигласан d, p ба 200 давталтын эмпирик чадлыг харна.", "Тэнцвэржүүлэлтгүй эсвэл шалгуургүй хувилбартай харьцуулна."],
    params: [{ k: "dz", n: "Загвар", opts: [["between", "Бүлэг хоорондын"], ["within", "Бүлэг доторх"], ["mixed", "Холимог 2×2"]], v: "between" },
      { k: "k", n: "Нөхцлийн тоо", min: 2, max: 4, step: 1, v: 2 }, { k: "cb", n: "Тэнцвэржүүлэлт", opts: [["none", "Үгүй"], ["full", "Бүрэн"], ["latin", "Латин квадрат"]], v: "latin" },
      { k: "alloc", n: "Хуваарилалт", opts: [["simple", "Энгийн санамсаргүй"], ["block", "Блокчилсон"]], v: "block" }, { k: "chk", n: "Анхаарал шалгах асуулт", min: 0, max: 3, step: 1, v: 1 },
      { k: "dur", n: "Үргэлжлэх хугацаа", u: "мин", min: 5, max: 60, step: 5, v: 20 }, { k: "inc", n: "Урамшуулал", opts: [[0, "Үгүй"], [1, "Бага"], [2, "Дунд"]], v: 1 },
      { k: "d", n: "Хүлээгдэх нөлөө d", min: 0.2, max: 0.8, step: 0.05, v: 0.5 }, { k: "alpha", n: "α", opts: [[0.01, ".01"], [0.05, ".05"], [0.1, ".10"]], v: 0.05 },
      { k: "pow", n: "Зорилтот чадал", opts: [[0.8, "0.80"], [0.9, "0.90"], [0.95, "0.95"]], v: 0.8 }, { k: "consent", n: "Мэдээлэлтэй зөвшөөрөл авна", bool: true, v: true }],
    actions: [{ k: "run", n: "Загварчлах", icon: "play", pri: true }, { k: "new", n: "Шинэ seed", icon: "shuffle" }],
    chart: { x: "n / бүлэг", y: "Чадал", type: "line", yr: [0, 1], series: [{ n: "Аналитик чадал", c: "#2563eb" }, { n: "Миний загвар (эмпирик)", c: "#e11d48" }] },
    cols: ["Загвар", "d", "n/бүлэг", "Урих", "Ажигласан d", "p", "Эмп. чадал"],
    view: B.stage(16, 7.2, { h: 5.4 }),
    reset() { S = { seed: seed0(), t: 0, run: 0 }; X.clearRows(); refresh(true); },
    onParam() { const had = S.t > 0; S.t = 0; S.run = 0; refresh(true); X.step(0); if (had) X.note("Тохиргоо өөрчлөгдсөн — «Загварчлах» дарж эмпирик чадлыг дахин тооцоолно"); },
    onAction(k) {
      if (k === "new") { S = { seed: seed0(), t: 0, run: 0 }; refresh(true); return; }
      if (k !== "run") return;
      if (!P().consent) { X.note("Мэдээлэлтэй зөвшөөрөлгүй судалгааг эхлүүлэх боломжгүй", true);
        X.result("<b>Эхлүүлэх боломжгүй:</b> мэдээлэлтэй зөвшөөрөл авахгүйгээр оролцогчдыг судалгаанд оруулж болохгүй — «Мэдээлэлтэй зөвшөөрөл авна»-г асаа." + noteR); return; }
      S.t = 0.01; S.run = 1; refresh(false); X.step(2); X.step(3);
      X.row([dzN[P().dz], P().d, A.n, A.inv, +stu.dObs.toFixed(2), pAPA(stu.p), +E.pw.toFixed(2)]);
    },
    tick(dt) { if (!S.run) return; S.t = Math.min(TA, S.t + dt); if (S.t >= TA) S.run = 0; if (g10(dt) || !S.run) flow(false); },
    read() { calc(); return [["n / бүлэг (аналитик)", nfi(A.n)], ["Нийт N", nfi(A.N)], ["Урих тоо", nfi(A.inv)], ["Дуусгах / шалгуур давах", `${pct(1 - A.drop, 0)} / ${pct(A.pass, 0)}`],
      ["Ажигласан d", stu ? nf(stu.dObs, 2) : "—"], ["p", stu ? pAPA(stu.p) : "—"], ["Эмпирик чадал", E ? `${pct(E.pw, 0)} (${E.reps} давталт)` : "—"]]; },
    busy: () => !!S.run,
    snap: () => pack(S),
    load(s) { const o = JSON.stringify(S); keep(S, s); S.seed = clamp(Math.floor(fin(S.seed, 1)), 1, 2147483647); S.t = clamp(fin(S.t), 0, TA); S.run = S.run && S.t < TA ? 1 : 0; K.settle();
      if (JSON.stringify(S) !== o) refresh(true); else flow(true); },
  };
};
M.design.model = { plan: dzPlan, study: dzStudy, power: dzPower, orders: dzOrders, DZ };

/* ======================= online — онлайн цуглуулалт, цагийн нарийвчлал [С/Ш] =======================
   Урилга 400 → эхэлсэн → зөвшөөрсөн → дуусгасан (48 цаг, seed). Хэмжсэн RT = жинхэнэ RT + кадрын квантчилал U(0, 1000/Гц) + оролтын хоцрогдол
   (оролцогчийн тогтмол L ~ N(m, s) + оролдлогын хэлбэлзэл N(0, s/2)): гар 8 ± 4, хулгана 12 ± 6, мэдрэгч дэлгэц 45 ± 15 мс. Лаборатори = ижил оролцогч, ижил
   оролдлого (CRN) хоцрогдол ба квантчилалгүй. Бүлэг доторх харьцуулалтад тогтмол хоцрогдол хасагдана; бүлэг хоорондынд төхөөрөмжийн ялгаа нөлөөтэй холилдоно. */
const OL = { dev: { kbd: [8, 4], mouse: [12, 6], touch: [45, 15] }, mix: [["kbd", 0.5], ["mouse", 0.3], ["touch", 0.2]], DN: { kbd: "гар", mouse: "хулгана", touch: "мэдрэгч", mix: "холимог" } };
function olFunnel(P, seed) {
  const R = rx(hash(seed, "funnel")), mins = 3 + 2 * P.nt * 1.25 / 60, comp = clamp(0.95 - 0.01 * mins, 0.55, 0.95), arr = [];
  for (let i = 0; i < 400; i++) { const t = R.exp(10), s = R.bern(0.62) && t < 48, c = s && R.bern(0.93), d = c && R.bern(comp); arr.push([t, s ? 1 : 0, c ? 1 : 0, d ? 1 : 0]); }
  const cnt = (k) => arr.filter((a) => a[k]).length; return { arr, started: cnt(1), consent: cnt(2), done: cnt(3), comp, mins };
}
// Оролдлогын санамсаргүй хэсгийг seed-ээр НЭГ удаа (200 оролцогч × 2 нөхцөл × 200 нүх) сугалж кэшлэнэ — hz, dev, nt, N, eff, excl, cmp өөрчлөхөд дахин
// сугалахгүй (param бүрт ≤ 80 000 оролдлого сугалж байсан). Нүх: оролцогч i, нөхцөл c, оролдлого j → i·400 + c·200 + j; бүлэг хоорондынд 2·nt оролдлого
// (j < nt → 0-р хагас, бусад нь 1-р хагас) — nt өсөхөд эхний оролдлогууд хэвээр (CRN). tn = N(0, 90) + 3 %-д Exp(600), mu = U(0, 1), mg = N(0, 1).
const OLN = { P: 200, T: 200 }; let olC = { k: -1 };
function olNoise(seed) {
  if (olC.k === seed) return olC; const Rt = rx(hash(seed, "trial")), Rm = rx(hash(seed, "meas")), n = OLN.P * 2 * OLN.T;
  const tn = new Float64Array(n), mu = new Float64Array(n), mg = new Float64Array(n);
  for (let q = 0; q < n; q++) { tn[q] = Rt.norm(0, 90) + (Rt.bern(0.03) ? Rt.exp(600) : 0); mu[q] = Rm(); mg[q] = Rm.g(); }
  return (olC = { k: seed, tn, mu, mg });
}
// медиан — quickselect (O(n), MAD-ийн хасалтад оролцогч бүрд 4 удаа)
const olMed = (a) => { const s = Float64Array.from(a), n = s.length; if (!n) return 0;
  const sel = (k) => { let lo = 0, hi = n - 1; while (lo < hi) { const p = s[(lo + hi) >> 1]; let i = lo, j = hi;
    while (i <= j) { while (s[i] < p) i++; while (s[j] > p) j--; if (i <= j) { const t = s[i]; s[i] = s[j]; s[j] = t; i++; j--; } } if (k <= j) hi = j; else if (k >= i) lo = i; else return s[k]; } return s[k]; };
  const h = n >> 1; return n % 2 ? sel(h) : (sel(h - 1) + sel(h)) / 2; };
function olStudy(P, seed, F) {
  const N = Math.max(4, Math.min(P.N, F.done, OLN.P)), R = rx(hash(seed, "ppl")), Z = olNoise(seed), fr = 1000 / P.hz, ex = P.excl, W = P.cmp === "within", ntP = Math.min(P.nt, OLN.T);
  const keepT = (v) => (ex === "abs" ? v >= 200 && v <= 2000 : true);
  const cut = (a) => { if (ex !== "mad" || a.length < 5) return a; const m = olMed(a), d = olMed(a.map((v) => Math.abs(v - m))) * 1.4826 || 1; return a.filter((v) => Math.abs(v - m) <= 3 * d); };
  const on = [], lab = [], lat = [], mean = (a) => { const b = cut(a); let s = 0; for (const v of b) s += v; return b.length ? s / b.length : NaN; };
  for (let i = 0; i < N; i++) {
    const mu = R.norm(520, 70), dv = P.dev === "mix" ? OL.mix[R.wpick(OL.mix.map((q) => q[1]))][0] : P.dev, [m, s] = OL.dev[dv], L = Math.max(0, R.norm(m, s)), grp = i % 2;
    const conds = P.cmp === "within" ? [0, 1] : [grp], nt = P.cmp === "within" ? P.nt : 2 * P.nt, rO = [[], []], rL = [[], []];
    for (const c of conds) for (let j = 0; j < nt; j++) {
      const q = i * 2 * OLN.T + (W ? c * OLN.T + j : j < ntP ? j : OLN.T + j - ntP), tr = mu + P.eff * c + Z.tn[q], mE = Z.mu[q] * fr + L + (s / 2) * Z.mg[q];
      if (keepT(tr)) rL[c].push(tr); if (keepT(tr + mE)) rO[c].push(tr + mE);
    }
    lat.push(L);
    if (P.cmp === "within") { on.push(mean(rO[1]) - mean(rO[0])); lab.push(mean(rL[1]) - mean(rL[0])); } else { on.push([grp, mean(rO[grp])]); lab.push([grp, mean(rL[grp])]); }
  }
  const est = (a) => { if (P.cmp === "within") { const n = a.length, s = st.sd(a); return { m: st.mean(a), se: n > 1 ? s / Math.sqrt(n) : 0, sd: s, df: n - 1 }; }
    const g0 = a.filter((q) => q[0] === 0).map((q) => q[1]), g1 = a.filter((q) => q[0] === 1).map((q) => q[1]), t = st.tTest(g1, g0, { welch: true });
    return { m: t.ok ? t.diff : 0, se: t.ok ? t.se : 0, sd: t.ok ? t.se * Math.sqrt(a.length) : 0, df: t.ok ? t.df : 1 }; };
  const O = est(on), Lb = est(lab), pw = (e) => (e.se > 0 ? st.Phi(P.eff / e.se - 1.959964) + st.Phi(-P.eff / e.se - 1.959964) : 0);
  const ci = (e) => { const q = st.tInv(0.975, Math.max(1, e.df)); return [e.m - q * e.se, e.m + q * e.se]; };
  const lat2 = P.cmp === "within" ? 0 : st.mean(lat.filter((_, i) => i % 2 === 1)) - st.mean(lat.filter((_, i) => i % 2 === 0)), sD = P.dev === "mix" ? 16 : OL.dev[P.dev][1];
  const addSd = Math.sqrt(fr * fr / 12 + (sD / 2) ** 2 + (P.cmp === "within" ? 0 : sD * sD));
  // N харьцаа = (SE²_лаб + SE²_хэмжилт)/SE²_лаб: хэмжилтийн алдааны (онлайн − лаб., оролцогч бүрд) дисперсийг салгаж тооцно — түүврийн ковариац харьцааг 1-ээс доош оруулахгүй
  const vq = (a) => (a.length > 1 ? st.var(a) : 0), dm = on.map((v, i) => (P.cmp === "within" ? v - lab[i] : [v[0], v[1] - lab[i][1]]));
  const se2 = (a) => (P.cmp === "within" ? vq(a) / Math.max(1, a.length) : [0, 1].reduce((t, g) => { const b = a.filter((q) => q[0] === g).map((q) => q[1]); return t + vq(b) / Math.max(1, b.length); }, 0));
  const sL = se2(lab);
  return { N, O, Lb, pwO: pw(O), pwL: pw(Lb), ciO: ci(O), ciL: ci(Lb), bias: O.m - Lb.m, lat2, addSd, ratio: sL > 0 ? 1 + se2(dm) / sL : 1 };
}
M.online = (X, K, B) => {
  let S = { seed: 1, t: 0, run: 0 }, F = null, Q = null, qk = "";
  const TA = 8, P = () => X.p, hrs = () => (S.t / TA) * 48;
  const calc = () => { const k = S.seed + JSON.stringify(P()); if (k !== qk) { qk = k; F = olFunnel(P(), S.seed); Q = olStudy(P(), S.seed, F); } };
  K.put(K.plate(16, 7.2, "#d5dce6"), 0, 0, 0);
  K.put(K.rack({ u: 6, h: 2.4, w: 1.3, d: 1.1, label: "Сервер" }), 0, 0.12, 1.1); const G = K.graph({ v: 4, r: 0.03, c: "#94a3b8" });
  G.node("srv", { at: [0, 0.12, 1.1], model: null, ay: 1.2 });
  const DV = Array.from({ length: 10 }, (_, i) => { const a = Math.PI * (0.06 + 0.88 * i / 9), x = -Math.cos(a) * 6, z = 2.4 - Math.sin(a) * 0.9, ry = Math.atan2(-x, 1.1 - z);
    return { lap: K.put(K.laptop(), x, 0.12, z, ry), ph: K.put(K.phone(), x, 0.12, z, ry), x, z }; });
  DV.forEach((d, i) => { G.node("d" + i, { at: [d.x, 0.12, d.z], model: null, ay: 0.45 }); G.link("d" + i, "srv", { c: "#cbd5e1" }); });
  const D = B.dash({ w: 13.4, h: 4.6, at: [0, 0, -2.85], y: 0.22, cols: 3, rows: 2, title: "Онлайн цуглуулалт" });
  const seCurve = (e) => { const o = []; for (let n = 10; n <= 200; n += 10) o.push([n, e.sd / Math.sqrt(n)]); return o; };
  D.tile(0, 0, 1, 2, (c, x, y, w, h) => { const sh = hrs(), f = F.arr, by = (k) => f.filter((a) => a[k] && a[0] <= sh).length;
    B.draw.funnel(c, x, y, w, h - 24, [["Урилга", 400], ["Эхэлсэн", by(1)], ["Зөвшөөрсөн", by(2)], ["Дуусгасан", by(3)]], { s: 20 });
    tx(c, `${nf(sh, 0)} / 48 цаг`, x + w - 6, y + h - 12, { s: 19, a: "right", c: "#64748b" }); }, "Оролцогчийн юүлүүр");
  D.tile(1, 0, 2, 1, (c, x, y, w, h) => B.draw.lines(c, x, y, w, h, [{ pts: seCurve(Q.O), c: "#e11d48", n: "онлайн" }, { pts: seCurve(Q.Lb), c: "#2563eb", n: "лаборатори" },
    { pts: [[Q.N, Q.O.se]], c: "#0f172a", line: false, dots: 8 }], { xl: "Оролцогч N", s: 18, yr: [0, Math.max(1, Q.O.sd / Math.sqrt(10), Q.Lb.sd / Math.sqrt(10)) * 1.05] }), "SE = s/√N, мс");
  D.tile(1, 1, 1, 1, (c, x, y, w, h) => B.draw.cols(c, x, y, w, h, [["Лаб.", Q.Lb.m, "#2563eb"], ["Онлайн", Q.O.m, "#e11d48"], ["Бодит", P().eff, "#16a34a"]], { vals: true, fmt: (v) => nf(v, 1), s: 18 }),
    "Хэмжсэн нөлөө, мс");
  const nReq = (e) => (e.se > 0 ? nfi(Q.N * (e.se * 2.8 / P().eff) ** 2) : "—");
  D.tile(2, 1, 1, 1, (c, x, y, w, h) => B.draw.tablex(c, x, y, w, h, { cols: ["", "Онлайн", "Лаб."], rows: [["SE, мс", nf(Q.O.se, 2), nf(Q.Lb.se, 2)], ["Чадал", pct(Q.pwO, 0), pct(Q.pwL, 0)],
    ["N (80 %)", nReq(Q.O), nReq(Q.Lb)]] }, { s: 19 }), "Харьцуулалт");
  function scene(snap) { const p = P(); DV.forEach((d, i) => { const ph = p.dev === "touch" || (p.dev === "mix" && i % 5 === 4); d.lap.g.visible = !ph; d.ph.g.visible = ph; }); if (snap) G.clear(); D.dirty(); }
  const ui = () => K.ui(`<p style="margin:4px 0;font-size:13px">Урилгаас дуусгасан: <b>${F.done}</b> (судалгаа ≈ ${nf(F.mins, 0)} мин, дуусгах ${pct(F.comp, 0)}).`
    + `${P().N > F.done ? ` <b>Урилга хүрэлцээгүй:</b> N = ${P().N} биш ${Q.N} оролцогч.` : ""}</p><p style="margin:4px 0;font-size:13px">Кадрын квантчилал 0–${nf(1000 / P().hz, 1)} мс `
    + `(σ = ${nf(1000 / P().hz / Math.sqrt(12), 1)} мс)${P().cmp === "between" ? `; бүлгүүдийн дундаж хоцрогдлын зөрүү ${sg(Q.lat2,
      1)} мс нөлөөтэй холилдсон` : "; тогтмол хоцрогдол оролцогч бүрийн ялгаварт хасагдсан"}.</p>`);
  function verdict() { const p = P(), within = p.cmp === "within";
    return `<b>Онлайн цуглуулалт (48 цаг):</b> ${F.done} дуусгасан, шинжилгээнд ${Q.N}. Хэмжсэн нөлөө онлайн ${ms1(Q.O.m)} (95 % [${nf(Q.ciO[0], 1)}; ${nf(Q.ciO[1], 1)}]), `
      + `лабораторид ${ms1(Q.Lb.m)}; бодит ${p.eff} мс.<br>SE онлайн ${ms1(Q.O.se)}, лаб. ${ms1(Q.Lb.se)} → ижил чадалд ${nf(Q.ratio, 2)} дахин олон оролцогч хэрэгтэй.<br><b>Яагаад:</b> `
      + (within ? `оролцогч бүр хоёр нөхцлийг ижил төхөөрөмжөөр хийсэн тул тогтмол хоцрогдол ялгаварт хасагдаж, онлайн ба лабораторийн нөлөөний зөрүү ${sg(Q.bias, 1)} мс л; квантчилал ба хэлбэлзэл (σ ≈ ${nf(Q.addSd,
        1)} мс) зөвхөн SE-г өсгөсөн.`
        : `өөр өөр хүмүүсийг харьцуулсан тул бүлгүүдийн хоцрогдлын зөрүү (${sg(Q.lat2, 1)} мс) нөлөөнд шууд нэмэгдэж (зөрүү ${sg(Q.bias, 1)} мс), хоцрогдлын хүн хоорондын хэлбэлзэл SE-г ихэсгэсэн.`); }
  function refresh(snap) { calc(); scene(snap); ui(); X.plotSet(0, seCurve(Q.O)); X.plotSet(1, seCurve(Q.Lb)); X.plotSet(2, [[Q.N, Q.O.se]]); X.result(S.t >= TA ? verdict() + noteR : null); }
  const btn = () => X.act("run", { n: S.run ? "Түр зогсоох" : S.t > 0 && S.t < TA ? "Үргэлжлүүлэх" : "48 цагийг тоглуулах", icon: S.run ? "pause" : "play" });
  const addRow = () => X.row([P().cmp === "within" ? "доторх" : "хоорондын", OL.DN[P().dev], P().hz, Q.N, +Q.O.m.toFixed(1), +Q.Lb.m.toFixed(1), +Q.O.se.toFixed(2), +Q.ratio.toFixed(2)]);
  return {
    title: "Онлайн цуглуулалт ба цагийн нарийвчлал",
    goal: "Урвалын хугацааны туршилтыг онлайнаар 48 цаг цуглуулна. Дэлгэцийн кадр ба оролтын төхөөрөмжийн хоцрогдол хэмжсэн нөлөө, <b>стандарт алдаа</b>, "
      + "шаардлагатай түүвэрт хэрхэн нөлөөлөхийг лабораторитой харьцуулна.",
    kit: ["Оролцогчдын төхөөрөмж (зөөврийн компьютер, утас)", "Өгөгдөл хүлээн авах сервер", "Юүлүүр ба SE–N самбар", "Загварчилсан оролцогч (seed, ижил санамсаргүй тоо)"],
    theory: "<p><b>Хэмжилтийн алдаа:</b> RT<sub>хэмжсэн</sub> = RT + Δ<sub>кадр</sub> + L. Өдөөгч дараагийн кадрт гарах тул Δ<sub>кадр</sub> ~ U(0, 1000/Гц): 60 Гц-д 0–16.7 мс, "
      + "σ = 16.7/√12 ≈ 4.8 мс. Оролтын хоцрогдол: гар 8 ± 4, хулгана 12 ± 6, мэдрэгч дэлгэц 45 ± 15 мс.</p><p><b>Бүлэг доторх</b> харьцуулалтад оролцогчийн тогтмол хоцрогдол "
      + "хоёр нөхцөлд адил тул ялгаварт хасагдана — нөлөө гажихгүй, зөвхөн SE бага зэрэг өснө. <b>Бүлэг хоорондын</b> харьцуулалтад төхөөрөмжийн ялгаа хүн хоорондын "
      + "хэлбэлзэлд нэмэгдэж, бүлгүүдийн найрлага ялгаатай бол нөлөөтэй холилдоно.</p><p>SE = s/√N; ижил чадалд шаардлагатай N ∝ SE² тул N<sub>онлайн</sub>/N<sub>лаб</sub> = (SE<sub>онлайн</sub>/SE<sub>лаб</sub>)².</p>",
    steps: ["Сэргээх давтамж, оролтын төхөөрөмж, оролдлогын тоо, оролцогч N, бодит нөлөөг тохируулна.", "«48 цагийг тоглуулах» дарж урилгын юүлүүрийг ажиглана.",
      "Онлайн ба лабораторийн хэмжсэн нөлөө, SE, 95 %-ийн завсрыг харьцуулна.", "Харьцуулалтыг бүлэг доторхоос бүлэг хоорондын болгож хоцрогдлын холилдлыг харна.",
        "Хасах шалгуур, мэдрэгч дэлгэц сонгож шаардлагатай N-ийн харьцааг дүгнэнэ."],
    params: [{ k: "hz", n: "Дэлгэцийн сэргээх давтамж", opts: [[60, "60 Гц"], [120, "120 Гц"], [144, "144 Гц"]], v: 60 },
      { k: "dev", n: "Оролтын төхөөрөмж", opts: [["kbd", "Гар"], ["mouse", "Хулгана"], ["touch", "Мэдрэгч дэлгэц"], ["mix", "Холимог (50/30/20 %)"]], v: "mix" },
      { k: "nt", n: "Нөхцөл бүрийн оролдлого", min: 10, max: 200, step: 10, v: 50 }, { k: "N", n: "Оролцогч N", min: 10, max: 200, step: 10, v: 80 },
      { k: "eff", n: "Бодит нөлөө", u: "мс", min: 10, max: 60, step: 5, v: 25 }, { k: "excl", n: "Хасах шалгуур", opts: [["none", "Үгүй"], ["abs", "RT 200–2000 мс"], ["mad", "Медиан ± 3·MAD"]], v: "abs" },
      { k: "cmp", n: "Харьцуулалт", opts: [["within", "Бүлэг доторх"], ["between", "Бүлэг хоорондын"]], v: "within" }],
    actions: [{ k: "run", n: "48 цагийг тоглуулах", icon: "play", pri: true }, { k: "skip", n: "Төгсгөл рүү", icon: "zap" }, { k: "new", n: "Шинэ seed", icon: "shuffle" }],
    chart: { x: "Оролцогч N", y: "SE, мс", type: "line", series: [{ n: "Онлайн", c: "#e11d48" }, { n: "Лаборатори", c: "#2563eb" }, { n: "Миний N", c: "#0f172a" }] },
    cols: ["Харьцуулалт", "Төхөөрөмж", "Гц", "N", "Онлайн нөлөө, мс", "Лаб. нөлөө, мс", "SE онлайн", "N харьцаа"],
    view: B.stage(16, 7.2, { h: 5 }),
    reset() { S = { seed: seed0(), t: 0, run: 0 }; X.clearRows(); btn(); refresh(true); },
    onParam() { refresh(true); X.step(0); },
    onAction(k) {
      if (k === "new") { S = { seed: seed0(), t: 0, run: 0 }; btn(); refresh(true); return; }
      if (k === "run") { if (S.run) S.run = 0; else { if (S.t >= TA) S.t = 0; S.run = 1; X.step(1); } btn(); refresh(true); return; }
      if (k === "skip") { S.t = TA; S.run = 0; btn(); refresh(true); X.step(2); addRow(); }
    },
    tick(dt) {
      if (!S.run) return; const h0 = hrs(); S.t = Math.min(TA, S.t + dt); const h1 = hrs();
      F.arr.forEach((a, i) => { if (a[3] && a[0] > h0 && a[0] <= h1 && G.n < 60) G.send(["d" + (i % 10), "srv"], { c: "#22c55e", shape: "mail", size: 0.3 }); });
      D.dirty(); if (S.t >= TA) { S.run = 0; btn(); X.step(2); refresh(false); addRow(); }
    },
    read() { calc(); return [["Цаг", `${nf(hrs(), 0)} / 48`], ["Хэмжсэн нөлөө онлайн / лаб.", `${nf(Q.O.m, 1)} / ${nf(Q.Lb.m, 1)}`, "мс"], ["SE онлайн", ms1(Q.O.se)],
      ["95 %-ийн завсар", `[${nf(Q.ciO[0], 1)}; ${nf(Q.ciO[1], 1)}]`, "мс"], ["Хэмжилтийн нэмэлт σ", ms1(Q.addSd)], ["Чадал онлайн / лаб.", `${pct(Q.pwO, 0)} / ${pct(Q.pwL, 0)}`],
      ["N харьцаа (онлайн/лаб.)", nf(Q.ratio, 2)]]; },
    busy: () => !!S.run,
    snap: () => pack(S),
    load(s) { const o = JSON.stringify(S); keep(S, s); S.seed = clamp(Math.floor(fin(S.seed, 1)), 1, 2147483647); S.t = clamp(fin(S.t), 0, TA); S.run = S.run && S.t < TA ? 1 : 0; K.settle(); btn();
      if (JSON.stringify(S) !== o) refresh(true); else scene(true); },
  };
};
M.online.model = { funnel: olFunnel, study: olStudy, OL };

/* ======================= stat — t-тест, дисперсийн шинжилгээ, корреляц [Ш] =======================
   Өгөгдөл = f(seed, sc, n, dist, vr) — оноо (дундаж 50, SD 10). ind: 2 бие даасан бүлэг (дисперс тэнцүү биш үед Б бүлэг 2×SD ба 0.6·n — Стьюдентийн t
   буруудна); pair: өмнө–хойно (хүний нөлөө SD 9, хэмжилт SD 4 → r ≈ .83, нөлөө 6·d оноо); g3: 3 бүлэг (50, 50 + 5d, 50 + 10d); cor: 2 хэмжигдэхүүн.
   skew — стандартчилсан логхэвийн (σ = 0.9); outl — 2 гажуу утга (бүлэгт нөлөөг далдална, корреляцад хуурамч холбоо үүсгэнэ). Бодит d, r — seed.
   Даалгавар: 0 тест сонгох (test), 1 тайлагнах мөр (ans), 2 хосолсон өгөгдөлд бие даасан тест (ans), 3 20 тэг тест → санамсаргүй эерэг (ans).
   snap {seed, rs (дахин түүвэрлэлтийн дугаар, 0 = үгүй), task, ok (шийдсэн даалгаврын бит)}. */
const SA = { L: ["А", "Б", "В"], C: ["#2563eb", "#f97316", "#16a34a"], LT: ["А", "Б", "В", "Г"], M: 50,
  TN: { student: "Стьюдентийн t", welch: "Уэлчийн t", paired: "Хосолсон t", anova: "Дисперсийн шинжилгээ", pearson: "Пирсоны r", spearman: "Спирменийн ρ" },
  SN: { ind: "2 бие даасан бүлэг", pair: "Өмнө–хойно (хосолсон)", g3: "3 бүлэг", cor: "2 хэмжигдэхүүн" }, DN: { norm: "хэвийн", skew: "хазайсан", outl: "гажуу утгатай" },
  T: ["Зөв тест сонгох", "Тайлагнах мөр бүрдүүлэх", "Буруу хэрэглээг олох", "20 тест ба санамсаргүй эерэг"],
  MIX: [["ind", "eq", "norm"], ["ind", "neq", "norm"], ["pair", "eq", "norm"], ["g3", "eq", "norm"], ["cor", "eq", "skew"], ["cor", "eq", "outl"], ["pair", "eq", "skew"], ["ind", "neq", "skew"]] };
const saSk = (z, dist) => (dist === "skew" ? (Math.exp(0.9 * z) - Math.exp(0.405)) / Math.sqrt((Math.exp(0.81) - 1) * Math.exp(0.81)) : z);
const saTrue = (seed) => { const R = rx(hash(seed, "true")); return { d: R.pick([0, 0.3, 0.5, 0.8]), r: R.pick([0, 0.25, 0.4, 0.6]) }; };
const saGrp = (P) => { const k = P.sc === "g3" ? 3 : 2, neq = P.vr === "neq"; return { k, sd: neq ? (k === 3 ? [1, 1.5, 2] : [1, 2]) : [1, 1, 1], nn: neq && k === 2 ? [P.n, Math.max(8, Math.round(P.n * 0.6))] : [P.n,
  P.n, P.n] }; };
function saData(P, seed, tag = 0) {
  const R = rx(hash(seed, "data", tag)), T = saTrue(seed), n = P.n, z = () => saSk(R.norm(0, 1), P.dist), ou = P.dist === "outl", D = { sc: P.sc, T, g: [], x: [], y: [] };
  if (P.sc === "cor") { const r = T.r, c = Math.sqrt(1 - r * r);
    for (let i = 0; i < n; i++) { const a = R.norm(0, 1), b = R.norm(0, 1); D.x.push(50 + 10 * saSk(a, P.dist)); D.y.push(50 + 10 * saSk(r * a + c * b, P.dist)); }
    if (ou) { D.x[0] = 89; D.y[0] = 86; D.x[1] = 94; D.y[1] = 92; } return D; }
  if (P.sc === "pair") { const pre = [], post = []; for (let i = 0; i < n; i++) { const u = R.norm(0, 9); pre.push(50 + u + 4 * z()); post.push(50 + 6 * T.d + u + 4 * z()); }
    if (ou) { post[0] -= 32; post[1] -= 28; } D.g = [pre, post]; return D; }
  const G = saGrp(P); for (let j = 0; j < G.k; j++) { const mu = 50 + 10 * T.d * (G.k === 3 ? j / 2 : j), a = []; for (let i = 0; i < G.nn[j]; i++) a.push(mu + 10 * G.sd[j] * z()); D.g.push(a); }
  if (ou) { D.g[0][0] = 96; D.g[0][1] = 91; } return D;
}
// гажуу утга: |x − медиан| > 3·1.4826·MAD → индекс
const saOut = (a) => { if (a.length < 6) return []; const m = st.median(a), s = 1.4826 * st.median(a.map((v) => Math.abs(v - m))); return s > 0 ? a.map((v,
  i) => (Math.abs(v - m) > 3 * s ? i : -1)).filter((i) => i >= 0) : []; };
function saPrep(D, rmo) {
  const E = { sc: D.sc, T: D.T, g: D.g.map((a) => a.slice()), x: D.x.slice(), y: D.y.slice(), rm: 0, out: [] }, drop = (a, b) => a.filter((_, i) => !b.has(i));
  if (D.sc === "cor" || D.sc === "pair") { const b = new Set(D.sc === "cor" ? [...saOut(D.x), ...saOut(D.y)] : saOut(D.g[1].map((v, i) => v - D.g[0][i]))); E.out = [...b];
    if (rmo && b.size) { if (D.sc === "cor") { E.x = drop(D.x, b); E.y = drop(D.y, b); } else E.g = D.g.map((a) => drop(a, b)); E.rm = b.size; } return E; }
  E.out = D.g.map((a) => saOut(a)); if (rmo) { E.g = D.g.map((a, j) => drop(a, new Set(E.out[j]))); E.rm = E.out.reduce((s, o) => s + o.length, 0); } return E;
}
const SAFIT = (sc, t) => ({ student: sc === "ind" || sc === "pair", welch: sc === "ind" || sc === "pair", paired: sc === "pair", anova: sc !== "cor", pearson: sc === "cor", spearman: sc === "cor" })[t];
const saWhyNot = (sc, t) => (sc === "cor" ? "2 тоон хэмжигдэхүүний холбоог корреляцаар (Пирсон, Спирмен) шалгана."
  : t === "pearson" || t === "spearman" ? "Корреляц нь 2 тоон хэмжигдэхүүнд — бүлгийн дундажийг харьцуулахад биш."
  : t === "paired" ? "Бүлгүүд өөр өөр хүмүүс — хос үүсэхгүй тул хосолсон тест хэрэглэх боломжгүй." : "3 бүлгийг хос хосоор нь t-тестээр биш дисперсийн шинжилгээгээр (дараа нь засвартай хос харьцуулалт) шалгана.");
const tP = (t, df) => clamp(2 * (1 - st.tCdf(Math.abs(t), Math.max(1, df))), 0, 1);
function tStud(a, b) { const n1 = a.length, n2 = b.length, df = n1 + n2 - 2; if (n1 < 2 || n2 < 2) return { t: 0, df: 1, diff: 0, se: 0, p: 1, sp: 1 };
  const sp = Math.sqrt(((n1 - 1) * st.var(a) + (n2 - 1) * st.var(b)) / df), se = sp * Math.sqrt(1 / n1 + 1 / n2), diff = st.mean(a) - st.mean(b), t = se > 0 ? diff / se : 0;
  return { t, df, diff, se, sp, p: tP(t, df) }; }
const padj = (ps, corr) => { const m = ps.length; if (corr === "bonf") return ps.map((p) => Math.min(1, p * m)); if (corr !== "holm") return ps.slice();
  const o = ps.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), out = new Array(m); let mx = 0; o.forEach(([p, i], k) => { mx = Math.max(mx, Math.min(1, (m - k) * p)); out[i] = mx; }); return out; };
const fisherCI = (r, n, k = 1) => { if (n < 5) return null; const z = Math.atanh(clamp(r, -0.9999, 0.9999)), h = 1.959964 * Math.sqrt(k / (n - 3)); return [Math.tanh(z - h), Math.tanh(z + h)]; };
// тест → {ok, stat, v, df (тоо | [df1, df2]), p (сонгосон талаар), p2 (хоёр талт), es: [нэр, утга], ci, post (3 бүлгийн хос харьцуулалт), sig}
function saTest(E, P, lite) {
  const t = P.test, one = P.tail === "one" && t !== "anova"; if (!SAFIT(E.sc, t)) return { ok: false, why: saWhyNot(E.sc, t) }; let R;
  if (t === "pearson" || t === "spearman") { const sp = t === "spearman", x = sp ? st.rank(E.x) : E.x, y = sp ? st.rank(E.y) : E.y, n = x.length; if (n < 4) return { ok: false, why: "Өгөгдөл хүрэлцэхгүй." };
    const r = clamp(st.corr(x, y), -1, 1), df = n - 2, tv = r * Math.sqrt(df / Math.max(1e-12, 1 - r * r)); R = { stat: sp ? "rs" : "r", v: r, tv, df, p2: tP(tv, df), es: [sp ? "ρ" : "r", r],
      ci: lite ? null : fisherCI(r, n, sp ? 1.06 : 1), n }; }
  else if (t === "anova") { const a = st.anova(E.g); if (!a.ok) return { ok: false, why: "Өгөгдөл хүрэлцэхгүй." };
    R = { stat: "F", v: a.F, tv: a.F, df: [a.df1, a.df2], p2: a.p, es: ["η²", a.eta2], ci: null, n: a.ns.reduce((s, v) => s + v, 0) };
    if (!lite && E.g.length > 2) { const pr = [[0, 1], [0, 2], [1, 2]].map(([i, j]) => { const q = tFast(E.g[j], E.g[i], false); return { i, j, diff: q.diff, df: q.df, p: q.p }; });
      padj(pr.map((q) => q.p), P.corr).forEach((v, k) => (pr[k].pa = v)); R.post = pr; } }
  else { const a = E.g[1], b = E.g[0]; let q;
    if (t === "paired") { if (a.length !== b.length || a.length < 3) return { ok: false, why: "Хос хэмжилт хүрэлцэхгүй." }; q = tFast(a, b, true); const d = a.map((v, i) => v - b[i]); q.es = ["dz",
      q.diff / (st.sd(d) || 1)]; }
    else if (t === "welch") { q = tFast(a, b, false); q.es = ["d", q.diff / (Math.sqrt((st.var(a) + st.var(b)) / 2) || 1)]; }
    else { q = tStud(a, b); q.es = ["d", q.diff / (q.sp || 1)]; }
    R = { stat: "t", v: q.t, tv: q.t, df: q.df, p2: q.p, es: q.es, diff: q.diff, se: q.se, ci: lite ? null : [q.diff - st.tInv(0.975, q.df) * q.se, q.diff + st.tInv(0.975, q.df) * q.se], n: a.length + b.length }; }
  R.p = one ? (R.tv >= 0 ? R.p2 / 2 : 1 - R.p2 / 2) : R.p2; R.ok = true; R.sig = R.p < P.alpha; return R;
}
// бодит нөлөөнд ойролцоо чадал (хэвийн/Патнайкийн ойролцоолол)
const chi2Inv = (p, k) => { let lo = 0, hi = 400; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (st.chi2Cdf(m, k) < p) lo = m; else hi = m; } return (lo + hi) / 2; };
function saPow(P, T) {
  if (!SAFIT(P.sc, P.test)) return NaN; const n = P.n, a = P.alpha, one = P.tail === "one" && P.test !== "anova", G = saGrp(P), pd = P.sc === "pair" && P.test === "paired";
  const z = st.tInv(1 - (one ? a : a / 2), Math.max(2, P.sc === "cor" ? n - 2 : pd ? n - 1 : P.sc === "ind" ? G.nn[0] + G.nn[1] - 2 : 2 * n - 2));
  const nrm = (dl, s = 1) => clamp(one ? st.Phi((dl - z) / s) : st.Phi((dl - z) / s) + st.Phi((-dl - z) / s), 0, 1);
  if (P.sc === "cor") { const sp = P.test === "spearman", r = sp ? 6 / Math.PI * Math.asin(T.r / 2) : T.r; return nrm(Math.atanh(r) * Math.sqrt(Math.max(1, n - 3) / (sp ? 1.06 : 1))); }
  // хосолсон өгөгдөлд бие даасан тест: SE-г хэт өндөр үнэлдэг тул статистикийн SD = √(32/194) < 1
  if (P.sc === "pair") return pd ? nrm(6 * T.d / Math.sqrt(32 / n)) : nrm(6 * T.d / Math.sqrt(194 / n), Math.sqrt(32 / 194));
  if (G.k === 2) return nrm(10 * T.d / Math.sqrt(100 * G.sd[0] ** 2 / G.nn[0] + 100 * G.sd[1] ** 2 / G.nn[1]));
  const mu = [0, 5 * T.d, 10 * T.d], mm = (mu[0] + mu[1] + mu[2]) / 3, s2 = (G.sd[0] ** 2 + G.sd[1] ** 2 + G.sd[2] ** 2) / 3 * 100, lam = n * mu.reduce((s, v) => s + (v - mm) ** 2, 0) / s2;
  const c = (2 + 2 * lam) / (2 + lam), nu = (2 + lam) ** 2 / (2 + 2 * lam); return clamp(1 - st.chi2Cdf(chi2Inv(1 - a, 2) / c, nu), 0, 1);
}
// 20 тэг тест (бодит нөлөөгүй хос бүлэг)
function saFam(P, seed, tag) { const R = rx(hash(seed, "fam", tag)), ps = [], m = Math.min(P.n, 20); // тэг таамаглалд p ~ U(0, 1) — n-ээс үл хамаарна
  for (let k = 0; k < 20; k++) { const a = [], b = []; for (let i = 0; i < m; i++) { a.push(R.norm(0, 1)); b.push(R.norm(0, 1)); } ps.push(tFast(a, b, false).p); }
  const pa = padj(ps, P.corr); return { ps, pa, raw: ps.filter((p) => p < P.alpha).length, adj: pa.filter((p) => p < P.alpha).length }; }
function saRes(P, seed, rs, task) {
  if (task === 3) { const F = []; for (let j = 0; j < 50; j++) F.push(saFam(P, seed, rs * 100 + j + 1)); return { fam: true, raw: F.filter((f) => f.raw > 0).length / 50, adj: F.filter((f) => f.adj > 0).length / 50 }; }
  const ps = []; for (let j = 0; j < 50; j++) { const R = saTest(saPrep(saData(P, seed, rs * 100 + j + 1), P.rmo), P, true); if (R.ok) ps.push(R.p); }
  return { fam: false, ps, pw: ps.length ? ps.filter((p) => p < P.alpha).length / ps.length : NaN };
}
const saOkT = (P) => (P.sc === "ind" ? (P.vr === "neq" ? ["welch"] : ["student", "welch"]) : P.sc === "pair" ? ["paired"] : P.sc === "g3" ? ["anova"] : P.dist === "norm" ? ["pearson", "spearman"] : ["spearman"]);
const f2 = (v) => (Number.isFinite(v) ? v.toFixed(2).replace("-", MINUS) : "—"), aS = (a) => String(a).replace(/^0/, "");
const saStat = (R, test) => (!R?.ok ? "—" : R.stat === "F" ? `F(${R.df[0]}, ${R.df[1]}) = ${f2(R.v)}` : R.stat === "t" ? `t(${test === "welch" ? nf(R.df, 1) : R.df}) = ${f2(R.v)}` : `${R.stat}(${R.df}) = ${n2(R.v)}`);
// тайлангийн мөрийн 4 хувилбар: [зөв, df буруу, p буруу, дутуу]
function saRep(R, P) {
  const es = R.stat === "t" ? `, ${R.es[0]} = ${f2(R.es[1])}` : R.stat === "F" ? `, η² = ${n2(R.es[1])}` : "", ok = saStat(R, P.test) + `, ${pEq(R.p)}${es}`;
  const dfW = R.stat === "F" ? `F(${R.df[0]}, ${R.df[1] + R.df[0] + 1}) = ${f2(R.v)}` : R.stat === "t" ? `t(${P.test === "welch" ? R.n - 2 : P.test === "paired" ? R.df + 1 : R.n}) = ${f2(R.v)}`
    : `${R.stat}(${R.df + 2}) = ${n2(R.v)}`;
  const pw = R.p < 0.001 ? "p = .000" : "p = " + pAPA(R.p2 === R.p ? R.p / 2 : R.p2), head = saStat(R, P.test);
  return [ok, `${dfW}, ${pEq(R.p)}${es}`, `${head}, ${pw}${es}`, `${R.stat} = ${R.stat === "r" || R.stat === "rs" ? n2(R.v) : f2(R.v)}, p ${R.p < P.alpha ? "<" : ">"} ${aS(P.alpha)}`];
}
M.stat = (X, K, B) => {
  let S = { seed: 1, rs: 0, task: 0, ok: 0 }, D = null, E = null, A = null, Q = null, RS = null, dk = "", rk = "";
  const P = () => X.p, solved = () => [0, 1, 2, 3].filter((i) => S.ok & (1 << i)).length;
  const calc = () => { const p = P(), k = S.seed + JSON.stringify(p); if (k !== dk) { dk = k; D = saData(p, S.seed); E = saPrep(D, p.rmo); A = saTest(E, p, false); Q = saPow(p, D.T); }
    const k2 = k + "|" + S.rs + "|" + (S.task === 3 ? 1 : 0); if (k2 !== rk) { rk = k2; RS = S.rs ? saRes(p, S.seed, S.rs, S.task) : null; } };
  // даалгаврын асуулт ба 4 хувилбар (seed-ээр холино); зөв = хувилбар 0
  function quiz() {
    const p = P(), t = S.task, ord = rx(hash(S.seed, "opt", t)).shuffle([0, 1, 2, 3]);
    if (t === 0) return { q: `«${SA.SN[p.sc]}», тархалт ${SA.DN[p.dist]}, дисперс ${p.vr === "eq" ? "ойролцоо" : "ялгаатай"} — самбарын өгөгдөлд аль тест тохирох вэ? «Тест» талбараас сонгоод «Шалгах» дарна.`, o: null };
    if (t === 1) { if (!A.ok) return { q: "Эхлээд өгөгдөлд тохирох тест сонгоно уу — тайлангийн мөр түүний үр дүнгээс бүрдэнэ.", o: null };
      const o = saRep(A, p); return { q: `${SA.TN[p.test]}-ийн үр дүнг сэтгэл судлалын тайлангийн хэлбэрээр (статистик, df, p, нөлөөний хэмжээ) зөв бичсэн мөр аль нь вэ?`, o: ord.map((i) => o[i]), c: ord.indexOf(0) }; }
    if (t === 2) { const pp = { ...p, sc: "pair", vr: "eq" }, Ep = saPrep(saData(pp, S.seed), false), w = saTest(Ep, { ...pp, test: "welch", tail: "two" }, true), pr = saTest(Ep, { ...pp, test: "paired", tail: "two" },
      true);
      const o = [`Ижил хүмүүсийг хоёр удаа хэмжсэн — хосолсон t хэрэглэнэ: хүн хоорондын хэлбэлзэл хасагдаж ${pEq(pr.p)}`, "Түүвэр хэт бага — оролцогчийн тоог нэмэхээс өөр арга байхгүй",
        `Нэг талт тест хэрэглэвэл хангалттай (${pEq(w.p / 2)})`, "Шинжилгээ зөв — өмнө, хойно хэмжилтийг бие даасан бүлэг гэж үзэж болно"];
      return { q: `Судлаач ${p.n} оролцогчийг сургалтын өмнө ба дараа хэмжээд Уэлчийн бие даасан t-тестээр «нөлөөгүй» гэж дүгнэв (${pEq(w.p)}). Юу буруу вэ?`, o: ord.map((i) => o[i]), c: ord.indexOf(0) }; }
    const a = p.alpha, o = [pct(1 - (1 - a) ** 20, 0), pct(a, 0), pct((1 - a) ** 20, 0), pct(Math.min(1, 20 * a), 0)];
    return { q: `Бодит нөлөөгүй 20 хос бүлгийг α = ${aS(a)}-аар засваргүй шалгав. Дор хаяж нэг «ач холбогдолтой» (санамсаргүй эерэг) үр дүн гарах магадлал хэд вэ?`, o: ord.map((i) => o[i]), c: ord.indexOf(0) };
  }
  const fam = () => saFam(P(), S.seed, 0);
  // 3D: суурь, ширээн дээрх цэгэн үүл (бүлэг = багана, хос = холбоос), бүлгийн дундажийн хавтан, самбар
  K.put(K.plate(16, 7.2, "#d5dce6"), 0, 0, 0); K.put(K.sculpt("statbase", (s) => s.rbox(10, 0.14, 1.7, 0.05, 0, 0, 0, "#334155")), 0, 0.12, 2.35);
  const DOT = K.inst(K.ballGeo(), 200), LNK = K.inst(K.rodGeo(), 60), MEAN = K.inst(K.boxGeo(), 3);
  const LB = ["А", "Б", "В", "Өмнө", "Хойно", "X", "Y"].map((s) => { const t = K.text(s, { h: 0.28, size: 64, color: "#f8fafc" }); t.rotation.x = -Math.PI / 2; K.put(t, 0, 0.27, 3.0); t.visible = false; return t; });
  const D3 = B.dash({ w: 13.4, h: 4.8, at: [0, 0, -2.7], y: 0.22, cols: 3, rows: 2, title: "Статистик шинжилгээ" });
  function scene() {
    DOT.clear(); LNK.clear(); MEAN.clear(); LB.forEach((t) => (t.visible = false)); const p = P(), y0 = 0.4, yh = 2.1, all = D.sc === "cor" ? D.x.concat(D.y) : D.g.flat();
    const lo = Math.min(...all), hi = Math.max(...all), Y = (v) => y0 + (v - lo) / ((hi - lo) || 1) * yh, col = (bad, c) => (bad ? (p.rmo ? "#94a3b8" : "#dc2626") : c); let k = 0;
    if (D.sc === "cor") { const b = new Set(E.out), xl = Math.min(...D.x), xh = Math.max(...D.x);
      D.x.forEach((v, i) => { DOT.set(k, -3.2 + (v - xl) / ((xh - xl) || 1) * 6.4, Y(D.y[i]), 2.35, 0.08); DOT.color(k++, col(b.has(i), "#7c3aed")); });
      LB[5].position.set(3.6, 0.27, 2.95); LB[6].position.set(-3.6, 0.27, 2.0); LB[5].visible = LB[6].visible = true; return; }
    const G = D.g.length, gx = (j) => (j - (G - 1) / 2) * (D.sc === "pair" ? 3.2 : 3), pair = D.sc === "pair", bp = new Set(pair ? E.out : []);
    D.g.forEach((a, j) => { const bj = new Set(pair ? [] : E.out[j] || []);
      a.forEach((v, i) => { if (k >= 200) return; const jx = ((i * 0.618034) % 1 - 0.5) * (pair ? 0.5 : 1.1), jz = (((i * 0.381966) % 1) - 0.5) * 0.5; DOT.set(k, gx(j) + jx, Y(v), 2.35 + jz, 0.075);
        DOT.color(k++, col(bj.has(i) || bp.has(i), SA.C[j])); });
      const eg = E.g[j]; if (eg.length) { MEAN.set(j, gx(j), Y(st.mean(eg)) - 0.025, 2.35, pair ? 0.8 : 1.4, 0.05, 0.14); MEAN.color(j, "#facc15"); }
      const t = LB[pair ? 3 + j : j]; t.position.set(gx(j), 0.27, 3.0); t.visible = true; });
    if (pair) for (let i = 0; i < Math.min(60, D.g[0].length); i++) { const jz = (((i * 0.381966) % 1) - 0.5) * 0.5, jx = ((i * 0.618034) % 1 - 0.5) * 0.5;
      LNK.seg(i, [gx(0) + jx, Y(D.g[0][i]), 2.35 + jz], [gx(1) + jx, Y(D.g[1][i]), 2.35 + jz], 0.012); LNK.color(i, D.g[1][i] >= D.g[0][i] ? "#16a34a" : "#dc2626"); }
  }
  const gName = (j) => (D.sc === "pair" ? ["Өмнө", "Хойно"][j] : SA.L[j]);
  D3.tile(0, 0, 2, 1, (c, x, y, w, h) => { if (D.sc === "cor") { const b = new Set(E.out), f = lfit(E.x.map((v, i) => [v, E.y[i]]));
      B.draw.scatter(c, x, y, w, h, D.x.map((v, i) => [v, D.y[i], b.has(i) ? (P().rmo ? 2 : 1) : 0]), { cc: ["#7c3aed", "#dc2626", "#94a3b8"], line: f ? [f.a, f.b] : null, xl: "X, оноо", yl: "Y, оноо", s: 19 }); return;
        }
    B.draw.boxplot(c, x, y, w, h, E.g.map((a, j) => ({ n: `${gName(j)} (n = ${a.length})`, v: a, c: SA.C[j] })), { pts: true, s: 19 }); }, "Өгөгдөл (оноо)");
  D3.tile(2, 0, 1, 1, (c, x, y, w, h) => B.draw.tablex(c, x, y, w, h, { cols: ["", SA.TN[P().test]], rows: A.ok ? [["Статистик", saStat(A, P().test)], ["p", pAPA(A.p)], ["Нөлөө",
    `${A.es[0]} = ${A.stat === "t" ? f2(A.es[1]) : n2(A.es[1])}`],
    ["95 % завсар", A.ci ? `[${nf(A.ci[0], 2)}; ${nf(A.ci[1], 2)}]` : "—"], ["Шийдвэр", A.sig ? "H₀-г няцаав" : "Няцаасангүй"]] : [["Тест", "Тохирохгүй"]] }, { s: 19, hl: (r, c2,
      v) => (v === "H₀-г няцаав" ? "#dcfce7" : v === "Тохирохгүй" ? "#fee2e2" : null) }), "Үр дүн");
  D3.tile(0, 1, 1, 1, (c, x, y, w, h) => { const dg = diag(); B.draw.tablex(c, x, y, w, h, { cols: ["", "n", "M", "SD", "JB p"], rows: dg.rows.concat(dg.lev ? [["Левен", "", "", `F ${nf(dg.lev.F, 2)}`,
    pAPA(dg.lev.p)]] : []) }, { s: 18 }); }, "Шалгуур");
  D3.tile(1, 1, 1, 1, (c, x, y, w, h) => {
    if (S.task === 3) { const f = fam(), a = P().alpha; B.draw.cols(c, x, y, w, h, f.ps.map((q, i) => [String(i + 1), q, q < a ? "#dc2626" : "#94a3b8"]), { yr: [0, 1], lines: [{ y: a, n: "α" }], s: 16 }); return; }
    if (!RS) { tx(c, "«Дахин түүвэрлэх» — 50 шинэ түүвэр", x + w / 2, y + h / 2, { s: 20, a: "center", c: "#64748b", max: w - 16 }); return; }
    const cnt = new Array(20).fill(0); RS.ps.forEach((q) => cnt[Math.min(19, Math.floor(q * 20))]++); B.draw.hist(c, x, y, w, h, { edges: [...Array(21).keys()].map((i) => i / 20), counts: cnt }, { s: 17,
      c: "#7c3aed" }); },
    S.task === 3 ? "20 тестийн p" : "p-ийн тархалт");
  D3.tile(2, 1, 1, 1, (c, x, y, w, h) => B.draw.kpi(c, x, y, w, h, { n: `Даалгавар ${S.task + 1}/4`, v: `${solved()}/4 шийдсэн`, light: S.ok & (1 << S.task) ? "ok" : null }), "Явц");
  function diag() { const V = D.sc === "cor" ? [["X", E.x], ["Y", E.y]] : E.g.map((a, j) => [gName(j), a]);
    if (D.sc === "pair") V.push(["Ялгавар", E.g[1].map((v, i) => v - E.g[0][i])]); const jp = V.map((q) => jb(q[1]).p);
    return { rows: V.map((q, i) => [q[0], q[1].length, nf(avg(q[1]), 1), nf(sdv(q[1]), 1), pAPA(jp[i])]), jmin: Math.min(...jp), lev: D.sc === "cor" || D.sc === "pair" ? null : levene(E.g) }; }
  function chart() {
    const p = P();
    if (S.task === 3 && RS) { X.chartCfg({ x: "", y: "≥ 1 санамсаргүй эерэг, %", lines: [{ y: p.alpha * 100, n: "α", c: "#e11d48" }] });
      X.bars([["Засваргүй", +(RS.raw * 100).toFixed(1), "#dc2626"], [p.corr === "none" ? "Засвар үгүй" : p.corr === "bonf" ? "Бонферрони" : "Холм", +(RS.adj * 100).toFixed(1), "#16a34a"]]); return; }
    if (RS && !RS.fam) { const cnt = new Array(10).fill(0); RS.ps.forEach((q) => cnt[Math.min(9, Math.floor(q * 10))]++); X.chartCfg({ x: "p (50 түүвэр)", y: "Тоо", lines: [] });
      X.bars(cnt.map((v, i) => [aS((i / 10).toFixed(1)), v, i === 0 ? "#dc2626" : "#7c3aed"])); return; }
    if (D.sc === "cor") { const sp = saTest(E, { ...p, test: "spearman" }, true), pe = saTest(E, { ...p, test: "pearson" }, true); X.chartCfg({ x: "Коэффициент", y: "r", lines: [] });
      X.bars([["Пирсоны r", +pe.v.toFixed(3), "#7c3aed"], ["Спирменийн ρ", +sp.v.toFixed(3), "#0891b2"]]); return; }
    X.chartCfg({ x: "Бүлэг", y: "Дундаж оноо", lines: [] }); X.bars(E.g.map((a, j) => [gName(j), +(avg(a) || 0).toFixed(2), SA.C[j]]));
  }
  function ui() {
    const p = P(), z = quiz(), done = S.ok & (1 << S.task), post = A.ok && A.post ? condTbl(["Хос", "Ялгаа", "df", "p", p.corr === "none" ? "p (засваргүй)" : `p (${p.corr === "bonf" ? "Бонферрони" : "Холм"})`],
      A.post.map((q) => [`${SA.L[q.j]} − ${SA.L[q.i]}`, nf(q.diff, 1), nf(q.df, 1), pAPA(q.p), pAPA(q.pa)])) : "";
    const notes = [!A.ok ? `<b>Тест тохирохгүй:</b> ${A.why}` : "", A.ok && p.test === "welch" ? "Уэлчийн df бутархай (Уэлч–Саттертуэйт) — бүхэлчилж бичихгүй." : "",
      E.rm ? `Гажуу утга (медиан ± 3·MAD) ${E.rm} хасагдсан.` : E.out.flat().length ? "Гажуу утга (улаан) илэрсэн — «Гажуу утга хасах»-аар хасаж болно." : "",
      p.tail === "one" && p.test === "anova" ? "F тест нэг чиглэлгүй — нэг талт сонголт хамаарахгүй." : "", RS && !RS.fam ? `50 шинэ түүврийн ${pct(RS.pw, 0)} нь p < ${aS(p.alpha)} (эмпирик чадал).` : "",
      RS && RS.fam ? `50 удаагийн 20 тестийн багцын ${pct(RS.raw, 0)}-д засваргүй, ${pct(RS.adj, 0)}-д засвартай үед санамсаргүй эерэг гарсан.` : ""].filter(Boolean);
    K.ui(`<p style="margin:4px 0;font-size:13px"><b>Даалгавар ${S.task + 1}/4 — ${esc(SA.T[S.task])}${done ? " ✓" : ""}.</b> ${esc(z.q)}</p>`
      + (z.o ? `<p style="margin:4px 0;font-size:13px">${z.o.map((s,
        i) => `<b>${SA.LT[i]}.</b> ${esc(s)}`).join("<br>")}</p><p style="margin:4px 0;font-size:12px;color:#64748b">«Хариулт»-аас үсгийг сонгоод «Шалгах» дарна.</p>` : "")
      + (S.task === 3 ? `<p style="margin:4px 0;font-size:13px">Энэ багцад засваргүй ${fam().raw}, засвартай ${fam().adj} тест «ач холбогдолтой».</p>` : "")
      + post + (notes.length ? `<p style="margin:4px 0;font-size:13px">${notes.join(" ")}</p>` : "") + `<p style="margin:4px 0;font-size:12px;color:#64748b">Сургалтын зохиомол өгөгдөл.</p>`);
  }
  function refresh() { calc(); scene(); D3.dirty(); ui(); chart(); }
  // даалгаварт орох: 1-д дүр зургийг seed-ээр сугална, 3-т хосолсон өгөгдөл + бие даасан тест
  function enter() { const p = P();
    if (S.task === 0) { const m = SA.MIX[rx(hash(S.seed, "t1")).int(0, SA.MIX.length - 1)]; X.setParam("sc", m[0]); X.setParam("vr", m[1]); X.setParam("dist", m[2]); X.setParam("test", "student"); X.setParam("rmo",
      false); }
    if (S.task === 2) { X.setParam("sc", "pair"); X.setParam("test", "welch"); X.setParam("tail", "two"); if (p.dist === "outl") X.setParam("dist", "norm"); } }
  function check() {
    const p = P(), z = quiz(), t = S.task; let good, why;
    if (t === 0) { const okT = saOkT(p); good = okT.includes(p.test);
      why = p.sc === "ind" ? (p.vr === "neq" ? `дисперс ялгаатай, бүлгийн хэмжээ тэнцүү биш (Левен ${pEq(diag().lev?.p)}) — Стьюдентийн нэгтгэсэн дисперс буруу тул Уэлчийн t (df бутархай).`
        : "2 бие даасан бүлэг, дисперс ойролцоо — Стьюдентийн t; Уэлчийн t ч адил зөв (тэнцүү дисперст бараг ижил).") : p.sc === "pair" ? "ижил хүмүүсийн 2 хэмжилт — хосолсон t (ялгаврын нэг түүвэр)."
        : p.sc === "g3" ? "3 бүлэг — дисперсийн шинжилгээ; дараа нь засвартай хос харьцуулалт. 3 удаагийн t-тест α-г өсгөнө."
        : p.dist === "norm" ? "2 тоон хэмжигдэхүүн, хэвийн — Пирсоны r (Спирмен ч болно, гэхдээ бага чадалтай)."
        : `тархалт ${SA.DN[p.dist]} — зэрэглэлийн Спирменийн ρ гажуу утга, хазайлтад тогтвортой.`; }
    else { if (!z.o) { X.note("Эхлээд өгөгдөлд тохирох тест сонгоно уу", true); return; } good = +p.ans === z.c;
      why = t === 1 ? "статистик (df), p-г «< .001» хэлбэрээр (.000 биш), нөлөөний хэмжээг бичнэ; Уэлчийн df бутархай, хоёр талт p-г хоёр талт гэж."
        : t === 2 ? "өмнө–хойно хэмжилт хамааралтай: хүн хоорондын их хэлбэлзэл бие даасан тестийн стандарт алдааг өсгөдөг; хосолсон t ялгаврыг шинжилж үүнийг хасна."
          : `P(≥ 1) = 1 − (1 − α)^20 = ${pct(1 - (1 - p.alpha) ** 20, 0)}. Бонферрони (α/20) эсвэл Холмын засвар энэ магадлалыг α-д барина — «Олон харьцуулалтын засвар»-аар шалга.`; }
    if (good) { S.ok |= 1 << t; X.step(3); if (solved() === 4) X.step(4); }
    X.result(`<b>${good ? "Зөв" : "Буруу"}</b> — даалгавар ${t + 1}: ${esc(SA.T[t])}.${good ? `<br><b>Яагаад:</b> ${esc(why)}` : " Өгөгдөл, шалгуурын хүснэгт, тестийн нөхцлийг дахин хар."}${noteR}`);
    X.row([t + 1, A.ok ? SA.TN[p.test] : "—", saStat(A, p.test), A.ok ? pAPA(A.p) : "—", A.ok ? `${A.es[0]} = ${nf(A.es[1], 2)}` : "—", good ? "зөв" : "буруу"]); refresh();
  }
  return {
    title: "t-тест, дисперсийн шинжилгээ, корреляц",
    goal: "Дүр зурагт тохирох <b>тестийг сонгож</b>, статистик, df, p, нөлөөний хэмжээ, завсрыг уншиж, тайлангийн мөр бичнэ; олон харьцуулалтын санамсаргүй эерэгийг засварлана.",
    kit: ["Бүлгийн цэгэн үүл ширээн дээр (хос хэмжилт холбоостой)", "Шинжилгээний самбар: өгөгдөл, үр дүн, шалгуур, p-ийн тархалт", "Сургалтын зохиомол өгөгдөл (seed)", "4 даалгавар"],
    theory: "<p><b>t-тест:</b> Стьюдент t = (M₂ − M₁)/(s<sub>p</sub>√(1/n₁ + 1/n₂)), df = n₁ + n₂ − 2 — дисперс тэнцүү гэж үзнэ. Уэлч: SE = √(s₁²/n₁ + s₂²/n₂), "
      + "df = (s₁²/n₁ + s₂²/n₂)²/[(s₁²/n₁)²/(n₁ − 1) + (s₂²/n₂)²/(n₂ − 1)] — бутархай. Хосолсон: ялгаврын нэг түүврийн t, df = n − 1, d<sub>z</sub> = M<sub>d</sub>/s<sub>d</sub>.</p>"
      + "<p><b>Дисперсийн шинжилгээ:</b> F = MS<sub>хооронд</sub>/MS<sub>дотор</sub>, η² = SS<sub>хооронд</sub>/SS<sub>нийт</sub>; дараах хос харьцуулалтад p-г засна. "
      + "<b>Корреляц:</b> Пирсоны r (шугаман, гажуу утгад мэдрэг), Спирменийн ρ (зэрэглэлийн); t = r√((n − 2)/(1 − r²)), завсар — Фишерийн z.</p>"
      + "<p><b>Олон харьцуулалт:</b> m бие даасан тэг тестэд P(≥ 1 санамсаргүй эерэг) = 1 − (1 − α)<sup>m</sup> (20 тест, α = .05 → 64 %). Бонферрони p·m, Холм — алхамт (m − k + 1)·p<sub>(k)</sub>.</p>"
      + "<p><b>Тайлан:</b> t(37.4) = 2.31, p = .026, d = 0.71 — p &lt; .001 бол «p &lt; .001» (.000 биш). Шалгуур: Левен (дисперс), Жарке–Бера (хэвийн байдал). Гажуу утга — медиан ± 3·MAD.</p>",
    steps: ["Дүр зураг, n, тархалт, дисперсийг сонгож өгөгдлийг самбараас харна.", "Тест, α, нэг/хоёр талт, гажуу утга хасахыг тохируулж статистик, df, p, нөлөөний хэмжээг уншина.",
      "«Дахин түүвэрлэх» дарж 50 шинэ түүврийн p-ийн тархалт (эмпирик чадал)-ыг харна.", "Даалгаврыг «Шалгах»-аар шийдэж, «Дараагийн даалгавар»-аар шилжинэ.", "4 даалгаврыг бүгдийг зөв шийднэ."],
    params: [{ k: "sc", n: "Дүр зураг", opts: Object.entries(SA.SN), v: "ind" }, { k: "n", n: "n (бүлэг/хос бүрд)", min: 12, max: 60, step: 4, v: 24 },
      { k: "dist", n: "Тархалт", opts: [["norm", "Хэвийн"], ["skew", "Хазайсан"], ["outl", "Гажуу утгатай"]], v: "norm" }, { k: "vr", n: "Дисперс", opts: [["eq", "Тэнцүү"], ["neq", "Тэнцүү биш"]], v: "eq" },
      { k: "test", n: "Тест", opts: Object.entries(SA.TN), v: "welch" }, { k: "alpha", n: "α", opts: [[0.01, ".01"], [0.05, ".05"], [0.1, ".10"]], v: 0.05 },
      { k: "tail", n: "Тал", opts: [["two", "Хоёр талт"], ["one", "Нэг талт (Б > А)"]], v: "two" }, { k: "rmo", n: "Гажуу утга хасах (медиан ± 3·MAD)", bool: true, v: false },
      { k: "corr", n: "Олон харьцуулалтын засвар", opts: [["none", "Үгүй"], ["bonf", "Бонферрони"], ["holm", "Холм"]], v: "holm" },
      { k: "ans", n: "Хариулт", opts: SA.LT.map((s, i) => [i, s]), v: 0 }],
    actions: [{ k: "check", n: "Шалгах", icon: "check", pri: true }, { k: "next", n: "Дараагийн даалгавар", icon: "play" }, { k: "resample", n: "Дахин түүвэрлэх (50)", icon: "zap" }, { k: "new", n: "Шинэ seed",
      icon: "shuffle" }],
    chart: { x: "Бүлэг", y: "Дундаж оноо", type: "bar", series: [{ n: "Дундаж" }] },
    cols: ["Даалгавар", "Тест", "Статистик", "p", "Нөлөө", "Дүгнэлт"],
    view: B.stage(16, 7.2, { h: 5.2 }),
    reset() { S = { seed: seed0(), rs: 0, task: 0, ok: 0 }; X.clearRows(); refresh(); },
    onParam() { refresh(); X.step(0); if (A.ok) X.step(1); },
    onAction(k) {
      if (k === "check") { check(); return; }
      if (k === "resample") { S.rs = Math.min(999, S.rs + 1); refresh(); X.step(2); return; }
      if (k === "next") { S.task = (S.task + 1) % 4; S.rs = 0; enter(); X.result(null); refresh(); return; }
      if (k === "new") { S.seed = seed0(); S.rs = 0; enter(); X.result(null); refresh(); }
    },
    read() { calc(); const p = P(), dg = diag();
      return [[SA.TN[p.test], A.ok ? saStat(A, p.test) : "тохирохгүй"], ["p", A.ok ? `${pAPA(A.p)} (${p.tail === "one" && p.test !== "anova" ? "нэг" : "хоёр"} талт)` : "—"],
        ["Нөлөөний хэмжээ", A.ok ? `${A.es[0]} = ${A.stat === "t" ? f2(A.es[1]) : n2(A.es[1])}` : "—"], ["95 %-ийн завсар", A.ok && A.ci ? `[${nf(A.ci[0], 2)}; ${nf(A.ci[1], 2)}]` : "—"],
        ["Шалгуур: Левен / Жарке–Бера (хамгийн бага) p", `${dg.lev ? pAPA(dg.lev.p) : "—"} / ${pAPA(dg.jmin)}`],
        ["Чадал: бодит нөлөөнд / эмпирик (50 түүвэр)", `${Number.isFinite(Q) ? pct(Q, 0) : "—"} / ${RS && !RS.fam ? pct(RS.pw, 0) : "—"}`],
        ["Даалгавар", `${S.task + 1}/4 · шийдсэн ${solved()}`]]; },
    snap: () => pack(S),
    load(s) { const o = JSON.stringify(S); keep(S, s); S.seed = clamp(Math.floor(fin(S.seed, 1)), 1, 2147483647); S.rs = clamp(Math.floor(fin(S.rs)), 0, 999); S.task = clamp(Math.floor(fin(S.task)), 0, 3);
      S.ok = clamp(Math.floor(fin(S.ok)), 0, 15); if (JSON.stringify(S) !== o) refresh(); },
  };
};
M.stat.model = { data: saData, prep: saPrep, test: saTest, pow: saPow, fam: saFam, res: saRes, rep: saRep, okT: saOkT, padj, SA };

/* ======================= viz — үр дүнгийн дүрслэл, алдааны шугам [Ш] =======================
   2×2 туршилт (А × Б), нүд бүрд n = 20 оролцогч (оролцогч бүр 40 оролдлогын дундаж). Бүлэг хоорондын: оролцогч бүр нэг нүдэнд (хүний нөлөө SD 8.5 + алдаа 5);
   бүлэг доторх (dz — нэмэлт): 20 оролцогч 4 нүдэнд, хүн хоорондын хэлбэлзэл их (SD 12) + алдаа 5. Хоёр оройт: хүний нөлөө ±9 + N(0, 3); гажуу: нүд бүрт +35.
   SE = SD/√(оролцогч) — оролдлогын тоогоор биш. Бүлэг доторх завсар (Кузино–Мори): y′ = y − хүний дундаж + нийт дундаж, SE′·√(k/(k − 1)), k = 4.
   Даалгавар 1–2-т төлөвлөсөн нөлөө заавал харагдахаар өгөгдлийн дэд seed-ийг ≤ 20 удаа дахин сугална. snap {seed, task, ok}. */
const VZ = { C: ["#2563eb", "#f97316"], N: ["А1Б1", "А1Б2", "А2Б1", "А2Б2"], n: 20, tr: 40, LT: ["А", "Б", "В", "Г"],
  EB: { sd: "Стандарт хазайлт (SD)", se: "Стандарт алдаа (SE)", ci: "95 %-ийн завсар", wci: "Бүлэг доторх 95 %-ийн завсар" },
  G: { bar: "Багана", pt: "Цэг + алдааны шугам", box: "Хайрцаг", dotbox: "Цэгэн үүл + хайрцаг", ix: "Харилцан үйлчлэлийн шугам" },
  T: ["Алдааны шугамын төрлийг таних", "«Завсар давхцвал ач холбогдолгүй» гэсэн буруу ойлголт", "Харилцан үйлчлэл байгаа эсэх", "Бүлэг доторх загварт зөв завсар", "Төөрөгдүүлэх графикийг засах"] };
function vzMeans(seed, task) { const R = rx(hash(seed, "mu")), ixv = R.bern(0.5) ? 5 : 0;
  if (task === 1) return [50, 53, 57.4, 58]; if (task === 2) return R.bern(0.5) ? [50, 51, 52, 63] : [50, 55, 56, 61]; return [50, 54, 56, 60 + ixv]; }
function vzGen(P, seed, task, r) {
  const R = rx(hash(seed, "vz", task, r)), mu = vzMeans(seed, task), w = P.dz === "within", n = VZ.n, cells = [[], [], [], []];
  const u = () => (P.data === "bimod" ? (R.bern(0.5) ? 9 : -9) + R.norm(0, 3) : R.norm(0, w ? 12 : 8.5));
  if (w) for (let p = 0; p < n; p++) { const up = u(); for (let c = 0; c < 4; c++) cells[c].push(mu[c] + up + R.norm(0, 5)); }
  else for (let c = 0; c < 4; c++) for (let p = 0; p < n; p++) cells[c].push(mu[c] + u() + R.norm(0, 5));
  if (P.data === "outl") for (let c = 0; c < 4; c++) cells[c][0] += 35;
  return { cells, w, mu, r };
}
// нүдний статистик, алдааны шугам, 2×2 дисперсийн шинжилгээ (бүлэг доторх — оролцогчийн контрастын t, F = t²)
function vzStat(D, tq) {
  const n = VZ.n, k = 4, C = D.cells.map((a) => { const m = st.mean(a), sd = st.sd(a), se = sd / Math.sqrt(n); return { v: a, m, sd, se, ci: tq * se, wci: tq * se }; });
  if (D.w) { const pm = [...Array(n).keys()].map((p) => (D.cells[0][p] + D.cells[1][p] + D.cells[2][p] + D.cells[3][p]) / 4), g = st.mean(pm);
    C.forEach((q, c) => { const z = D.cells[c].map((v, p) => v - pm[p] + g); q.wci = tq * st.sd(z) / Math.sqrt(n) * Math.sqrt(k / (k - 1)); }); }
  const m = C.map((q) => q.m), F = {};
  if (D.w) { const con = { A: [-0.5, -0.5, 0.5, 0.5], B: [-0.5, 0.5, -0.5, 0.5], AB: [1, -1, -1, 1] };
    for (const [e, cv] of Object.entries(con)) { const d = [...Array(n).keys()].map((p) => cv.reduce((s, w2, c) => s + w2 * D.cells[c][p], 0)), q = tFast(d, d.map(() => 0), true); F[e] = { F: q.t * q.t, df: [1, n - 1],
      p: q.p }; } }
  else { const G = st.mean(m), A = [(m[0] + m[1]) / 2, (m[2] + m[3]) / 2], Bm = [(m[0] + m[2]) / 2, (m[1] + m[3]) / 2], dfw = 4 * (n - 1);
    const ssw = D.cells.reduce((s, a, c) => s + a.reduce((t, v) => t + (v - m[c]) ** 2, 0), 0), msw = ssw / dfw;
    const ss = { A: 2 * n * A.reduce((s, v) => s + (v - G) ** 2, 0), B: 2 * n * Bm.reduce((s, v) => s + (v - G) ** 2, 0), AB: n * m.reduce((s, v, c) => s + (v - A[c >> 1] - Bm[c & 1] + G) ** 2, 0) };
    for (const e of ["A", "B", "AB"]) { const f = msw > 0 ? ss[e] / msw : 0; F[e] = { F: f, df: [1, dfw], p: clamp(1 - st.fCdf(f, 1, dfw), 0, 1) }; } }
  const pd = D.w ? tFast(D.cells[2], D.cells[0], true).p : tFast(D.cells[2], D.cells[0], false).p; // А2Б1 − А1Б1
  return { C, F, pd, over: Math.abs(C[2].m - C[0].m) < C[0].ci + C[2].ci };
}
function vzData(P, seed, task, tq) {
  let D, S; for (let r = 0; r < 20; r++) { D = vzGen(P, seed, task, r); S = vzStat(D, tq);
    if (task === 1 ? S.over && S.pd < 0.05 : task === 2 ? (vzMeans(seed, 2)[3] === 63 ? S.F.AB.p < 0.05 : S.F.AB.p > 0.2) : true) break; }
  return { D, S };
}
const vzTicks = (lo, hi, n) => { const r = (hi - lo) / Math.max(1, n), p = 10 ** Math.floor(Math.log10(r || 1)), s = [1, 2, 2.5, 5, 10].map((q) => q * p).find((q) => q >= r) || r, o = [];
  for (let v = Math.ceil(lo / s) * s; v <= hi + 1e-9 && o.length < 30; v += s) o.push(+v.toFixed(6)); return o; };
// гол график: g (bar/pt/box/dotbox/ix), алдааны шугам eb, y0, ind; myst — шугамын төрлийг нууна
function vzDraw(c, x, y, w, h, S, p, eb, myst) {
  const fs = 21, L = 66, Bt = 50, Tp = 46, pw = w - L - 14, ph = h - Tp - Bt, X0 = x + L, Y0 = y + Tp, g = p.g, cl = S.C, show = g === "box" || g === "dotbox" || p.ind;
  const vals = cl.flatMap((q) => (show ? q.v : [])).concat(cl.flatMap((q) => [q.m - q[eb], q.m + q[eb]])); let lo = Math.min(...vals), hi = Math.max(...vals); const pad = (hi - lo) * 0.08 || 1;
  lo -= pad; hi += pad; if (p.y0) lo = Math.min(0, lo); const Y = (v) => Y0 + ph - (clamp(v, lo, hi) - lo) / ((hi - lo) || 1) * ph;
  c.save(); c.lineWidth = 1; for (const v of vzTicks(lo, hi, Math.max(3, Math.round(ph / 70)))) { c.strokeStyle = "#e2e8f0"; c.beginPath(); c.moveTo(X0, Y(v)); c.lineTo(X0 + pw, Y(v)); c.stroke();
    tx(c, nf(v, 0), X0 - 8, Y(v), { s: fs * 0.85, a: "right", c: "#475569" }); }
  c.strokeStyle = "#64748b"; c.lineWidth = 2; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X0, Y0 + ph); c.lineTo(X0 + pw, Y0 + ph); c.stroke();
  if (!p.y0 && lo > 0) { c.strokeStyle = "#dc2626"; c.beginPath(); c.moveTo(X0 - 8, Y0 + ph - 10); c.lineTo(X0 + 8, Y0 + ph - 16); c.moveTo(X0 - 8, Y0 + ph - 2); c.lineTo(X0 + 8, Y0 + ph - 8); c.stroke(); }
  const ix = g === "ix", xa = (a) => X0 + pw * (a ? 0.72 : 0.28), cx = (ci) => xa(ci >> 1) + (ix ? ((ci & 1) ? 7 : -7) : ((ci & 1) ? 1 : -1) * pw * 0.1), bw = pw * 0.14, base = p.y0 ? 0 : lo;
  const whisk = (X, q) => { const e = q[eb]; c.strokeStyle = "#0f172a"; c.lineWidth = 3; if (myst) c.setLineDash([6, 4]); c.beginPath(); c.moveTo(X, Y(q.m - e)); c.lineTo(X, Y(q.m + e)); c.moveTo(X - 9, Y(q.m - e));
    c.lineTo(X + 9, Y(q.m - e)); c.moveTo(X - 9, Y(q.m + e)); c.lineTo(X + 9, Y(q.m + e)); c.stroke(); c.setLineDash([]); };
  const dots = (X, q, col, sp) => { c.fillStyle = col; c.globalAlpha = 0.55; q.v.forEach((v, i) => { c.beginPath(); c.arc(X + ((i * 0.618034) % 1 - 0.5) * sp, Y(v), 4.5, 0, Math.PI * 2); c.fill(); }); c.globalAlpha = 1;
    };
  const box = (X, q, col, bwid) => { const s = [...q.v].sort((a, b) => a - b), q1 = st.quant(s, 0.25), md = st.quant(s, 0.5), q3 = st.quant(s, 0.75), iq = q3 - q1, wl = s.find((v) => v >= q1 - 1.5 * iq),
    wh = [...s].reverse().find((v) => v <= q3 + 1.5 * iq);
    c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.beginPath(); c.moveTo(X, Y(wl)); c.lineTo(X, Y(q1)); c.moveTo(X, Y(q3)); c.lineTo(X, Y(wh)); c.stroke(); c.globalAlpha = 0.45; c.fillStyle = col;
    c.fillRect(X - bwid / 2, Y(q3), bwid, Y(q1) - Y(q3)); c.globalAlpha = 1; c.strokeRect(X - bwid / 2, Y(q3), bwid, Y(q1) - Y(q3)); c.lineWidth = 4; c.beginPath(); c.moveTo(X - bwid / 2, Y(md)); c.lineTo(X + bwid / 2,
      Y(md)); c.stroke();
    if (g === "box") { c.fillStyle = "#b91c1c"; s.forEach((v) => { if (v < wl || v > wh) { c.beginPath(); c.arc(X, Y(v), 4, 0, Math.PI * 2); c.fill(); } }); } };
  if (ix) for (let b = 0; b < 2; b++) { c.strokeStyle = VZ.C[b]; c.lineWidth = 4; c.beginPath(); c.moveTo(cx(b), Y(cl[b].m)); c.lineTo(cx(2 + b), Y(cl[2 + b].m)); c.stroke(); }
  cl.forEach((q, ci) => { const X = cx(ci), col = VZ.C[ci & 1];
    if (g === "bar") { c.fillStyle = col; c.fillRect(X - bw / 2, Math.min(Y(q.m), Y(base)), bw, Math.abs(Y(base) - Y(q.m))); if (p.ind) dots(X, q, "#0f172a", bw * 0.8); whisk(X, q); }
    else if (g === "box" || g === "dotbox") { box(X, q, col, bw * (g === "dotbox" ? 0.6 : 1)); if (g === "dotbox" || p.ind) dots(X, q, col, bw * 0.9); }
    else { if (p.ind) dots(X, q, col, ix ? 20 : bw * 0.8); whisk(X, q); c.fillStyle = col; c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.beginPath(); c.arc(X, Y(q.m), 9, 0, Math.PI * 2); c.fill(); c.stroke(); } });
  [0, 1].forEach((a) => tx(c, `А${a + 1}`, xa(a), Y0 + ph + fs, { s: fs, a: "center", w: 800, c: "#0f172a" }));
  [0, 1].forEach((b) => { c.fillStyle = VZ.C[b]; c.fillRect(X0 + b * 90, y + 10, 16, 16); tx(c, `Б${b + 1}`, X0 + 22 + b * 90, y + 18, { s: fs * 0.9, c: "#0f172a", w: 700 }); });
  tx(c, g === "box" || g === "dotbox" ? "Хайрцаг: медиан, IQR, 1.5·IQR" : `Алдааны шугам: ${myst ? "?" : VZ.EB[eb]}`, X0 + pw, y + 18, { s: fs * 0.85, a: "right", c: myst ? "#b45309" : "#475569", max: pw - 200 });
  c.restore();
}
M.viz = (X, K, B) => {
  let S = { seed: 1, task: 0, ok: 0 }, V = null, vk = "", tq = st.tInv(0.975, VZ.n - 1);
  const P = () => X.p, solved = () => [0, 1, 2, 3, 4].filter((i) => S.ok & (1 << i)).length, myst = () => (S.task === 0 ? ["sd", "se", "ci"][rx(hash(S.seed, "myst")).int(0, 2)] : null);
  const ebOf = () => myst() || (P().eb === "wci" && P().dz !== "within" ? "ci" : P().eb);
  const calc = () => { const k = S.seed + "|" + S.task + "|" + JSON.stringify(P()); if (k !== vk) { vk = k; V = vzData(P(), S.seed, S.task, tq); } };
  function quiz() {
    const t = S.task, p = P(), ord = rx(hash(S.seed, "opt", t)).shuffle([0, 1, 2, 3]), St = V.S, f = (e) => `F(${St.F[e].df[0]}, ${St.F[e].df[1]}) = ${nf(St.F[e].F, 2)}, ${pEq(St.F[e].p)}`;
    if (t === 0) { const m = myst(), L = { sd: "Стандарт хазайлт (SD)", se: "Стандарт алдаа: SD/√20 (оролцогчийн тоо)", ci: "95 %-ийн завсар: t·SD/√20" };
      const o = [L[m], ...["sd", "se", "ci"].filter((q) => q !== m).map((q) => L[q]), `SD/√${VZ.n * VZ.tr} — оролдлогын нийт тоогоор хуваасан`];
      return { q: `Тасархай алдааны шугам аль нь вэ? Нүд бүрд ${VZ.n} оролцогч (тус бүр ${VZ.tr} оролдлогын дундаж); SD ба шугамын хагас урт «±» хүснэгтэд.`, o: ord.map((i) => o[i]), c: ord.indexOf(0) }; }
    if (t === 1) { const o = [`Давхцал нь ялгааны тестийг орлохгүй: А2Б1 − А1Б1-ийн ${V.D.w ? "хосолсон" : "Уэлчийн"} t-тестээр ${pEq(St.pd)}`, "Завсрууд давхцсан тул ялгаа ач холбогдолгүй (p > .05)",
        "Завсар давхцсан бол хоёр дундаж тэнцүү гэсэн үг", "Ач холбогдлыг стандарт хазайлтын шугам давхцаж буй эсэхээр шийднэ"];
      return { q: "А1Б1 ба А2Б1-ийн 95 %-ийн завсрууд давхцаж байна. Зөв дүгнэлт аль нь вэ?", o: ord.map((i) => o[i]), c: ord.indexOf(0) }; }
    if (t === 2) { const yes = St.F.AB.p < 0.05, o = yes ? [`Байна: Б-ийн нөлөө А1, А2-т ялгаатай (шугам зэрэгцээ биш), ${f("AB")}`, "Байхгүй: шугамууд огтлолцоогүй тул харилцан үйлчлэл байхгүй",
        "Байхгүй: хоёр гол нөлөө ач холбогдолтой бол харилцан үйлчлэл байж болохгүй", "Шугамын налуу чухал биш — зөвхөн гол нөлөөг харна"]
      : [`Нотлогдоогүй: шугамууд бараг зэрэгцээ (Б-ийн нөлөө А1, А2-т ойролцоо), ${f("AB")}`, "Байна: хоёр шугам хоёулаа өгсөж байгаа тул", "Байна: гол нөлөө ач холбогдолтой бол харилцан үйлчлэл бий",
        "Байна: хоёр шугам өөр өөр өндөрт байгаа тул"];
      return { q: "«Харилцан үйлчлэлийн шугам»-аар хар: А × Б харилцан үйлчлэл байгаа юу?", o: ord.map((i) => o[i]), c: ord.indexOf(0) }; }
    if (t === 3) return { q: "Бүлэг доторх загвар: ижил 20 оролцогч 4 нүдэнд. Энгийн 95 %-ийн завсар хүн хоорондын хэлбэлзлийг агуулж, нөхцлийн ялгааг далдална. «Алдааны шугам»-аас зөвийг сонгоод «Шалгах».", o: null };
    return { q: "Энэ график хоёр талаараа төөрөгдүүлж байна: багана 0-ээс эхлээгүй (ялгааг томруулна), хоёр оройт тархалтыг дундаж нууж байна. Графикийг засаад «Шалгах» (өгөгдөл хоёр оройт хэвээр).", o: null };
  }
  // 3D: самбар, ширээн дээрх 4 нүдний цэгэн үүл, дундаж (шар) ба алдааны шугам (бараан)
  K.put(K.plate(16, 7.2, "#d5dce6"), 0, 0, 0); K.put(K.sculpt("vizbase", (s) => s.rbox(10, 0.14, 1.7, 0.05, 0, 0, 0, "#334155")), 0, 0.12, 2.35);
  const DOT = K.inst(K.ballGeo(), 80), MEAN = K.inst(K.boxGeo(), 4), EBR = K.inst(K.rodGeo(), 4);
  const LB = VZ.N.map((s) => { const t = K.text(s, { h: 0.26, size: 64, color: "#f8fafc" }); t.rotation.x = -Math.PI / 2; K.put(t, 0, 0.27, 3.0); return t; });
  const D3 = B.dash({ w: 13.4, h: 5, at: [0, 0, -2.7], y: 0.22, cols: 3, rows: 2, title: "Үр дүнгийн дүрслэл (2 × 2)" });
  const x3 = (ci) => ((ci >> 1) ? 1 : -1) * 2.5 + ((ci & 1) ? 0.85 : -0.85);
  function scene() { const C = V.S.C, all = C.flatMap((q) => q.v), lo = Math.min(...all), hi = Math.max(...all), Y = (v) => 0.4 + (v - lo) / ((hi - lo) || 1) * 2.1, e = ebOf(); let k = 0;
    C.forEach((q, ci) => { q.v.forEach((v, i) => { DOT.set(k, x3(ci) + ((i * 0.618034) % 1 - 0.5) * 0.9, Y(v), 2.35 + (((i * 0.381966) % 1) - 0.5) * 0.5, 0.07); DOT.color(k++, VZ.C[ci & 1]); });
      MEAN.set(ci, x3(ci), Y(q.m) - 0.025, 2.35, 1.2, 0.05, 0.14); MEAN.color(ci, "#facc15"); EBR.seg(ci, [x3(ci) + 0.66, Y(q.m - q[e]), 2.35], [x3(ci) + 0.66, Y(q.m + q[e]), 2.35], 0.03); EBR.color(ci, "#0f172a");
      LB[ci].position.set(x3(ci), 0.27, 3.0); });
    for (let i = k; i < 80; i++) DOT.hide(i); }
  D3.tile(0, 0, 2, 2, (c, x, y, w, h) => vzDraw(c, x, y, w, h, V.S, P(), ebOf(), !!myst()), "График (сургалтын зохиомол өгөгдөл)");
  D3.tile(2, 0, 1, 1, (c, x, y, w, h) => { const e = ebOf(); B.draw.tablex(c, x, y, w, h, { cols: ["Нүд", "M", "SD", "±"], rows: V.S.C.map((q, ci) => [VZ.N[ci], nf(q.m, 1), nf(q.sd, 1), nf(q[e], 2)]) }, { s: 19 }); },
    "Нүд (n = 20)");
  D3.tile(2, 1, 1, 1, (c, x, y, w, h) => { const F = V.S.F; B.draw.tablex(c, x, y, w, h, { cols: [P().dz === "within" ? "Доторх" : "Хоорондын", "F", "p"], rows: [["А", nf(F.A.F, 2), pAPA(F.A.p)], ["Б", nf(F.B.F, 2),
    pAPA(F.B.p)], ["А × Б", nf(F.AB.F, 2),
    pAPA(F.AB.p)],
    ["Даалгавар", `${S.task + 1}/5`, `${solved()} ✓`]] }, { s: 19, hl: (r, c2, v) => (c2 === 2 && r < 3 && v !== "" && (v === "< .001" || +v < 0.05) ? "#dcfce7" : null) }); },
      "2 × 2 дисперсийн шинжилгээ");
  function ui() { const p = P(), z = quiz(), done = S.ok & (1 << S.task), C = V.S.C;
    const notes = [p.eb === "wci" && p.dz !== "within" ? "Бүлэг хоорондын загварт бүлэг доторх завсар энгийн 95 %-ийн завсартай ижил." : "",
      p.dz === "within" ? `Бүлэг доторх: энгийн завсар ±${nf(st.mean(C.map((q) => q.ci)), 1)}, бүлэг доторх ±${nf(st.mean(C.map((q) => q.wci)), 1)} — хүн хоорондын хэлбэлзэл хасагдсан.` : "",
      `SE = SD/√${VZ.n} (оролцогч) — оролдлогын тоо (${VZ.n * VZ.tr})-гоор хуваавал шугам ${nf(Math.sqrt(VZ.tr), 1)} дахин богиносно.`].filter(Boolean);
    K.ui(`<p style="margin:4px 0;font-size:13px"><b>Даалгавар ${S.task + 1}/5 — ${esc(VZ.T[S.task])}${done ? " ✓" : ""}.</b> ${esc(z.q)}</p>`
      + (z.o ? `<p style="margin:4px 0;font-size:13px">${z.o.map((s,
        i) => `<b>${VZ.LT[i]}.</b> ${esc(s)}`).join("<br>")}</p><p style="margin:4px 0;font-size:12px;color:#64748b">«Хариулт»-аас үсгийг сонгоод «Шалгах» дарна.</p>` : "")
      + `<p style="margin:4px 0;font-size:13px">${esc(notes.join(" "))}</p><p style="margin:4px 0;font-size:12px;color:#64748b">Сургалтын зохиомол өгөгдөл.</p>`); }
  function chart() { const e = ebOf(); X.chartCfg({ x: "Нүд", y: "Дундаж оноо" }); X.bars(V.S.C.map((q, ci) => [`${VZ.N[ci]} ±${nf(q[e], 1)}`, +q.m.toFixed(2), VZ.C[ci & 1]])); }
  function refresh() { calc(); scene(); D3.dirty(); ui(); chart(); }
  function enter() { const t = S.task, set = (o) => Object.entries(o).forEach(([k, v]) => X.setParam(k, v));
    if (t === 0) set({ dz: "between", g: "pt", ind: false, data: "norm" }); if (t === 1) set({ dz: "between", g: "pt", eb: "ci", ind: false, data: "norm" });
    if (t === 2) set({ g: "ix", eb: "ci" }); if (t === 3) set({ dz: "within", eb: "ci", g: "pt", ind: false }); if (t === 4) set({ g: "bar", y0: false, data: "bimod", ind: false, eb: "se" }); }
  function check() {
    const p = P(), t = S.task, z = quiz(); let good, why;
    if (z.o) { good = +p.ans === z.c; why = t === 0 ? `хагас урт ${nf(V.S.C[0][myst()], 2)}: SD = ${nf(V.S.C[0].sd, 1)}, SE = SD/√20 = ${nf(V.S.C[0].se, 2)}, 95 %-ийн завсар = t(19)·SE = ${nf(V.S.C[0].ci,
      2)}. SE-г оролцогчийн тоогоор хуваана — оролдлого нь бие даасан ажиглалт биш.`
      : t === 1 ? `95 %-ийн хоёр завсар ялгааны ойролцоогоор 2.8·SE-ээс бага бол давхцаж болох ч ялгаа ач холбогдолтой (${pEq(V.S.pd)}). Ялгааг шууд тестлэх эсвэл ялгааны завсрыг харуулна.`
        : `харилцан үйлчлэл = Б-ийн нөлөө А-ийн түвшнээс хамаарах эсэх; шугам огтлолцох шаардлагагүй, зэрэгцээ эсэх нь чухал — ${
          V.S.F.AB.p < 0.05 ? "энд зэрэгцээ биш" : "энд бараг зэрэгцээ"} (А × Б: ${pEq(V.S.F.AB.p)}).`; }
    else if (t === 3) { good = p.dz === "within" && p.eb === "wci";
      why = "хүн бүрийн дундажийг хасаж нийт дундажийг нэмснээр хүн хоорондын хэлбэлзэл хасагдана; √(k/(k − 1)) засвар (Мори) — бүлэг доторх тестийн SE-тэй нийцнэ."; }
    else { const d = p.data === "bimod", ax = !(p.g === "bar" && !p.y0), dist = p.ind || p.g === "box" || p.g === "dotbox"; good = d && ax && dist;
      why = good ? "баганыг 0-ээс эхлүүлж, тус тусын цэг (эсвэл цэгэн үүл, хайрцаг)-ээр хоёр оройт тархалтыг харуулсан."
        : !d ? "өгөгдлийг «Хоёр оройт» хэвээр үлдээнэ." : !ax ? "багана 0-ээс эхлэх ёстой («y тэнхлэг 0-ээс»)." : "тархалт харагдахгүй байна — тус тусын цэг эсвэл цэгэн үүл + хайрцаг."; }
    if (good) { S.ok |= 1 << t; X.step(3); if (solved() === 5) X.step(4); }
    X.result(`<b>${good ? "Зөв" : "Буруу"}</b> — даалгавар ${t + 1}: ${esc(VZ.T[t])}.${
      good || t === 4 ? `<br><b>${good ? "Яагаад" : "Анхаар"}:</b> ${esc(why)}` : " Графикийг өөр хэлбэрээр харж, хүснэгтийн тоог ашиглана уу."}${noteR}`);
    X.row([t + 1, VZ.G[p.g], VZ.EB[ebOf()] ?? "—", p.dz === "within" ? "доторх" : "хоорондын", good ? "зөв" : "буруу"]); refresh();
  }
  return {
    title: "Үр дүнгийн дүрслэл ба алдааны шугам",
    goal: "2 × 2 туршилтын үр дүнг баганаас цэгэн үүл хүртэл өөр өөрөөр зурж, <b>алдааны шугамын төрөл</b>, завсрын давхцал, харилцан үйлчлэл, бүлэг доторх завсар, төөрөгдүүлэх тэнхлэгийг 5 даалгавраар ялгана.",
    kit: ["Ширээн дээрх 4 нүдний цэгэн үүл (дундаж, алдааны шугам)", "Дүрслэлийн самбар: график, нүдний хүснэгт, 2 × 2 дисперсийн шинжилгээ", "Сургалтын зохиомол өгөгдөл (seed)", "5 даалгавар"],
    theory: "<p><b>Алдааны шугам:</b> SD — тархалт; SE = SD/√n (n = <i>оролцогчийн</i> тоо, оролдлогын биш); 95 %-ийн завсар = t<sub>.975, n−1</sub>·SE. Графикт аль нь болохыг заавал бичнэ.</p>"
      + "<p><b>Давхцал:</b> бие даасан хоёр дундажийн 95 %-ийн завсар давхцсан ч ялгаа p &lt; .05 байж болно (давхцал ≈ завсрын хагасаас бага бол p ≈ .05). "
      + "<b>Харилцан үйлчлэл:</b> нэг хүчин зүйлийн нөлөө нөгөөгийн түвшнээс хамаарна — шугам зэрэгцээ биш (огтлолцох албагүй).</p>"
      + "<p><b>Бүлэг доторх завсар</b> (Кузино–Мори): y′ = y − хүний дундаж + нийт дундаж, SD′/√n·√(k/(k − 1))·t. Энгийн завсар хүн хоорондын хэлбэлзлийг агуулж бүлэг доторх ялгааг далдална.</p>"
      + "<p><b>Шударга график:</b> багана 0-ээс эхэлнэ (эс бөгөөс ялгаа томорно); багана тархалтыг нууна — хоёр оройт, гажуу утгатай өгөгдөлд цэгэн үүл, хайрцаг ашиглана.</p>",
    steps: ["График, алдааны шугам, өгөгдлийн төрлийг сонгож дүрслэлийг харьцуулна.", "SD, SE, 95 %-ийн завсар, бүлэг доторх завсрын уртыг хүснэгтээс уншина.",
      "Харилцан үйлчлэлийн шугамыг 2 × 2 дисперсийн шинжилгээтэй харьцуулна.", "Даалгаврыг «Шалгах»-аар шийдэж, «Дараагийн даалгавар»-аар шилжинэ.", "5 даалгаврыг бүгдийг зөв шийднэ."],
    params: [{ k: "g", n: "График", opts: Object.entries(VZ.G), v: "pt" }, { k: "eb", n: "Алдааны шугам", opts: Object.entries(VZ.EB), v: "ci" },
      { k: "y0", n: "y тэнхлэг 0-ээс", bool: true, v: true }, { k: "ind", n: "Тус тусын цэг", bool: true, v: false },
      { k: "data", n: "Өгөгдөл", opts: [["norm", "Хэвийн"], ["bimod", "Хоёр оройт"], ["outl", "Гажуу утгатай"]], v: "norm" },
      { k: "dz", n: "Загвар", opts: [["between", "Бүлэг хоорондын"], ["within", "Бүлэг доторх"]], v: "between" }, { k: "ans", n: "Хариулт", opts: VZ.LT.map((s, i) => [i, s]), v: 0 }],
    actions: [{ k: "check", n: "Шалгах", icon: "check", pri: true }, { k: "next", n: "Дараагийн даалгавар", icon: "play" }, { k: "new", n: "Шинэ seed", icon: "shuffle" }],
    chart: { x: "Нүд", y: "Дундаж оноо", type: "bar", series: [{ n: "Дундаж" }] },
    cols: ["Даалгавар", "График", "Алдааны шугам", "Загвар", "Дүгнэлт"],
    view: B.stage(16, 7.2, { h: 5.2 }),
    reset() { S = { seed: seed0(), task: 0, ok: 0 }; X.clearRows(); refresh(); },
    onParam() { refresh(); X.step(0); X.step(1); if (P().g === "ix") X.step(2); },
    onAction(k) {
      if (k === "check") { check(); return; }
      if (k === "next") { S.task = (S.task + 1) % 5; enter(); X.result(null); refresh(); return; }
      if (k === "new") { S.seed = seed0(); enter(); X.result(null); refresh(); }
    },
    read() { calc(); const C = V.S.C, F = V.S.F, e = ebOf();
      return [["Дундаж А1Б1 / А1Б2 / А2Б1 / А2Б2", C.map((q) => nf(q.m, 1)).join(" / ")], ["SD / SE = SD/√20 (дундаж)", `${nf(st.mean(C.map((q) => q.sd)), 2)} / ${nf(st.mean(C.map((q) => q.se)), 2)}`],
        ["95 %-ийн завсар ±", nf(st.mean(C.map((q) => q.ci)), 2)], ["Бүлэг доторх завсар ±", P().dz === "within" ? nf(st.mean(C.map((q) => q.wci)), 2) : "— (бүлэг хоорондын)"],
        ["Харуулсан шугам", myst() ? "? (даалгавар 1)" : VZ.EB[e]], ["А × Б", `F(${F.AB.df[0]}, ${F.AB.df[1]}) = ${nf(F.AB.F, 2)}, ${pEq(F.AB.p)}`],
        ["Гол нөлөө А / Б", `${pAPA(F.A.p)} / ${pAPA(F.B.p)}`], ["Даалгавар", `${S.task + 1}/5 · шийдсэн ${solved()}`]]; },
    snap: () => pack(S),
    load(s) { const o = JSON.stringify(S); keep(S, s); S.seed = clamp(Math.floor(fin(S.seed, 1)), 1, 2147483647); S.task = clamp(Math.floor(fin(S.task)), 0, 4); S.ok = clamp(Math.floor(fin(S.ok)), 0, 31);
      if (JSON.stringify(S) !== o) refresh(); },
  };
};
M.viz.model = { gen: vzGen, stat: vzStat, data: vzData, means: vzMeans, VZ };

// Бүх горимын theory-д сургалтын загварын тэмдэглэл (spec-W7: эмзэг агуулгын дүрэм)
for (const k of Object.keys(M)) { const f = M[k]; M[k] = Object.assign((X, K, B) => { const i = f(X, K, B); if (i && typeof i.theory === "string" && !i.theory.includes(NOTE)) i.theory += thNote; return i; },
  { model: f.model }); }
BIZ.engine("psy", M);
})();
