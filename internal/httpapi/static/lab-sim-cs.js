/* surgalt.mn — лабораторийн хөдөлгүүр «cs» (Компьютерын ухаан). Нийтлэг kit: lab-sim-itk.js (SGLabKit); гэрээ — lab.js-ийн эхэнд.
   sort — эрэмбэлэх алгоритмын уралдаан: 6 алгоритмын бүрэн trace (харьцуулалт, сэлгэлт, туслах массив), хоёр зам зэрэг, O(n²) / O(n log n) хэмжилт
   Горим бүр M.<нэр> = (X, K, sub) => инстанс; файлын төгсгөлд KIT.engine("cs", M) бүртгэнэ. */
(() => {
"use strict";
const KIT = window.SGLabKit; if (!KIT) return;
const { rng, seed0, nf, nfi, clamp, lerp, ease, mixc, ramp, gate, esc, tx, rr, wrap, panel, pill, meter, arrow, plot, table, code, bars, keep, pack } = KIT;
const M = {};

/* ======================= sort — эрэмбэлэх алгоритмын уралдаан ======================= */
// Алгоритм бүр: нэр, псевдокод (ln — тодруулах мөрийн дугаар). trace() нь бодит алгоритмыг гүйцэтгэж үйлдэл бүрийг бүртгэнэ.
const ALG = {
  bubble: { n: "Бөмбөлөг", o: "O(n²)", src: ["for i = n-1 … 1:", "  солив = false", "  for j = 0 … i-1:", "    if a[j] > a[j+1]:", "      swap(a[j], a[j+1])", "  if not солив: return"] },
  insert: { n: "Оруулах", o: "O(n²)", src: ["for i = 1 … n-1:", "  j = i", "  # зүүн хэсэг эрэмбэтэй", "  while a[j-1] > a[j]:", "    swap(a[j-1], a[j])", "    j = j - 1"] },
  select: { n: "Сонгох", o: "O(n²)", src: ["for i = 0 … n-2:", "  min = i", "  for j = i+1 … n-1:", "    if a[min] > a[j]:", "      min = j", "  swap(a[i], a[min])"] },
  quick: { n: "Хурдан", o: "O(n log n)", src: ["def quick(l, h):", "  p = a[h]   # тулгуур", "  for j = l … h-1:", "    if a[j] < p:", "      swap(a[i], a[j]); i++", "  swap(a[i], a[h])", "  quick(l, i-1); quick(i+1, h)"] },
  merge: { n: "Нэгтгэх", o: "O(n log n)", src: ["def merge(l, h):", "  m = (l + h) / 2", "  merge(l, m); merge(m+1, h)", "  while i <= m and j <= h:", "    if a[i] <= a[j]:", "      b[k] = a[i]  # эсвэл a[j]", "    k = k + 1", "  a[l…h] = b[l…h]"] },
  heap: { n: "Овоолго", o: "O(n log n)", src: ["def sift(i, n):", "  c = 2*i + 1   # хүүхэд", "  # том хүүхдийг сонгоно", "  if a[c+1] > a[c]: c++", "  if a[c] > a[i]:", "    swap(a[c], a[i]); i = c", "for e = n-1 … 1:", "  swap(a[0], a[e]); sift(0, e)"] },
};
const KINDS = { rnd: "Санамсаргүй", near: "Бараг эрэмбэтэй", rev: "Урвуу дараалалтай", dup: "Олон давхардалтай" };
// trace(алгоритм, утгууд) → {ops, cmp, mov}; op: {t: "c" харьцуулах | "s" сэлгэх | "o" туслах руу | "b" буцаах, i, j, ln, lo, hi, pv, fix}
function trace(alg, val) {
  const n = val.length, a = val.map((_, i) => i), b = [], ops = []; let lo = 0, hi = n - 1, pv = -1, cmp = 0, mov = 0;
  const op = (t, i, j, ln) => ops.push({ t, i, j, ln, lo, hi, pv, fix: null });
  const gt = (i, j, ln) => { op("c", i, j, ln); cmp++; return val[a[i]] > val[a[j]]; };
  const sw = (i, j, ln) => { if (i === j) return; const q = a[i]; a[i] = a[j]; a[j] = q; op("s", i, j, ln); mov++; };
  const fix = (...s) => { const q = ops[ops.length - 1]; if (q) q.fix = (q.fix || []).concat(s); };
  if (alg === "bubble") { for (let e = n - 1; e > 0; e--) { hi = e; let did = false; for (let j = 0; j < e; j++) if (gt(j, j + 1, 3)) { sw(j, j + 1, 4); did = true; } fix(e); if (!did) break; } }
  else if (alg === "insert") { for (let i = 1; i < n; i++) { hi = i; for (let j = i; j > 0 && gt(j - 1, j, 3); j--) sw(j - 1, j, 4); } }
  else if (alg === "select") { for (let i = 0; i < n - 1; i++) { lo = i; pv = i; for (let j = i + 1; j < n; j++) if (gt(pv, j, 3)) pv = j; sw(i, pv, 5); fix(i); } }
  else if (alg === "quick") { const rec = (l, h) => { if (l > h) return; if (l === h) { fix(l); return; } lo = l; hi = h; pv = h; let i = l; for (let j = l; j < h; j++) { op("c", j, h, 3); cmp++; if (val[a[j]] < val[a[h]]) { sw(i, j, 4); i++; } } sw(i, h, 5); fix(i); rec(l, i - 1); rec(i + 1, h); }; rec(0, n - 1); }
  else if (alg === "merge") { const rec = (l, h) => { if (l >= h) return; const m = (l + h) >> 1; rec(l, m); rec(m + 1, h); lo = l; hi = h; let i = l, j = m + 1, k = l; const out = (q) => { b[k] = a[q]; op("o", q, k++, 5); mov++; }; while (i <= m && j <= h) out(gt(i, j, 4) ? j++ : i++); while (i <= m) out(i++); while (j <= h) out(j++); for (let q = l; q <= h; q++) a[q] = b[q]; op("b", l, h, 7); }; rec(0, n - 1); }
  else { const sift = (i, e) => { for (;;) { let c = 2 * i + 1; if (c >= e) return; if (c + 1 < e && gt(c + 1, c, 3)) c++; if (!gt(c, i, 4)) return; sw(c, i, 5); i = c; } }; for (let i = (n >> 1) - 1; i >= 0; i--) sift(i, n); for (let e = n - 1; e > 0; e--) { sw(0, e, 7); fix(e); hi = e - 1; sift(0, e); } }
  return { ops, cmp, mov };
}
// Ижил сийд, төрөл, n → ижил өгөгдөл (хамтрагчид нэг зүйлийг харна)
function dataset(seed, kind, n) {
  const r = rng(seed), v = Array.from({ length: n }, (_, i) => Math.round(6 + 93 * (i + r() * 0.6) / n));
  if (kind === "dup") { const q = [18, 38, 58, 78, 97]; return r.shuffle(v.map((_, i) => q[i % 5])); }
  if (kind === "rev") return v.reverse();
  if (kind === "near") { for (let k = Math.max(1, Math.round(n / 12)); k--;) { const i = r.int(0, n - 2), q = v[i]; v[i] = v[i + 1]; v[i + 1] = q; } return v; }
  return r.shuffle(v);
}
M.sort = (X, K) => {
  const MAX = 48, W = 13, HUE = [["#60a5fa", "#1e3a8a", "#2563eb"], ["#5eead4", "#115e59", "#0d9488"]], names = ["A", "B"];
  const st = { seed: seed0(), meas: {}, logged: false };
  let vals = [], n = 16, two = true;

  /* ---- нэг зам: баганууд (InstancedMesh), хүрээ, тулгуурын шугам, харьцуулагч ---- */
  const coneG = K.geo("cone", () => new K.T.ConeGeometry(0.13, 0.3, 14).rotateX(Math.PI));
  const lanes = [0, 1].map((li) => {
    const [c0, c1, c2] = HUE[li], I = K.inst(K.boxGeo(), MAX, { r: 0.42 }), nums = Array.from({ length: 20 }, () => { const t = K.text("0", { h: 0.3, size: 52, color: "#0f172a" }); t.visible = false; K.root.add(t); return t; });
    const track = K.put(K.plate(W + 0.3, 0.86, "#cbd5e1")), base = li ? K.put(K.sculpt("base", (s) => s.box(W, 0.6, 0.7, 0, 0, 0, "#94a3b8"))) : null, buf = K.put(K.plate(W + 0.3, 0.7, "#e2e8f0")), bufT = K.text("туслах массив b[ ]", { h: 0.3, size: 48, color: "#64748b" }), sign = K.text("—", { h: 0.42, size: 60, color: "#ffffff", bg: c2 });
    const range = K.mesh(K.boxGeo(), K.own(c2, { op: 0.28 })), pivot = K.mesh(K.boxGeo(), K.own("#a855f7", { op: 0.5 })), cones = [0, 1].map(() => K.mesh(coneG, K.lit("#f59e0b", 0.5))), bar = K.rod(0.025, K.lit("#f59e0b", 0.5));
    bufT.rotation.x = -Math.PI / 2; if (!li) sign.rotation.x = -Math.PI / 2; K.root.add(bufT, sign, range, pivot, bar, ...cones);
    const lab = K.label("", [0, 0, 0]);
    const Q = { li, alg: "bubble", ops: [], cmp: 0, mov: 0, i: 0, cur: null, main: [], buf: [], fixed: new Uint8Array(MAX), z: 0, y: 0, H: 1.7, I, lab,
      x0: new Float32Array(MAX), z0: new Float32Array(MAX), tx: new Float32Array(MAX), tz: new Float32Array(MAX), cx: new Float32Array(MAX), cz: new Float32Array(MAX), arc: new Float32Array(MAX), p: new Float32Array(MAX).fill(1), dirty: true, on: true };
    const slotX = (s) => -W / 2 + W * (s + 0.5) / n, hOf = (id) => 0.12 + Q.H * vals[id] / 100, bz = () => Q.z - 0.98;
    const go = (id, x, z, arc = 0) => { Q.x0[id] = Q.cx[id]; Q.z0[id] = Q.cz[id]; Q.tx[id] = x; Q.tz[id] = z; Q.arc[id] = arc; Q.p[id] = 0; };
    // Нэг үйлдлийг төлөвт буулгана; move — багануудыг хөдөлгөөнтэй зөөнө
    Q.apply = (o, move) => {
      const { main, buf: B } = Q; Q.cur = o; Q.dirty = true;
      if (o.t === "c") Q.cmp++;
      else if (o.t === "s") { const a = main[o.i], b = main[o.j]; main[o.i] = b; main[o.j] = a; Q.mov++; if (move) { go(b, slotX(o.i), Q.z, 0.5); go(a, slotX(o.j), Q.z, -0.5); } }
      else if (o.t === "o") { B[o.j] = main[o.i]; Q.mov++; if (move) go(main[o.i], slotX(o.j), bz()); }
      else for (let s = o.i; s <= o.j; s++) { main[s] = B[s]; if (move) go(main[s], slotX(s), Q.z); }
      if (o.fix) for (const s of o.fix) Q.fixed[s] = 1;
    };
    // Эхний k үйлдлийн дараах төлөв (алхам ухраах, төгсгөл рүү үсрэх, хамтрагчийн төлөв)
    Q.seek = (k) => {
      Q.main = vals.map((_, i) => i); Q.buf = []; Q.fixed.fill(0); Q.cmp = Q.mov = 0; Q.cur = null; Q.i = Math.min(k, Q.ops.length); const inB = new Map();
      for (let i = 0; i < Q.i; i++) { const o = Q.ops[i]; if (o.t === "o") inB.set(Q.main[o.i], o.j); else if (o.t === "b") inB.clear(); Q.apply(o, false); }
      Q.main.forEach((id, s) => { if (!inB.has(id)) { Q.cx[id] = slotX(s); Q.cz[id] = Q.z; } }); inB.forEach((s, id) => { Q.cx[id] = slotX(s); Q.cz[id] = bz(); }); Q.p.fill(1); Q.dirty = true;
    };
    Q.next = () => { if (Q.i < Q.ops.length) Q.apply(Q.ops[Q.i++], true); else if (Q.cur) { Q.cur = null; Q.dirty = true; } };
    Q.place = (z, y, H, on) => {
      Q.z = z; Q.y = y; Q.H = H; Q.on = on; const mg = Q.alg === "merge" && on; [track, sign, I.mesh, base].forEach((m) => { if (m) m.visible = on; }); base?.position.set(0, 0, z); buf.visible = bufT.visible = mg; if (!on) { nums.forEach((t) => { t.visible = false; }); [range, pivot, bar, ...cones].forEach((m) => { m.visible = false; }); lab.show(false); }
      K.setText(sign, `${names[li]} · ${ALG[Q.alg].n} · ${ALG[Q.alg].o}`); sign.position.set(-W / 2 + sign.geometry.parameters.width / 2, li ? y + 0.12 + H + 0.75 : y + 0.02, li ? z - 0.5 : z + 0.72); track.position.set(0, y, z); buf.position.set(0, y, bz()); bufT.position.set(W / 2 - bufT.geometry.parameters.width / 2, y + 0.14, bz() - 0.5);
    };
    const pos = (id) => { const t = ease(Q.p[id]); Q.cx[id] = lerp(Q.x0[id], Q.tx[id], t); Q.cz[id] = lerp(Q.z0[id], Q.tz[id], t) + Q.arc[id] * Math.sin(Math.PI * t); };
    Q.tick = (dt, rate) => {
      if (!Q.on) return; let mv = false; const d = dt / clamp(0.75 / rate, 0.03, 0.45);
      for (let id = 0; id < n; id++) if (Q.p[id] < 1) { Q.p[id] = Math.min(1, Q.p[id] + d); pos(id); mv = true; }
      if (!mv && !Q.dirty) return; Q.dirty = false;
      const o = Q.cur, end = Q.i >= Q.ops.length && Q.ops.length > 0, bw = W / n * 0.8, y = Q.y + 0.12, dz = Math.min(0.62, bw * 1.2), hot = !end && o ? (o.t === "o" ? [Q.main[o.i]] : o.t === "b" ? [] : [Q.main[o.i], Q.main[o.j]]) : [];
      const pid = !end && o && o.pv >= 0 && o.t === "c" ? Q.main[o.pv] : -1; for (let s = 0; s < n; s++) { const id = Q.main[s]; I.color(id, end || Q.fixed[s] ? "#22c55e" : id === pid ? "#a855f7" : hot.includes(id) ? (o.t === "c" ? "#f59e0b" : "#ef4444") : mixc(c0, c1, vals[id] / 100)); }
      for (let id = 0; id < MAX; id++) { if (id >= n) { I.hide(id); if (id < 20) nums[id].visible = false; continue; } const h = hOf(id); I.set(id, Q.cx[id], y, Q.cz[id], bw, h, dz); if (id < 20) { const t = nums[id]; t.visible = n <= 20; if (t.visible) t.position.set(Q.cx[id], y + h + 0.17, Q.cz[id] + 0.02); } }
      range.visible = !!o && !end; if (range.visible) { const a = slotX(o.lo) - W / n / 2, b = slotX(o.hi) + W / n / 2; range.position.set((a + b) / 2, y, Q.z); range.scale.set(b - a, 0.03, 0.84); }
      pivot.visible = pid >= 0; if (pid >= 0) { const a = slotX(o.lo) - W / n / 2, b = slotX(o.hi) + W / n / 2; pivot.position.set((a + b) / 2, y + hOf(pid) - 0.015, Q.z); pivot.scale.set(b - a, 0.03, dz + 0.16); }
      const cmp = hot.length === 2; cones.forEach((c, k) => { c.visible = cmp; if (cmp) c.position.set(Q.cx[hot[k]], y + hOf(hot[k]) + 0.52, Q.cz[hot[k]]); }); bar.visible = cmp;
      let ax = hot.length ? Q.cx[hot[0]] : 0, ay = y + Q.H + 0.75; if (cmp) { ay = Math.max(cones[0].position.y, cones[1].position.y) + 0.25; K.seg(bar, [Q.cx[hot[0]], ay, Q.cz[hot[0]]], [Q.cx[hot[1]], ay, Q.cz[hot[1]]]); ax = (Q.cx[hot[0]] + Q.cx[hot[1]]) / 2; }
      lab.at([clamp(ax, -W / 2 + (li ? sign.geometry.parameters.width + (K.small ? 2 : 1.5) : 1.4), W / 2 - 1.4), ay + 0.1, Q.z]); lab.show(!!o || end);
      if (end) lab.set(K.small ? `${names[li]}: ${nfi(Q.cmp)}` : `${ALG[Q.alg].n}: эрэмбэлэгдлээ — ${nfi(Q.cmp)} харьцуулалт`);
      else if (o) { const u = vals[hot[0]], v = vals[hot[1]]; lab.set(rate > 12 ? `${ALG[Q.alg].n}: ${Q.i} / ${Q.ops.length}` : o.t === "c" ? (Q.alg === "quick" ? (u < v ? `${u} < ${v} (тулгуур) → зүүн тийш` : `${u} ≥ ${v} (тулгуур) → хэвээр`) : u > v ? `${u} > ${v}` : `${u} ≤ ${v}`) : o.t === "s" ? `Сэлгэв: ${u} ↔ ${v}` : o.t === "o" ? `${u} → b[${o.j}]` : "b[ ] → a[ ] буцаан хуулав"); }
    };
    X.tag(track, `${names[li]} зам — массивын нүднүүд`); X.tag(I.mesh, "Массивын элемент: өндөр = утга");
    Q.retext = () => nums.forEach((t, i) => { if (i < n) K.setText(t, vals[i]); });
    return Q;
  });

  /* ---- самбарууд ---- */
  const bCode = K.board({ w: 6, h: 2.75, y: 3.2, at: [-3.55, 0, -3.25], title: "Псевдокод", bg: "#0f172a", draw(c, WW, HH) {
    const Q = lanes[0], A = ALG[Q.alg]; tx(c, `A · ${A.n} эрэмбэлэлт`, 24, 34, { s: 32, w: 800, c: "#93c5fd" }); tx(c, A.o, WW - 24, 34, { s: 30, w: 800, c: "#fde68a", a: "right", m: true });
    code(c, 14, 64, WW - 28, HH - 78, A.src, { hl: Q.cur && Q.i < Q.ops.length ? Q.cur.ln : null, s: 28 }); } });
  const bStat = K.board({ w: 6, h: 2.75, y: 3.2, at: [3.55, 0, -3.25], title: "Уралдааны дүн", draw(c, WW, HH) {
    const y = panel(c, 8, 8, WW - 16, HH - 16, { t: `n = ${n} · ${KINDS[X.p.kind]}`, sub: "харьцуулалт", s: 32 }), L2 = lanes.filter((q) => q.on), sq = n * n / 2, nl = n * Math.log2(n);
    bars(c, 28, y, WW - 56, HH - y - 24, [...L2.map((q) => [`${names[q.li]} · ${ALG[q.alg].n}`, q.cmp, HUE[q.li][2], nfi(q.cmp)]), ["n² / 2", sq, "#f43f5e", nfi(sq)], ["n · log₂n", nl, "#a3a3a3", nfi(nl)]], { max: Math.max(sq, ...L2.map((q) => q.cmp)), s: 30, lw: 0.36 });
    const done = L2.filter((q) => q.i >= q.ops.length && q.ops.length); if (done.length) pill(c, done.length === 2 || !two ? "Дууссан" : `${names[done[0].li]} түрүүлж дууслаа`, WW - 320, HH - 34, "#16a34a", "#ffffff", 24); } });

  /* ---- тоглуулагч: нэг алхам = зам бүрийн нэг үйлдэл ---- */
  const P = K.player({ n: () => Math.max(...lanes.map((q) => q.on ? q.ops.length : 0)), rate: () => X.p.rate,
    step() { lanes.forEach((q) => q.on && q.next()); bCode.dirty(); bStat.dirty(); },
    seek(i) { lanes.forEach((q) => q.seek(i)); bCode.dirty(); bStat.dirty(); },
    end: finish, state(p) { X.act("run", { n: p.on ? "Түр зогсоох" : p.i && !p.done ? "Үргэлжлүүлэх" : "Уралдуулах", icon: p.on ? "pause" : "play" }); X.act("back", { disabled: !p.i }); X.act("step", { disabled: p.done }); X.act("end", { disabled: p.done }); } });

  const order = (c) => { const r = [["O(n)", 1.3 * n], ["O(n log n)", n * Math.log2(n)], ["O(n²)", n * n / 2]]; return r.reduce((a, b) => Math.abs(Math.log(c / b[1])) < Math.abs(Math.log(c / a[1])) ? b : a)[0]; };
  function finish() {
    const L2 = lanes.filter((q) => q.on); X.step(2); if (X.p.kind !== "rnd") X.step(3);
    if (!st.logged) { st.logged = true; L2.forEach((q) => { note(q.alg, n, q.cmp); X.row([ALG[q.alg].n, n, KINDS[X.p.kind], q.cmp, q.mov]); }); drawMeas(); }
    const [a, b] = L2, say = (q) => `<b>${ALG[q.alg].n}</b>: ${nfi(q.cmp)} харьцуулалт, ${nfi(q.mov)} зөөлт — энэ өгөгдөл дээр ${order(q.cmp)}-той ойролцоо`;
    let h = say(a); if (b) { h += `.<br>${say(b)}.<br>`; const [f, s] = a.cmp <= b.cmp ? [a, b] : [b, a]; h += a.cmp === b.cmp ? "Хоёулаа ижил тооны харьцуулалт хийлээ." : `«${ALG[f.alg].n}» нь «${ALG[s.alg].n}»-ээс ${(s.cmp / f.cmp).toFixed(1)} дахин цөөн харьцууллаа.`; }
    if (L2.some((q) => q.alg === "quick") && (X.p.kind === "rev" || X.p.kind === "near")) h += "<br>Сүүлийн элементийг тулгуур болгосон хурдан эрэмбэлэлт ийм өгөгдөлд хамгийн муу тохиолдол O(n²) руугаа ойртдог.";
    else if (X.p.kind === "near" && L2.some((q) => q.alg === "insert" || q.alg === "bubble")) h += "<br>Бараг эрэмбэлэгдсэн өгөгдөлд оруулах, бөмбөлөг эрэмбэлэлт бараг шугаман хугацаанд дуусдаг.";
    X.result(h);
  }
  // Хэмжилт: алгоритм|төрөл → {n: харьцуулалт}; график нь одоо сонгосон хоёр алгоритмынх
  const note = (alg, m, c) => { (st.meas[alg + "|" + X.p.kind] ||= {})[m] = Math.round(c); };
  const pts = (alg) => Object.entries(st.meas[alg + "|" + X.p.kind] || {}).map(([a, b]) => [+a, b]).sort((a, b) => a[0] - b[0]);
  function drawMeas() { const T2 = [8, 16, 24, 32, 40, 48]; X.plotSet(0, pts(X.p.a)); X.plotSet(1, two ? pts(X.p.b) : []); X.plotSet(2, T2.map((q) => [q, q * q / 2])); X.plotSet(3, T2.map((q) => [q, q * Math.log2(q)])); }
  function sweep() {
    X.step(4); for (const alg of new Set([X.p.a, two ? X.p.b : X.p.a])) for (let m = 8; m <= MAX; m += 8) { let s = 0; for (let k = 0; k < 5; k++) s += trace(alg, dataset(st.seed + k * 7919, X.p.kind, m)).cmp; note(alg, m, s / 5); }
    drawMeas(); const r = (alg) => { const q = pts(alg).filter((p) => p[0] % 8 === 0), u = q[1], v = q[3]; return u && v ? `${ALG[alg].n}: n 16 → 32 болоход харьцуулалт ${(v[1] / u[1]).toFixed(1)} дахин өслөө` : ""; };
    X.result(`${[X.p.a, two ? X.p.b : null].filter(Boolean).map(r).join("; ")}. O(n²) бол 4 дахин, O(n log n) бол 2.5 дахин өсдөг.`);
  }
  // Параметр, өгөгдөл өөрчлөгдөхөд trace-ийг дахин тооцож эхнээс нь бэлдэнэ
  function rebuild() {
    n = clamp(Math.round(X.p.n), 8, MAX); two = X.p.b !== "none"; vals = dataset(st.seed, X.p.kind, n); st.logged = false;
    lanes[0].alg = X.p.a; lanes[1].alg = two ? X.p.b : "bubble";
    lanes.forEach((q, i) => { q.ops = i && !two ? [] : trace(q.alg, vals).ops; q.retext(); });
    if (two) { lanes[0].place(1.75, 0, 1.6, true); lanes[1].place(-1.0, 0.6, 1.4, true); } else { lanes[0].place(0.7, 0, 2.3, true); lanes[1].place(-1, 0, 1, false); }
    P.pause(); P.seek(0); X.result(null); drawMeas();
  }

  const opt = Object.entries(ALG).map(([k, v]) => [k, `${v.n} — ${v.o}`]);
  return {
    title: "Эрэмбэлэх алгоритмын уралдаан",
    goal: "Хоёр алгоритмыг ижил өгөгдөл дээр зэрэг ажиллуулж, харьцуулалт ба зөөлтийн тоо нь элементийн тоо <b>n</b> болон өгөгдлийн эхний дарааллаас хэрхэн хамаардгийг хэмжих.",
    theory: "<p><b>Энгийн алгоритмууд</b> (бөмбөлөг, оруулах, сонгох) хос бүрийг харьцуулдаг: C ≈ n(n − 1)/2 → <b>O(n²)</b>. n хоёр дахин өсөхөд ажил 4 дахин өснө.</p><p><b>Хуваан эзлэх</b> (хурдан, нэгтгэх) ба <b>овоолго</b>: log₂n түвшин бүрд ойролцоогоор n харьцуулалт хийдэг → C ≈ n·log₂n → <b>O(n log n)</b>.</p><p>Ямар ч харьцуулах алгоритм хамгийн муу тохиолдолд log₂(n!) ≈ n·log₂n − 1.44n-ээс цөөн харьцуулалтаар эрэмбэлж чадахгүй.</p><p>Хурдан эрэмбэлэлтийн тулгуур нь хэсгээ тэнцүү хуваахгүй бол (эрэмбэлэгдсэн эсвэл урвуу өгөгдөлд сүүлийн элементийг авах) T(n) = T(n − 1) + n → O(n²) болно.</p><p>Нэгтгэх эрэмбэлэлт n хэмжээтэй <b>туслах массив</b> ашигладаг бол бусад нь байрандаа эрэмбэлнэ.</p>",
    steps: ["A, B алгоритмаа сонгоод «Уралдуулах» дарна.", "«Нэг алхам»-аар шар (харьцуулж буй), улаан (зөөж буй), ногоон (байрандаа орсон) баганыг псевдокодын мөртэй тулгана.", "Уралдааныг дуусгаж харьцуулалтын тоог хүснэгтэд бүртгэнэ.", "Өгөгдлийг «Урвуу» эсвэл «Бараг эрэмбэтэй» болгож давтан ажиллуулна.", "«n-ээр хэмжих» товчоор n = 8…48 хүртэлх цэгийг n²/2 ба n·log₂n муруйтай харьцуулна."],
    kit: ["Массивын 2 зам (8–48 багана)", "Харьцуулагч заагч, тулгуурын шугам", "Туслах массив (нэгтгэх эрэмбэлэлтэд)", "Псевдокодын самбар", "Харьцуулалтын тоолуур, график"],
    params: [
      { k: "a", n: "A алгоритм", opts: opt, v: "bubble" }, { k: "b", n: "B алгоритм", opts: [...opt, ["none", "— зөвхөн A —"]], v: "quick" },
      { k: "kind", n: "Өгөгдлийн эхний дараалал", opts: Object.entries(KINDS), v: "rnd" },
      { k: "n", n: "Элементийн тоо n", min: 8, max: MAX, step: 1, v: 16 }, { k: "rate", n: "Хурд", u: "алхам/с", min: 1, max: 120, step: 1, v: 5 },
    ],
    actions: [{ k: "run", n: "Уралдуулах", icon: "play", pri: true }, { k: "step", n: "Нэг алхам", icon: "plus" }, { k: "back", n: "Алхам ухраах", icon: "minus" }, { k: "end", n: "Төгсгөл рүү", icon: "check" }, { k: "mix", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "sweep", n: "n-ээр хэмжих", icon: "rec" }],
    chart: { x: "Элементийн тоо n", y: "Харьцуулалт", type: "both", series: [{ n: "A", c: HUE[0][2] }, { n: "B", c: HUE[1][2] }, { n: "n²/2", c: "#f43f5e" }, { n: "n·log₂n", c: "#a3a3a3" }] },
    cols: ["Алгоритм", "n", "Өгөгдөл", "Харьцуулалт", "Зөөлт"],
    view: K.view({ w: 14.4, h: 7.4, target: [0, 2.35, 0], dir: [0, 0.42, 1] }),
    reset: rebuild,
    onParam(k) { if (k !== "rate") rebuild(); },
    onAction(k) {
      if (k === "run") { X.step(0); P.toggle(); }
      else if (k === "step") { X.step(1); P.pause(); P.next(); }
      else if (k === "back") P.prev();
      else if (k === "end") { P.pause(); P.seek(P.n); finish(); }
      else if (k === "mix") { st.seed = seed0(); rebuild(); }
      else if (k === "sweep") sweep();
    },
    tick(dt) { lanes.forEach((q) => q.tick(dt, X.p.rate)); },
    read: () => [...lanes.filter((q) => q.on).flatMap((q) => [[`${names[q.li]} · харьцуулалт`, nfi(q.cmp)], [`${names[q.li]} · зөөлт`, nfi(q.mov)]]), ["Алхам", `${P.i} / ${P.n}`], ["Онол n²/2", nfi(n * n / 2)], ["Онол n·log₂n", nfi(n * Math.log2(n))]],
    snap: () => pack({ ...st, run: P.snap() }),
    load(s) { keep(st, s); const lg = st.logged; rebuild(); st.logged = lg; P.load(s?.run); },
  };
};

/* ======================= нийтлэг байрлал: хоёр самбар, өргөн тайзны харагдац ======================= */
// duo: ар талын хоёр самбар; утсанд өндөр, том үсэгтэй. B.fs — самбарын үндсэн фонт (px)
function duo(K, o) {
  const S = K.small, w = S ? 6.7 : o.w || 6.2, h = S ? 5.4 : o.h || 2.95, y = S ? o.ys || 3.7 : o.y || 2.95, z = o.z ?? -3.1, dx = S ? 3.45 : w / 2 + 0.28;
  const mk = (k, t, draw, bg) => { const B = K.board({ w, h, y, at: [k * dx, 0, z], title: t, draw, bg, hz: 5 }); B.fs = S ? 44 : 29; return B; };
  return [mk(-1, o.lt, o.left, o.lbg), mk(1, o.rt, o.right, o.rbg)];
}
const wideView = (K, o = {}) => K.small ? K.view({ w: o.ws || 13.9, h: o.hs || 12.6, target: [0, o.ts ?? 4.4, 0], dir: [0, 0.3, 1] }) : K.view({ w: o.w || 14, h: o.h || 7.4, target: [0, o.t ?? 2.5, 0], dir: [0, o.el ?? 0.44, 1] });
// kv: «нэр … утга» мөрүүд; утга нь [бичвэр, өнгө] байж болно
function kv(c, x, y, w, rh, rows, fs, k = 0.56) { rows.forEach(([a, b], i) => { const [v, hex] = Array.isArray(b) ? b : [b]; tx(c, a, x, y + rh * (i + 0.5), { s: fs, w: 600, c: "#475569", max: w * k }); tx(c, v, x + w, y + rh * (i + 0.5), { s: fs, w: 800, a: "right", c: hex || "#0f172a", max: w * (0.98 - k) }); }); return y + rh * rows.length; }

/* itemKit — id-аар танигдах биетүүд (бөмбөг эсвэл хайрцаг + бичвэр) ба ирмэг: show(items, edges) шинэ байрлал руу зөөлөн шилжүүлнэ.
   item: {id, txt, x, y, z, r: радиус, c: өнгө, box, w: хайрцгийн өргөний үржүүлэгч} · edge: [idA, idB, өнгө, радиус] · tick(dt, хурд) */
function itemKit(K, eye, parent) {
  const SM = K.small, root = parent || K.root;
  const MAXI = 64, balls = K.inst(K.ballGeo(), MAXI, { r: 0.35, parent: root }), boxes = K.inst(K.boxGeo(), MAXI, { r: 0.45, parent: root }), rods = K.inst(K.rodGeo(), 64, { r: 0.5, parent: root });
  const pool = Array.from({ length: MAXI }, () => { const t = K.text("0", { h: 0.4, size: 64, color: "#ffffff" }); t.visible = false; root.add(t); return { id: null, a: [0, 0, 0, 0], b: [0, 0, 0, 0], c: [0, 0, 0, 0], p: 1, t, box: false, hex: "#2563eb", used: false }; });
  let edges = [], live = true;
  // show(items): id-аар нь таньж байр, хэмжээг зөөлөн шилжүүлнэ; байхгүй болсон биет дээш хөөрч алга болно
  function show(items, es) {
    pool.forEach((q) => { q.used = false; });
    for (const it of items) {
      let q = pool.find((o) => o.id === it.id); if (!q) { q = pool.find((o) => o.id === null && !o.used); if (!q) continue; q.id = it.id; q.c = [it.x, it.y + 1.1, it.z, 0.001]; }
      q.used = true; q.a = q.c.slice(); q.b = [it.x, it.y, it.z, it.r]; q.p = 0; q.box = !!it.box; q.w = it.w || 1; q.hex = it.c; K.setText(q.t, it.txt); q.len = String(it.txt).length;
    }
    pool.forEach((q) => { if (q.id !== null && !q.used) { q.a = q.c.slice(); q.b = [q.c[0], q.c[1] + 1.3, q.c[2], 0]; q.p = 0; } });
    edges = es || []; live = true;
  }
  function tick(dt, rate) {
    if (!live) return; live = false; const d = dt * clamp(rate * 1.6, 2.2, 14);
    pool.forEach((q, i) => {
      if (q.id === null) return;
      if (q.p < 1) { q.p = Math.min(1, q.p + d); const t = ease(q.p); for (let k = 0; k < 4; k++) q.c[k] = lerp(q.a[k], q.b[k], t); live = true; }
      if (q.p >= 1 && !q.used) { q.id = null; balls.hide(i); boxes.hide(i); q.t.visible = false; return; }
      const [x, y, z, r] = q.c;
      if (q.box) { boxes.set(i, x, y, z, r * 2.1 * q.w, r * 1.5, r * 1.6); boxes.color(i, q.hex); balls.hide(i); q.t.rotation.set(0, 0, 0); q.t.position.set(x, y + r * 0.75, z + r * 0.81); }
      else { balls.set(i, x, y, z, r); balls.color(i, q.hex); boxes.hide(i); const dx = eye[0] - x, dy = eye[1] - y, dz = eye[2] - z, u = r * 1.03 / Math.hypot(dx, dy, dz); q.t.position.set(x + dx * u, y + dy * u, z + dz * u); q.t.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, "YXZ"); }
      q.t.visible = r > 0.05; q.t.scale.setScalar(Math.max(0.01, r * (q.box ? 2.1 : SM ? 3.1 : 2.5) * Math.min(1, (q.box ? 2.6 * q.w : 2.4) / q.len)));
    });
    let k = 0;
    for (const [a, b, hex, r] of edges) { const A = pool.find((q) => q.id === a), B2 = pool.find((q) => q.id === b); if (!A || !B2 || k >= 64) continue; rods.seg(k, A.c, B2.c, r || 0.045); rods.color(k, hex || "#64748b"); k++; }
    for (; k < 64; k++) rods.hide(k);
  }
  return { show, tick };
}

/* ======================= ds — стек, дараалал, хоёртын хайлтын мод (BST/AVL), граф ======================= */
// Шалгалт: 1…15-ыг өсөх дарааллаар оруулбал BST-ийн өндөр 15, амжилттай хайлтын дундаж (n+1)/2 = 8.00 харьцуулалт;
//   AVL төгс мод болж өндөр 4, дундаж (1·1 + 2·2 + 4·3 + 8·4)/15 = 49/15 = 3.27 → «n-ээр хэмжих» n = 15 дээр 8.00 ба 3.27 үзүүлнэ.
//   Граф: BFS, DFS хоёулаа ирмэг бүрийг хоёр талаас нь шалгана → шалгалт = 2|E|.
const hT = (t) => t ? t.h : 0, nodeT = (k, l = null, r = null) => ({ k, l, r, h: 1 + Math.max(hT(l), hT(r)) }), bf = (t) => hT(t.l) - hT(t.r);
const preT = (t, o = []) => { if (t) { o.push(t.k); preT(t.l, o); preT(t.r, o); } return o; };
const insT = (t, k) => !t ? nodeT(k) : k < t.k ? nodeT(t.k, insT(t.l, k), t.r) : k > t.k ? nodeT(t.k, t.l, insT(t.r, k)) : t;
const rotR = (t) => nodeT(t.l.k, t.l.l, nodeT(t.k, t.l.r, t.r)), rotL = (t) => nodeT(t.r.k, nodeT(t.k, t.l, t.r.l), t.r.r);
// AVL: |BF| > 1 оройг нэг эсвэл давхар эргэлтээр засна → [дэд мод, тайлбар, эргэлтийн тоо]
function fixT(t) {
  const b = bf(t);
  if (b > 1) return bf(t.l) >= 0 ? [rotR(t), "LL тохиолдол → баруун эргэлт", 1] : [rotR(nodeT(t.k, rotL(t.l), t.r)), "LR тохиолдол → давхар эргэлт", 2];
  if (b < -1) return bf(t.r) <= 0 ? [rotL(t), "RR тохиолдол → зүүн эргэлт", 1] : [rotL(nodeT(t.k, t.l, rotR(t.r))), "RL тохиолдол → давхар эргэлт", 2];
  return [t, "", 0];
}
const avlT = (t, k) => !t ? nodeT(k) : k === t.k ? t : fixT(k < t.k ? nodeT(t.k, avlT(t.l, k), t.r) : nodeT(t.k, t.l, avlT(t.r, k)))[0];
const sumD = (t, d = 1) => t ? d + sumD(t.l, d + 1) + sumD(t.r, d + 1) : 0;
// Модны нэг үйлдэл (find | ins | del) → алхам бүрийн зураг: {t: мод, cur, path, ok, bad, msg, ln, cmp, rot}
function treeOp(root, op, x, avl) {
  const F = [], up = [], keys = []; let cmp = 0, rot = 0, p = root;
  const add = (t, msg, ln, o) => F.push(Object.assign({ t, msg, ln, cmp, rot, path: keys.slice() }, o));
  const whole = (sub, i = up.length) => { for (let j = i - 1; j >= 0; j--) { const [q, d] = up[j]; sub = d ? nodeT(q.k, q.l, sub) : nodeT(q.k, sub, q.r); } return sub; };
  const climb = (sub, ln) => {
    if (!avl) return whole(sub);
    for (let i = up.length; i >= 0; i--) {
      if (sub && Math.abs(bf(sub)) > 1) { const b = bf(sub); add(whole(sub, i), `BF(${sub.k}) = ${b > 0 ? "+" : "−"}${Math.abs(b)} — тэнцвэр алдагдлаа`, ln, { bad: sub.k }); const [q, nm, k] = fixT(sub); rot += k; sub = q; add(whole(sub, i), nm, ln, { ok: sub.k }); }
      if (i) { const [q, d] = up[i - 1]; sub = d ? nodeT(q.k, q.l, sub) : nodeT(q.k, sub, q.r); }
    }
    return sub;
  };
  while (p) { cmp++; keys.push(p.k); if (x === p.k) break; const d = x > p.k ? 1 : 0; add(root, `${x} ${d ? ">" : "<"} ${p.k} → ${d ? "баруун" : "зүүн"} тийш`, d ? 4 : 3, { cur: p.k }); up.push([p, d]); p = d ? p.r : p.l; }
  if (op === "find") add(root, p ? `${x} олдлоо — ${cmp} харьцуулалт` : `${x} модонд алга — ${cmp} харьцуулалт`, p ? 2 : 5, p ? { ok: x } : { miss: 1 });
  else if (op === "ins") {
    if (p) add(root, `${x} аль хэдийн байна — давхардуулахгүй`, 2, { cur: x, miss: 1 });
    else { const T1 = whole(nodeT(x)), q = up.length ? up[up.length - 1] : null; add(T1, q ? `${x} → ${q[0].k}-ийн ${q[1] ? "баруун" : "зүүн"} хүүхэд` : `${x} → язгуур орой`, 5, { ok: x }); climb(nodeT(x), 7); }
  } else if (!p) add(root, `${x} модонд алга — устгах зүйлгүй`, 1, { miss: 1 });
  else {
    let sub = null;
    if (p.l && p.r) { let s = p.r; while (s.l) s = s.l; add(root, `Хоёр хүүхэдтэй: дараагийн түлхүүр (successor) = ${s.k}`, 6, { cur: x, ok: s.k }); up.push([nodeT(s.k, p.l, p.r), 1]); for (let q = p.r; q !== s; q = q.l) up.push([q, 0]); sub = s.r; }
    else { sub = p.l || p.r; add(root, sub ? `Нэг хүүхэдтэй: ${sub.k} байрыг нь эзэлнэ` : `Навч: ${x}-г шууд салгана`, 7, { cur: x }); }
    add(whole(sub), `${x}-г устгалаа`, 7, {}); climb(sub, 8);
  }
  return F;
}
// Модны нэвтрэлт: bfs — түвшнээр (дараалал), dfs — pre-order, in — эрэмбэтэй, post — навчнаас
function treeTrav(root, al) {
  const F = [], out = []; const add = (k, ln, aux) => { out.push(k); F.push({ t: root, cur: k, seen: out.slice(), out: out.slice(), aux, ln, cmp: out.length, rot: 0, path: [], msg: `visit(${k})` }); };
  if (al === "bfs") { const q = root ? [root] : []; while (q.length) { const p = q.shift(); if (p.l) q.push(p.l); if (p.r) q.push(p.r); add(p.k, 3, q.map((z) => z.k)); } }
  else { const rec = (p, st) => { if (!p) return; const s2 = st.concat(p.k); if (al === "dfs") add(p.k, 2, s2); rec(p.l, s2); if (al === "in") add(p.k, 3, s2); rec(p.r, s2); if (al === "post") add(p.k, 4, s2); }; rec(root, []); }
  return F;
}
// Граф: холбоост санамсаргүй граф ба BFS / DFS (goal — зорилтот орой)
function graphGen(seed, n) {
  const r = rng(seed), E = [], has = (a, b) => E.some((e) => e[0] === Math.min(a, b) && e[1] === Math.max(a, b)), put = (a, b) => { if (a !== b && !has(a, b)) E.push([Math.min(a, b), Math.max(a, b)]); };
  for (let i = 1; i < n; i++) put(i, Math.max(0, i - r.int(1, 3)));
  for (let k = 0, m = Math.round(n * 0.45); k < 60 && E.length < n - 1 + m; k++) put(r.int(0, n - 1), r.int(0, n - 1));
  return { n, E };
}
const VN = (i) => String.fromCharCode(65 + i), goalOf = (v, n) => n > 1 ? 1 + (Math.round(v) - 1) % (n - 1) : 0; // эхлэл нь үргэлж A
function graphTrav(G, dfs, goal) {
  const F = [], adj = Array.from({ length: G.n }, () => []), seen = new Set([0]), par = {}, dist = { 0: 0 }, out = []; let chk = 0;
  G.E.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); }); adj.forEach((a) => a.sort((x, y) => x - y));
  const path = () => { const p = [goal]; if (dist[goal] == null) return null; while (p[0] !== 0) p.unshift(par[p[0]]); return p; };
  const add = (msg, ln, aux, o) => F.push(Object.assign({ G, msg, ln, aux: aux.map(VN), par: { ...par }, seen: out.slice(), out: out.map(VN), cmp: chk, rot: 0 }, o)), q = [0];
  if (dfs) {
    seen.clear();
    while (q.length) {
      const u = q.pop(); if (seen.has(u)) { add(`pop ${VN(u)} — аль хэдийн үзсэн`, 3, q, { cur: u }); continue; }
      seen.add(u); out.push(u); add(`pop ${VN(u)} → visit(${VN(u)})`, 4, q, { cur: u });
      for (const v of adj[u].slice().reverse()) { chk++; if (!seen.has(v)) { par[v] = u; dist[v] = dist[u] + 1; q.push(v); } }
      add(`${VN(u)}-ийн хөршүүдийг стект түлхэв`, 6, q, { cur: u });
    }
  } else while (q.length) {
    const u = q.shift(); out.push(u); add(`dequeue ${VN(u)}, d = ${dist[u]}`, 2, q, { cur: u });
    for (const v of adj[u]) { chk++; if (!seen.has(v)) { seen.add(v); par[v] = u; dist[v] = dist[u] + 1; q.push(v); add(`${VN(u)} → ${VN(v)}: шинэ орой, d = ${dist[v]}`, 5, q, { cur: u, nw: v }); } }
  }
  const p = path(); add(p ? `${VN(0)} → ${VN(goal)} зам: ${p.length - 1} ирмэг` : `${VN(goal)} орой руу зам алга`, 1, [], { route: p, end: 1 }); return F;
}
const DSRC = {
  push: ["if top == CAP: overflow", "a[top] = x", "top = top + 1"], pop: ["if top == 0: underflow", "top = top - 1", "return a[top]"],
  enq: ["if n == CAP: overflow", "a[(head + n) % CAP] = x", "n = n + 1"], deq: ["if n == 0: underflow", "x = a[head]", "head = (head + 1) % CAP", "n = n - 1; return x"],
  scan: ["for i = 0 … n-1:", "  if a[i] == x: return i", "return -1   # олдсонгүй"],
  find: ["p = root", "while p != null:", "  if x == p.key: return p", "  if x < p.key: p = p.left", "  else: p = p.right", "return null   # олдсонгүй"],
  ins: ["p = root", "while p != null:", "  if x == p.key: return", "  if x < p.key: p = p.left", "  else: p = p.right", "parent.child = new Node(x)", "# AVL: доороос дээш шалгах", "if |BF(p)| > 1: rotate(p)"],
  del: ["p = root", "while p != null:", "  if x == p.key: break", "  if x < p.key: p = p.left", "  else: p = p.right", "if p.left and p.right:", "  p.key = min(p.right)", "parent.child = p.left or p.right", "if |BF(p)| > 1: rotate(p)"],
  bfsT: ["q = [root]", "while q:", "  p = q.dequeue()", "  visit(p)", "  if p.left:  q.enqueue(p.left)", "  if p.right: q.enqueue(p.right)"],
  dfsT: ["def pre(p):", "  if p == null: return", "  visit(p)", "  pre(p.left)", "  pre(p.right)"], inT: ["def inorder(p):", "  if p == null: return", "  inorder(p.left)", "  visit(p)", "  inorder(p.right)"],
  postT: ["def post(p):", "  if p == null: return", "  post(p.left)", "  post(p.right)", "  visit(p)"],
  bfsG: ["q = [s]; seen = {s}", "while q:", "  u = q.dequeue(); visit(u)", "  for v in adj[u]:", "    if v not in seen:", "      seen.add(v); q.enqueue(v)", "      parent[v] = u"],
  dfsG: ["st = [s]; seen = {}", "while st:", "  u = st.pop()", "  if u in seen: continue", "  seen.add(u); visit(u)", "  for v in adj[u]:", "    if v not in seen: push(v)"],
  buildtree: ["for x in data:", "  p = find_parent(root, x)", "  p.child = new Node(x)", "  # AVL: |BF| > 1 бол эргүүлнэ", "  rebalance(p)"], buildstack: ["for x in data:", "  push(x)"], buildqueue: ["for x in data:", "  enqueue(x)"], buildgraph: ["for (u, v) in edges:", "  adj[u].add(v)", "  adj[v].add(u)"],
};
M.ds = (X, K) => {
  const CAP = 10, MAXN = 31, SM = K.small, cx = SM ? 0 : -2.75, W = 6.4, TOP = 4.75, TZ = SM ? 2.2 : 2.95;
  const NAME = { stack: "Стек", queue: "Дараалал", tree: "Хоёртын хайлтын мод", graph: "Граф" };
  // суурь төлөв + одоогийн үйлдэл; алхам бүрийн зураг (F) эндээс дахин тооцогдоно
  const st = { seed: seed0(), S: [], Q: [], qh: 0, qn: 0, T: [], G: { n: 0, E: [] }, s: "tree", op: null, logged: false, swept: false };
  let F = [], lastB = null;

  /* ---- 3D: биетийн сан (itemKit), ирмэг, тавиурууд ---- */
  const view = SM ? K.view({ w: 9.8, h: 13, target: [0, 5.8, 0], dir: [0, 0.3, 1] }) : K.view({ w: 14.6, h: 7.4, target: [0, 2.85, 0], dir: [0.03, 0.34, 1] });
  const { show, tick: drawItems } = itemKit(K, view.pos);
  const base = K.put(K.plate(SM ? 9.4 : 8, 3.9, "#64748b", { grid: 12, line: "#8494ab" }), cx, 0, 0.75);
  const rack = K.put(K.sculpt("stk", (s) => {
    s.box(2.1, 0.14, 1.2, 0, 0, 0, "#475569"); [-1, 1].forEach((k) => s.box(0.08, 4.7, 1.0, k * 0.95, 0.1, 0, "#93a4bb").box(0.1, 4.75, 0.08, k * 0.95, 0.1, 0.52, "#64748b"));
    s.box(1.9, 4.6, 0.05, 0, 0.1, -0.5, "#b6c3d4"); for (let i = 0; i <= CAP; i++) s.box(0.16, 0.02, 0.08, -1.05, 0.14 + i * 0.44, 0.52, "#1e293b");
  }), cx, 0.12, 0.4);
  const ring = K.put(K.sculpt("que", (s) => { s.cyl(3.5, 3.6, 0.12, 0, 0, 0, "#64748b", { seg: 60 }).cyl(1.75, 1.75, 0.16, 0, 0, 0, "#cbd5e1", { seg: 48 }); for (let i = 0; i < CAP; i++) { const a = (i - 0.5) / CAP * Math.PI * 2 + Math.PI / 2; s.box(1.75, 0.05, 0.05, Math.cos(a) * 2.62, 0.12, Math.sin(a) * 2.62, "#e2e8f0", { ry: -a }); } }), cx, 0.12, 0.75); ring.scale.z = 0.72;
  const levels = K.group(); K.root.add(levels);
  const lvT = Array.from({ length: 8 }, (_, i) => { const r = K.rod(0.014, "#94a3b8"), t = K.text(`d = ${i}`, { h: 0.26, size: 44, color: "#475569" }); levels.add(r, t); return { r, t }; });
  const cone = K.geo("ptr", () => new K.T.ConeGeometry(0.16, 0.42, 16)), pA = K.mesh(cone, K.lit("#16a34a", 0.4)), pB = K.mesh(cone, K.lit("#ea580c", 0.4)); K.root.add(pA, pB);
  const lA = K.label("head", [0, 0, 0]), lB = K.label("tail", [0, 0, 0]), lM = K.label("", [cx, TOP + 0.75, 0.6]);
  const tray = K.put(K.plate(7.8, 0.78, "#334155"), cx, SM ? 0.12 : 0.02, TZ), trayT = K.text("Дараалал", { h: 0.34, size: 52, color: "#ffffff" }); trayT.rotation.x = -0.7; K.root.add(trayT);
  X.tag(rack, "Стекийн тавиур: 10 нүд, зөвхөн дээд талаас нь авна"); X.tag(ring, "Цагираг буфер (ring buffer): 10 нүд"); X.tag(base, "Өгөгдлийн бүтцийн тавцан");

  /* ---- алхмын зураг → 3D байрлал ---- */
  const idle = () => st.s === "stack" ? { S: st.S, cmp: 0 } : st.s === "queue" ? { Q: st.Q, qh: st.qh, qn: st.qn, cmp: 0 } : st.s === "tree" ? { t: st.T.reduce(insT, null), cmp: 0, path: [], rot: 0 } : { G: st.G, cmp: 0, seen: [] };
  const cur = () => P.i > 0 && F[P.i - 1] ? F[P.i - 1] : idle();
  const slot = (i) => { const a = i / CAP * Math.PI * 2 + Math.PI / 2; return [cx + Math.cos(a) * 2.62, Math.sin(a) * 2.62 * 0.72 + 0.75]; };
  const goalV = () => goalOf(X.p.v ?? 1, st.G.n);
  function layout() {
    const f = cur(), s = st.s, it = [], es = [];
    rack.visible = s === "stack"; ring.visible = s === "queue"; levels.visible = s === "tree"; pA.visible = s === "stack" || s === "queue"; pB.visible = s === "queue"; lA.show(pA.visible); lB.show(pB.visible);
    if (s === "stack") {
      f.S.forEach((v, i) => it.push({ id: "s" + i, txt: v, x: cx, y: 0.28 + i * 0.44, z: 0.45, r: 0.28, w: 3, box: true, c: i === f.hit ? "#16a34a" : i === f.at ? "#f59e0b" : "#2563eb" }));
      const y = 0.42 + f.S.length * 0.44; pA.position.set(cx + 1.45, y, 0.9); pA.rotation.set(0, 0, Math.PI / 2); lA.at([cx + (SM ? 2.9 : 2.2), y - (SM ? 0.5 : -0.12), 0.9]).set(`top = ${f.S.length}`);
    } else if (s === "queue") {
      for (let k = 0; k < f.qn; k++) { const i = (f.qh + k) % CAP, [x, z] = slot(i); it.push({ id: "q" + i, txt: f.Q[i], x, y: 0.26, z, r: 0.34, box: true, c: k === f.hit ? "#16a34a" : k === f.at ? "#f59e0b" : "#0d9488" }); }
      const tl = (f.qh + f.qn) % CAP, [hx, hz] = slot(f.qh), [qx, qz] = slot(tl), near = f.qh === tl;
      pA.position.set(hx, 1.25, hz); pB.position.set(qx + (near ? 0.35 : 0), 1.25, qz); pA.rotation.set(Math.PI, 0, 0); pB.rotation.set(Math.PI, 0, 0);
      lA.at([hx, 1.75, hz]).set(`head = ${f.qh}`); lB.at([qx, 1.75 + (near ? SM ? 1.05 : 0.6 : 0), qz]).set(`tail = ${tl}`);
    } else if (s === "tree") {
      const inO = []; (function rec(t, d) { if (!t) return; rec(t.l, d + 1); inO.push([t, d]); rec(t.r, d + 1); })(f.t, 0);
      const n = inO.length, h = hT(f.t), gx = Math.min(1.05, W / Math.max(1, n)), dy = Math.min(0.98, 4.0 / Math.max(1, h - 1)), r = clamp(gx * 0.5, 0.2, 0.37), seen = new Set(f.seen || []), onp = new Set(f.path || []);
      inO.forEach(([t, d], i) => {
        const k = t.k; it.push({ id: "t" + k, txt: k, x: cx + (i - (n - 1) / 2) * gx, y: TOP - 0.1 - d * dy, z: 0.4, r, c: k === f.bad ? "#e11d48" : k === f.ok ? "#16a34a" : k === f.cur ? "#f59e0b" : seen.has(k) ? "#0d9488" : onp.has(k) ? "#7c3aed" : "#2563eb" });
        for (const q of [t.l, t.r]) if (q) { const hot = onp.has(k) && (onp.has(q.k) || q.k === f.ok); es.push(["t" + k, "t" + q.k, hot ? "#7c3aed" : "#64748b", hot ? 0.07 : 0.045]); }
      });
      lvT.forEach((l, i) => { const on = i < h && h <= 8; l.r.visible = l.t.visible = on; if (on) { const y = TOP - 0.1 - i * dy; K.seg(l.r, [cx - 4, y, 0.1], [cx + 4, y, 0.1]); l.t.position.set(cx + 3.72, y + 0.18, 0.12); } });
    } else {
      const { n, E } = f.G, seen = new Set(f.seen || []), au = new Set(f.aux || []), rt = f.route || [], goal = goalV(), par = f.par || {};
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + Math.PI / 2, R = i % 2 ? 0.62 : 1;
        it.push({ id: "g" + i, txt: VN(i), x: cx - Math.cos(a) * 3.7 * R, y: 2.65 + Math.sin(a) * 2.05 * R, z: 0.4 + (i % 3 - 1) * 0.35, r: 0.38, c: rt.includes(i) ? "#16a34a" : i === f.cur ? "#f59e0b" : i === f.nw ? "#eab308" : seen.has(i) ? "#0d9488" : au.has(VN(i)) ? "#7c3aed" : i === goal ? "#be185d" : "#2563eb" });
      }
      E.forEach(([a, b]) => { const tr = par[a] === b || par[b] === a, k = rt.indexOf(a), on = k >= 0 && (rt[k - 1] === b || rt[k + 1] === b); es.push(["g" + a, "g" + b, on ? "#16a34a" : tr ? "#f59e0b" : "#94a3b8", on ? 0.09 : tr ? 0.07 : 0.035]); });
    }
    const aux = f.aux; tray.visible = trayT.visible = !!aux;
    if (aux) {
      const q = (st.op || [])[2] === "bfs"; K.setText(trayT, q ? "Дараалал" : "Стек"); trayT.position.set(cx - 3.1, SM ? 0.52 : 0.42, TZ + 0.1);
      aux.slice(0, 10).forEach((k, i) => it.push({ id: "a" + k + (aux.indexOf(k) === i ? "" : "." + i), txt: k, x: cx - 1.95 + i * 0.6, y: SM ? 0.24 : 0.14, z: TZ, r: 0.24, box: true, c: "#7c3aed" }));
    }
    show(it, es); lM.set(f.msg || ""); lM.show(!!f.msg); B.dirty();
  }

  /* ---- самбар: псевдокод + энэ үйлдлийн тоо ---- */
  const OPN = { add: { stack: "push(x)", queue: "enqueue(x)", tree: "insert(x)", graph: "ирмэг нэмэх" }, del: { stack: "pop()", queue: "dequeue()", tree: "delete(x)", graph: "ирмэг хасах" }, find: { stack: "хайх", queue: "хайх", tree: "search(x)", graph: "зам хайх" }, trav: { stack: "бүгдийг pop", queue: "бүгдийг dequeue", tree: "нэвтрэх", graph: "нэвтрэх" }, build: { stack: "дүүргэх", queue: "дүүргэх", tree: "байгуулах", graph: "үүсгэх" } };
  const BIGO = { add: { stack: "O(1)", queue: "O(1)", tree: "O(h)", graph: "O(1)" }, del: { stack: "O(1)", queue: "O(1)", tree: "O(h)", graph: "O(1)" }, find: { stack: "O(n)", queue: "O(n)", tree: "O(h)", graph: "O(V + E)" }, trav: { stack: "O(n)", queue: "O(n)", tree: "O(n)", graph: "O(V + E)" }, build: { stack: "O(n)", queue: "O(n)", tree: "O(n·h)", graph: "O(V + E)" } };
  function srcOf() {
    const o = st.op, s = st.s; if (!o) return s === "tree" ? DSRC.find : s === "graph" ? DSRC.bfsG : s === "stack" ? DSRC.push : DSRC.enq;
    const k = o[0], a = o[2]; if (k === "build") return DSRC["build" + s];
    if (s === "graph") return k === "trav" || k === "find" ? DSRC[a === "bfs" ? "bfsG" : "dfsG"] : DSRC.buildgraph;
    if (s === "tree") return k === "trav" ? DSRC[a + "T"] : DSRC[{ add: "ins", del: "del", find: "find" }[k]];
    return k === "find" ? DSRC.scan : s === "stack" ? (k === "add" ? DSRC.push : DSRC.pop) : k === "add" ? DSRC.enq : DSRC.deq;
  }
  const sizeOf = (f) => f.S ? f.S.length : f.Q ? f.qn : f.G ? f.G.n : preT(f.t).length;
  const B = K.board({ w: SM ? 9 : 4.9, h: SM ? 4.5 : 5.2, y: SM ? 6.1 : 0.75, at: SM ? [0, 0, -1.2] : [4.35, 0, -0.9], ry: SM ? 0 : -0.1, title: "Псевдокод ба үйлдлийн тоо", draw(c, WW, HH) {
    const f = cur(), o = st.op, k = o ? o[0] : "add", tall = HH > WW * 0.8, cw = tall ? WW - 28 : WW * 0.54, ch = tall ? HH * 0.44 : HH - 84;
    tx(c, NAME[st.s], 22, 36, { s: 36, w: 800, c: "#1e3a8a", max: WW * 0.6 }); pill(c, o ? OPN[k][st.s] : "бэлэн", WW * 0.64, 38, "#1d4ed8", "#ffffff", 28);
    code(c, 14, 70, cw, ch, srcOf(), { hl: o && P.i ? f.ln : null, s: tall ? 30 : 25 });
    const x = tall ? 22 : cw + 34, y0 = tall ? 70 + ch + 16 : 70, w = WW - x - 18, h = hT(f.t), n = sizeOf(f), R = [["Элемент n", nfi(n)], [st.s === "graph" ? "Ирмэг шалгалт" : "Харьцуулалт, алхам", nfi(f.cmp || 0)], ["Онолын ажил", BIGO[k][st.s]]];
    if (st.s === "tree") R.push(["Модны өндөр h", String(h)], ["h доод ⌈log₂(n+1)⌉", String(Math.ceil(Math.log2(n + 1)))], ["AVL эргэлт", nfi(f.rot || 0)]);
    else if (st.s === "graph") R.push(["|V|, |E|", `${f.G.n}, ${f.G.E.length}`]); else R.push(["Багтаамж", `${CAP} нүд`]);
    if (st.s === "queue") R.push(["Зөөлт", "0"], ["Энгийн массивт", "n − 1"]);
    const rh = tall ? 47 : 42, fs = tall ? 30 : 26; R.forEach(([a, b], i) => { tx(c, a, x, y0 + rh * (i + 0.5), { s: fs, w: 600, c: "#475569", max: w * 0.54 }); tx(c, b, x + w, y0 + rh * (i + 0.5), { s: fs, w: 800, a: "right", max: w * 0.45 }); });
    const y = y0 + rh * R.length + 14; if (f.out && f.out.length) { tx(c, "Гаралтын дараалал", x, y + 12, { s: 26, w: 800, c: "#0f766e" }); wrap(c, f.out.join(" "), x, y + 50, w, 36, { s: 30, w: 700, m: true }, 4); } } });

  /* ---- үйлдэл → алхмын жагсаалт ---- */
  function frames() {
    const [k, v, al, avl, ord, N, sd] = st.op, s = st.s, r = rng(sd), b = idle(), G = [], out = [];
    if (s === "stack") {
      const S = st.S, n = S.length;
      if (k === "add") return n >= CAP ? [{ S, msg: "Стек дүүрсэн — overflow", ln: 0, cmp: 1, err: 1 }] : [{ S, msg: `top = ${n} < ${CAP} — багтана`, ln: 0, cmp: 1 }, { S: S.concat(v), at: n, msg: `push(${v})`, ln: 1, cmp: 1 }, { S: S.concat(v), msg: `push(${v}) дууслаа`, ln: 2, cmp: 1 }];
      if (k === "del") return !n ? [{ S, msg: "Стек хоосон — underflow", ln: 0, cmp: 1, err: 1 }] : [{ S, at: n - 1, msg: `Дээд элемент: ${S[n - 1]}`, ln: 1, cmp: 1 }, { S: S.slice(0, -1), msg: `pop() → ${S[n - 1]}`, ln: 2, cmp: 1, out: [S[n - 1]] }];
      if (k === "find") { for (let i = n - 1, c = 1; i >= 0; i--, c++) { const ok = S[i] === v; G.push({ S, at: i, hit: ok ? i : -1, msg: ok ? `${v} олдлоо — ${c} харьцуулалт` : `${S[i]} ≠ ${v}`, ln: 1, cmp: c }); if (ok) return G; } G.push({ S, msg: `${v} алга — ${n} харьцуулалт`, ln: 2, cmp: n }); return G; }
      if (k === "trav") { for (let i = n - 1; i >= 0; i--) { out.push(S[i]); G.push({ S: S.slice(0, i), msg: `pop() → ${S[i]}`, ln: 2, cmp: out.length, out: out.slice() }); } return n ? G : [{ S, msg: "Стек хоосон", ln: 0, cmp: 0, out: [] }]; }
      const D = []; for (let i = 0; i < Math.min(CAP, N); i++) { D.push(ord === "asc" ? (i + 1) * 5 : r.int(1, 99)); G.push({ S: D.slice(), at: i, msg: `push(${D[i]})`, ln: 1, cmp: i + 1 }); } return G;
    }
    if (s === "queue") {
      const { Q, qh, qn } = st, t = (qh + qn) % CAP;
      if (k === "add") { if (qn >= CAP) return [{ Q, qh, qn, msg: "Дараалал дүүрсэн — overflow", ln: 0, cmp: 1, err: 1 }]; const Q2 = Q.slice(); Q2[t] = v; return [{ Q, qh, qn, msg: `n = ${qn} < ${CAP} — багтана`, ln: 0, cmp: 1 }, { Q: Q2, qh, qn: qn + 1, at: qn, msg: `a[${t}] = ${v}`, ln: 1, cmp: 1 }, { Q: Q2, qh, qn: qn + 1, msg: `tail → ${(t + 1) % CAP}`, ln: 2, cmp: 1 }]; }
      if (k === "del") return !qn ? [{ Q, qh, qn, msg: "Дараалал хоосон — underflow", ln: 0, cmp: 1, err: 1 }] : [{ Q, qh, qn, at: 0, msg: `Хамгийн түрүүнд орсон: ${Q[qh]}`, ln: 1, cmp: 1 }, { Q, qh: (qh + 1) % CAP, qn: qn - 1, msg: `dequeue() → ${Q[qh]}`, ln: 3, cmp: 1, out: [Q[qh]] }];
      if (k === "find") { for (let i = 0; i < qn; i++) { const q = Q[(qh + i) % CAP], ok = q === v; G.push({ Q, qh, qn, at: i, hit: ok ? i : -1, msg: ok ? `${v} олдлоо — ${i + 1} харьцуулалт` : `${q} ≠ ${v}`, ln: 1, cmp: i + 1 }); if (ok) return G; } G.push({ Q, qh, qn, msg: `${v} алга — ${qn} харьцуулалт`, ln: 2, cmp: qn }); return G; }
      if (k === "trav") { for (let i = 0; i < qn; i++) { out.push(Q[(qh + i) % CAP]); G.push({ Q, qh: (qh + i + 1) % CAP, qn: qn - i - 1, msg: `dequeue() → ${out[i]}`, ln: 3, cmp: i + 1, out: out.slice() }); } return qn ? G : [{ Q, qh, qn, msg: "Дараалал хоосон", ln: 0, cmp: 0, out: [] }]; }
      const Z = new Array(CAP).fill(0); for (let i = 0; i < Math.min(CAP, N); i++) { const j = (qh + i) % CAP; Z[j] = ord === "asc" ? (i + 1) * 5 : r.int(1, 99); G.push({ Q: Z.slice(), qh, qn: i + 1, at: i, msg: `enqueue(${Z[j]})`, ln: 1, cmp: i + 1 }); } return G;
    }
    if (s === "tree") {
      if (k === "trav") { const T2 = treeTrav(b.t, al); return T2.length ? T2 : [{ t: null, msg: "Мод хоосон", ln: 1, cmp: 0, rot: 0, path: [], out: [] }]; }
      if (k === "add" && st.T.length >= MAXN && !st.T.includes(v)) return [{ t: b.t, msg: `${MAXN} оройн хязгаарт хүрлээ`, ln: 0, cmp: 0, rot: 0, path: [], err: 1 }];
      if (k !== "build") return treeOp(b.t, { add: "ins", del: "del", find: "find" }[k], v, avl === "avl");
      const D = Array.from({ length: N }, (_, i) => Math.round((i + 1) * 99 / (N + 1))); if (ord === "rnd") r.shuffle(D); let t = null, cmp = 0, rot = 0;
      for (const x of D) {
        const q = treeOp(t, "ins", x, avl === "avl"), e = q[q.length - 1];
        q.forEach((z) => { if (z.bad != null || z.ok != null) G.push(Object.assign({}, z, { cmp: cmp + z.cmp, rot: rot + z.rot, path: [], ln: z.bad != null ? 3 : /тохиолдол/.test(z.msg) ? 4 : 2, msg: z.ok === x && z.bad == null && !/тохиолдол/.test(z.msg) ? `insert(${x})` : z.msg })); }); cmp += e.cmp; rot += e.rot; t = e.t;
      } return G;
    }
    if (k === "trav" || k === "find") return graphTrav(st.G, al !== "bfs", goalOf(v, st.G.n));
    const { n, E } = st.G;
    if (k === "add") { const no = []; for (let a = 0; a < n; a++) for (let z = a + 1; z < n; z++) if (!E.some((e) => e[0] === a && e[1] === z)) no.push([a, z]); const e = no.length ? r.pick(no) : null; return [{ G: { n, E: e ? E.concat([e]) : E }, seen: [], cmp: 1, ln: 1, msg: e ? `${VN(e[0])}–${VN(e[1])} ирмэг нэмэв` : "Граф бүрэн холбогдсон" }]; }
    if (k === "del") { const i = E.length ? r.int(0, E.length - 1) : -1, e = E[i]; return [{ G: { n, E: E.filter((_, j) => j !== i) }, seen: [], cmp: 1, ln: 1, msg: e ? `${VN(e[0])}–${VN(e[1])} ирмэгийг тасдав` : "Ирмэг алга" }]; }
    const G2 = graphGen(sd, clamp(N, 5, 12)); return [{ G: G2, seen: [], cmp: 0, ln: 1, msg: `|V| = ${G2.n}, |E| = ${G2.E.length}` }];
  }
  const P = K.player({ n: () => F.length, rate: () => X.p.rate, step: () => layout(), seek: () => layout(), end: finish, state(p) { X.act("step", { disabled: p.done }); } });
  // Өмнөх үйлдлийн эцсийн төлөвийг суурь болгож, шинэ үйлдлийн алхмуудыг тооцно
  function commit() { const e = F[F.length - 1]; if (st.op && e) { if (e.S) st.S = e.S.slice(); else if (e.Q) { st.Q = e.Q.slice(); st.qh = e.qh; st.qn = e.qn; } else if (e.G) st.G = e.G; else st.T = preT(e.t); } st.op = null; F = []; }
  function begin(k) {
    commit(); X.result(null); st.seed = st.seed * 48271 % 2147483647 || 7; st.op = [k, Math.round(X.p.v), X.p.algo, X.p.bal, X.p.ord, Math.round(X.p.n), st.seed]; st.logged = false;
    if (k === "build") { if (st.s === "tree") st.T = []; else if (st.s === "stack") st.S = []; else if (st.s === "queue") st.qn = 0; }
    F = frames(); P.seek(0); P.play();
  }
  function finish() {
    const f = cur(), k = st.op[0], s = st.s, n = sizeOf(f), h = hT(f.t);
    X.step(s === "stack" || s === "queue" ? 0 : s === "graph" ? 4 : k === "build" && st.op[3] === "avl" ? 3 : k === "build" && st.op[4] === "asc" ? 2 : 1);
    if (st.logged) return; st.logged = true; X.row([NAME[s] + (s === "tree" && st.op[3] === "avl" ? " (AVL)" : ""), OPN[k][s], n, f.cmp || 0, s === "tree" ? h : "—", BIGO[k][s]]);
    let r = "";
    if (f.err) r = `<b>${f.msg}.</b> Багтаамж шалгаагүй бол санах ойн хөрш хэсгийг дарж бичих алдаа гарна.`;
    else if (s === "stack") r = k === "trav" ? `<b>LIFO:</b> хамгийн сүүлд орсон элемент түрүүлж гарлаа: ${f.out.join(", ")}.` : k === "find" ? `Стекээс хайх нь шугаман: ${f.cmp} харьцуулалт, O(n).` : `${OPN[k][s]} — элементийн тооноос үл хамааран тогтмол ажил, O(1). Одоо n = ${n}.`;
    else if (s === "queue") r = k === "trav" ? `<b>FIFO:</b> орсон дарааллаараа гарлаа: ${f.out.join(", ")}.` : k === "find" ? `Шугаман хайлт: ${f.cmp} харьцуулалт, O(n).` : `Цагираг буферт head, tail заагч л шилжинэ: O(1), 0 зөөлт. Энгийн массиваас эхний элементийг авбал үлдсэн ${k === "del" ? n : Math.max(0, n - 1)} элементийг зөөх байсан.`;
    else if (s === "tree") {
      const lim = 1.4404 * Math.log2(n + 2) - 0.328, ok = h <= lim + 1e-9, avg = n ? sumD(f.t) / n : 0;
      r = k === "trav" ? `${f.out.length} оройг тус бүр нэг удаа үзлээ, O(n).${st.op[2] === "in" ? " In-order нэвтрэлт BST-ийн түлхүүрийг <b>өсөх дарааллаар</b> гаргана." : ""}` : `n = ${n}, өндөр h = <b>${h}</b>; амжилттай хайлтын дундаж <b>${avg.toFixed(2)}</b> харьцуулалт (шугаман жагсаалтад ${((n + 1) / 2).toFixed(1)}).<br>Тэнцвэрийн шалгуур h ≤ 1.44·log₂(n + 2) − 0.33 = ${lim.toFixed(1)}: <b>${ok ? "хангав" : "хангасангүй"}</b>.${ok ? "" : " Мод жагсаалт руу доройтжээ — «Тэнцвэржүүлэлт»-ийг AVL болгоод дахин байгуулна."}`;
    } else if (f.end) {
      const al = st.op[2] === "bfs" ? "BFS" : "DFS", p = f.route;
      r = `${al}: ${f.out.length} / ${f.G.n} оройд хүрч, ${f.cmp} ирмэг шалгав (2|E| = ${2 * f.G.E.length}).<br>${p ? `${p.map(VN).join(" → ")} — ${p.length - 1} ирмэг. ${al === "BFS" ? "BFS түвшнээр тэлдэг тул энэ нь <b>хамгийн цөөн ирмэгтэй</b> зам." : "DFS-ийн зам хамгийн богино байх албагүй — BFS-ээр шалгана."}` : "<b>Зорилтот орой тасарсан бүрэлдэхүүнд байна.</b>"}${f.out.length < f.G.n ? "<br>Граф холбоост биш болжээ: хүрээгүй орой үлдлээ." : ""}`;
    }
    if (r) X.result(r);
  }
  function drawSweep() {
    const A = [], S = [], V = [];
    for (const n of [7, 15, 31, 63, 127]) { const D = Array.from({ length: n }, (_, i) => i + 1); let a = 0; for (let k = 0; k < 8; k++) a += sumD(rng(9001 + k * 77).shuffle(D.slice()).reduce(insT, null)) / n; A.push([n, a / 8]); S.push([n, sumD(D.reduce(insT, null)) / n]); V.push([n, sumD(D.reduce(avlT, null)) / n]); }
    X.plotSet(0, A); X.plotSet(1, S); X.plotSet(2, V); return { A, S, V };
  }
  function sweep() { st.swept = true; const { A, S, V } = drawSweep(); X.step(5); X.result(`Амжилттай хайлтын дундаж харьцуулалт, n = 15: эрэмбэтэй оруулсан BST <b>${S[1][1].toFixed(2)}</b>, санамсаргүй BST ${A[1][1].toFixed(2)}, AVL <b>${V[1][1].toFixed(2)}</b>.<br>n = 127: ${S[4][1].toFixed(0)} / ${A[4][1].toFixed(1)} / ${V[4][1].toFixed(1)}. Онол: доройтсон мод (n + 1)/2, санамсаргүй BST 2(1 + 1/n)·Hₙ − 3 — тэнцвэржүүлэлт O(n)-ийг O(log n) болгодог.`); }
  return {
    title: "Өгөгдлийн бүтэц: стек, дараалал, мод, граф",
    goal: "Нэмэх, хасах, хайх, нэвтрэх үйлдлийн ажлын тоог дөрвөн бүтэц дээр хэмжиж, хоёртын хайлтын мод <b>хэзээ доройтож O(n) болдгийг</b> илрүүлэн AVL эргэлтээр засах.",
    theory: "<p><b>Стек</b> (stack) — LIFO, <b>дараалал</b> (queue) — FIFO. Хоёулаа нэмэх, хасах нь O(1). Дарааллыг цагираг буфераар хийвэл элемент зөөхгүй: tail = (head + n) mod CAP.</p><p><b>Хоёртын хайлтын мод</b> (BST): зүүн дэд мод &lt; түлхүүр &lt; баруун дэд мод. Үйлдлийн ажил өндөртэй пропорционал, O(h); ⌈log₂(n + 1)⌉ ≤ h ≤ n. Түлхүүр эрэмбэтэй ирвэл h = n болно.</p><p><b>AVL мод</b>: орой бүрд BF = h<sub>зүүн</sub> − h<sub>баруун</sub>, |BF| ≤ 1. Зөрчигдвөл LL, RR — нэг, LR, RL — давхар эргэлт. h ≤ 1.44·log₂(n + 2) − 0.33.</p><p><b>Граф</b>: BFS дараалал ашиглаж түвшнээр, DFS стек ашиглаж гүн рүү явна. Хөршийн жагсаалттай үед хоёулаа O(V + E); жингүй графт BFS хамгийн цөөн ирмэгтэй замыг олно.</p>",
    steps: ["Стек, дараалал дээр «Нэмэх», «Нэвтрэх»-ийг ажиллуулж гарах дарааллыг харьцуулна (LIFO, FIFO).", "Мод сонгож санамсаргүй дарааллаар «Байгуулах», дараа нь утга хайж харьцуулалтыг бүртгэнэ.", "Байгуулах дарааллыг «Өсөхөөр» болгож дахин байгуулаад модны өндөр юу болсныг оношилно.", "Тэнцвэржүүлэлтийг AVL болгож, эргэлтийг ажиглан тэнцвэрийн шалгуурыг хангуулна.", "Граф дээр BFS, DFS-ээр зорилтот орой хүртэлх замыг олж, шалгасан ирмэгийн тоог 2|E|-тэй тулгана.", "«n-ээр хэмжих» товчоор n = 7…127 мужид хайлтын дундажийг харьцуулна."],
    kit: ["10 нүдтэй стекийн тавиур", "10 нүдтэй цагираг буфер", "Бөмбөг, саваан мод ба граф", "Дараалал/стекийн туслах тавиур", "Псевдокод, тоолуурын самбар"],
    params: [
      { k: "s", n: "Бүтэц", opts: [["tree", "Хоёртын хайлтын мод (BST / AVL)"], ["stack", "Стек"], ["queue", "Дараалал (цагираг буфер)"], ["graph", "Граф"]], v: "tree" },
      { k: "v", n: "Утга x (графт зорилтот орой)", min: 1, max: 99, step: 1, v: 45 }, { k: "bal", n: "Тэнцвэржүүлэлт", opts: [["none", "Энгийн BST"], ["avl", "AVL (эргэлттэй)"]], v: "none" },
      { k: "algo", n: "Нэвтрэх, хайх арга", opts: [["bfs", "BFS — түвшнээр"], ["dfs", "DFS / pre-order"], ["in", "In-order (мод)"], ["post", "Post-order (мод)"]], v: "bfs" },
      { k: "ord", n: "Байгуулах өгөгдлийн дараалал", opts: [["rnd", "Санамсаргүй"], ["asc", "Өсөхөөр эрэмбэтэй"]], v: "rnd" }, { k: "n", n: "Байгуулах тоо n", min: 3, max: 15, step: 1, v: 15 }, { k: "rate", n: "Хурд", u: "алхам/с", min: 0.5, max: 12, step: 0.5, v: 2 }],
    actions: [{ k: "add", n: "Нэмэх", icon: "plus", pri: true }, { k: "del", n: "Хасах", icon: "minus" }, { k: "find", n: "Хайх", icon: "search" }, { k: "trav", n: "Нэвтрэх", icon: "play" }, { k: "build", n: "Байгуулах", icon: "shuffle" }, { k: "step", n: "Нэг алхам", icon: "check" }, { k: "sweep", n: "n-ээр хэмжих", icon: "rec" }],
    chart: { x: "Элементийн тоо n", y: "Дундаж харьцуулалт", type: "both", series: [{ n: "BST санамсаргүй", c: "#2563eb" }, { n: "BST эрэмбэтэй", c: "#e11d48" }, { n: "AVL", c: "#16a34a" }], yr: [0, 70], xr: [0, 128] },
    cols: ["Бүтэц", "Үйлдэл", "n", "Харьцуулалт / алхам", "Өндөр", "Онол"],
    view,
    reset() { Object.assign(st, { S: [24, 7, 61, 38], Q: [15, 72, 9, 44, 30, 0, 0, 0, 0, 0], qh: 0, qn: 5, T: [50, 25, 12, 37, 75, 62, 88], G: graphGen(st.seed, 9), s: X.p.s, op: null, logged: false, swept: false }); F = []; lastB = X.p.s; P.seek(0); },
    onParam(k, v) { if (k === "s" && v !== lastB) { commit(); lastB = st.s = v; P.seek(0); X.result(null); } else if (k === "v" && st.s === "graph") layout(); },
    onAction(k) { if (k === "step") { P.pause(); if (!P.done) P.next(); } else if (k === "sweep") sweep(); else begin(k); },
    tick(dt) { drawItems(dt, X.p.rate); },
    read() {
      const f = cur(), n = sizeOf(f), R = [["Бүтэц", st.s === "tree" ? "Мод" : NAME[st.s]], ["Элемент n", nfi(n)], [st.s === "graph" ? "Ирмэг шалгалт" : "Харьцуулалт", nfi(f.cmp || 0)], ["Алхам", `${P.i} / ${P.n}`]];
      if (st.s === "tree") R.push(["Өндөр h", nfi(hT(f.t))], ["Хайлтын дундаж", n ? (sumD(f.t) / n).toFixed(2) : "—"], ["AVL эргэлт", nfi(f.rot || 0)]); if (st.s === "graph") R.push(["|E|", nfi(f.G.E.length)], ["Зорилтот орой", VN(goalV())]); return R;
    },
    snap: () => pack({ ...st, run: P.snap() }),
    load(s) { keep(st, s); st.op = Array.isArray(s?.op) ? s.op : null; lastB = st.s; F = st.op ? frames() : []; P.load(s?.run); if (st.swept) drawSweep(); },
  };
};

/* ======================= os — процессын төлөвлөлт, хуудаслалт, мухардал ======================= */
// Шалгалт (Silberschatz, «Operating System Concepts»-ийн мэдэгдэж буй жишээ):
//   P1…P3 = 24, 3, 3 мс: FCFS дундаж хүлээлт 17 мс, SJF 3 мс, RR (q = 4) 17/3 = 5.67 мс · ирэлт 0,1,2,3, CPU 8,4,9,5 мс: SRTF 6.5, SJF 7.75 мс
//   10,1,2,1,5 мс, тэргүүлэх зэрэг 3,1,4,5,2: Priority 8.2 мс
//   7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1, 3 фрейм: FIFO 15, LRU 12, OPT 9 алдаа · Беладийн цуваа: FIFO 3 фрейм 9, 4 фрейм 10 алдаа
const JOBS = {
  s1: { n: "24, 3, 3 мс — зэрэг ирсэн", p: [[0, 24, 2], [0, 3, 1], [0, 3, 3]] },
  s2: { n: "8, 4, 9, 5 мс — 0,1,2,3 мс-д ирсэн", p: [[0, 8, 3], [1, 4, 1], [2, 9, 4], [3, 5, 2]] },
  s3: { n: "10, 1, 2, 1, 5 мс — тэргүүлэх зэрэгтэй", p: [[0, 10, 3], [0, 1, 1], [0, 2, 4], [0, 1, 5], [0, 5, 2]] },
  s4: { n: "Интерактив + урт тооцоо", p: [[0, 14, 4], [2, 2, 1], [5, 2, 1], [9, 3, 2], [12, 2, 1]] },
};
const CPUA = { fcfs: "FCFS", sjf: "SJF", srtf: "SRTF", rr: "Round Robin", prio: "Priority" };
// sched → {segs: [{p, a, b}] (p = −1 сул, −2 контекст солих), log: [{t, q, cur}], ct, wt, rt, tat, sw, T}
function sched(J, alg, q, sw) {
  const n = J.length, rem = J.map((j) => j[1]), ct = new Array(n).fill(0), st0 = new Array(n).fill(-1), inn = new Set(), rd = [], segs = [], log = []; let t = 0, cur = -1, left = 0, last = -1, done = 0, nsw = 0;
  const admit = () => J.map((j, i) => i).filter((i) => J[i][0] <= t + 1e-9 && !inn.has(i)).sort((a, b) => J[a][0] - J[b][0] || a - b).forEach((i) => { inn.add(i); rd.push(i); });
  const best = () => { const key = (i) => alg === "sjf" || alg === "srtf" ? rem[i] : alg === "prio" ? J[i][2] : 0; let k = 0; rd.forEach((i, j) => { if (key(i) < key(rd[k]) - 1e-9) k = j; }); return k; };
  const seg = (p, b) => { const s = segs[segs.length - 1]; if (s && s.p === p && Math.abs(s.b - t) < 1e-9) s.b = b; else segs.push({ p, a: t, b }); t = b; }; admit();
  for (let g = 0; done < n && g < 2000; g++) {
    if (cur < 0) {
      if (!rd.length) { log.push({ t, q: [], cur: -1 }); seg(-1, Math.min(...J.filter((_, i) => !inn.has(i)).map((j) => j[0]))); admit(); continue; }
      cur = rd.splice(best(), 1)[0]; left = q;
      if (last >= 0 && last !== cur) { nsw++; if (sw > 0) { log.push({ t, q: rd.slice(), cur, sw: 1 }); seg(-2, t + sw); admit(); } }
      if (st0[cur] < 0) st0[cur] = t; log.push({ t, q: rd.slice(), cur });
    }
    let d = rem[cur]; if (alg === "rr") d = Math.min(d, left); if (alg === "srtf") for (let i = 0; i < n; i++) if (!inn.has(i) && J[i][0] > t) d = Math.min(d, J[i][0] - t);
    seg(cur, t + d); rem[cur] -= d; left -= d; admit(); last = cur;
    if (rem[cur] < 1e-9) { ct[cur] = t; done++; cur = -1; } else if (alg === "rr" && left < 1e-9) { rd.push(cur); cur = -1; } else if (alg === "srtf" && rd.some((i) => rem[i] < rem[cur] - 1e-9)) { rd.push(cur); cur = -1; }
  }
  log.push({ t, q: [], cur: -1 }); const tat = ct.map((v, i) => v - J[i][0]), wt = tat.map((v, i) => v - J[i][1]), rt = st0.map((v, i) => v - J[i][0]); return { segs, log, ct, tat, wt, rt, sw: nsw, T: t };
}
const avgA = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const REFS = { sil: { n: "7 0 1 2 0 3 0 4 … (20 хандалт)", r: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1] }, bel: { n: "Беладийн цуваа 1 2 3 4 1 2 5 …", r: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5] }, loc: { n: "Байршлын зарчимтай (24 хандалт)", r: [1, 2, 1, 2, 3, 1, 2, 3, 3, 2, 6, 7, 6, 7, 8, 6, 7, 8, 8, 6, 1, 2, 1, 2] } };
const PGA = { fifo: "FIFO", lru: "LRU", opt: "OPT", clock: "Clock" };
// Хуудас солих алгоритм → хандалт бүрийн {p, hit, f: фрейм, out, fr: [...], ptr, bit}
function paging(ref, alg, m) {
  const fr = new Array(m).fill(-1), used = new Array(m).fill(-1), inT = new Array(m).fill(-1), bit = new Array(m).fill(0), out = []; let ptr = 0, faults = 0;
  ref.forEach((p, i) => {
    let f = fr.indexOf(p), hit = f >= 0, ev = -1;
    if (!hit) {
      faults++; f = fr.indexOf(-1);
      if (f < 0) {
        if (alg === "clock") { while (bit[ptr]) { bit[ptr] = 0; ptr = (ptr + 1) % m; } f = ptr; }
        else { const nx = (k) => { const j = ref.indexOf(fr[k], i + 1); return j < 0 ? 1e6 - inT[k] : j; }, key = alg === "fifo" ? (k) => inT[k] : alg === "lru" ? (k) => used[k] : (k) => -nx(k); f = 0; for (let k = 1; k < m; k++) if (key(k) < key(f)) f = k; }
      }
      ev = fr[f]; fr[f] = p; inT[f] = i; if (alg === "clock") ptr = (f + 1) % m;
    }
    used[f] = i; bit[f] = 1; out.push({ p, hit, f, out: ev, fr: fr.slice(), ptr, bit: bit.slice(), faults });
  });
  return { tr: out, faults };
}
// Мухардал: 5 урсгал, 5 түгжээ. Төлөв: 0 тооцоолж байна · 1 эхний түгжээ хүсч · 2 нэгийг барьж, хоёр дахийг хүлээж · 3 эгзэгтэй хэсэгт
function locks(seed, pol, N = 240) {
  const r = rng(seed), T = Array.from({ length: 5 }, (_, i) => ({ s: 0, c: r.int(0, 8), a: pol === "ord" ? Math.min(i, (i + 1) % 5) : i, b: pol === "ord" ? Math.max(i, (i + 1) % 5) : (i + 1) % 5, n: 0, w: 0, r: 0 })), own = new Array(5).fill(-1), F = []; let dead = -1;
  for (let k = 0; k < N; k++) {
    for (const i of r.shuffle([0, 1, 2, 3, 4])) {
      const q = T[i]; if (q.c > 0) { q.c--; continue; }
      if (q.s === 0) q.s = 1;
      if (q.s === 1) { if (own[q.a] < 0) { own[q.a] = i; q.s = 2; q.c = 2; } else q.w++; }
      else if (q.s === 2) { if (own[q.b] < 0) { own[q.b] = i; q.s = 3; q.c = r.int(2, 4); } else { q.w++; if (pol === "try") { own[q.a] = -1; q.s = 0; q.c = r.int(1, 5); q.r++; } } }
      else { own[q.a] = own[q.b] = -1; q.s = 0; q.n++; q.c = r.int(0, 5); }
    }
    // Хүлээлтийн граф (wait-for graph): i → хоёр дахь түгжээг нь барьж буй урсгал; цикл = мухардал
    let cyc = null; for (let i = 0; i < 5 && !cyc && pol !== "try"; i++) { const p = []; let u = i; while (u >= 0 && T[u].s === 2 && T[u].c <= 0 && own[T[u].b] >= 0 && own[T[u].b] !== u && !p.includes(u)) { p.push(u); u = own[T[u].b]; } if (p.length > 1 && u === p[0]) cyc = p; }
    F.push({ s: T.map((q) => q.s), own: own.slice(), n: T.map((q) => q.n), w: T.map((q) => q.w), r: T.map((q) => q.r), cyc });
    if (cyc) { if (dead < 0) dead = k; if (k > dead + 2) break; }
  }
  return { F, dead, T };
}
M.os = (X, K) => {
  const SM = K.small, PC = ["#2563eb", "#f97316", "#16a34a", "#db2777", "#7c3aed"], PN = (i) => "P" + (i + 1), st = { seed: seed0(), logged: false, swept: "", m: {} };
  let R = null, sc = "cpu"; // R — одоогийн загварчлалын бүтэн дүн

  /* ---- CPU: бэлэн дараалал → цөм → дууссан, урд талд 3D Гантт ---- */
  const gC = K.group(), gM = K.group(), gD = K.group(); K.root.add(gC, gM, gD);
  const inG = (g, m, x = 0, y = 0, z = 0, ry = 0) => { const o = m.g || m; o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return m; };
  const belt = inG(gC, K.conveyor({ l: 5.2, w: 1.15, y: 0.62 }), -3.9, 0, -0.2), chip = inG(gC, K.chip({ w: 1.9, pins: 8, label: "CPU" }), 0.9, 0.3, -0.2), cpuB = inG(gC, K.sculpt("sock", (s) => s.rbox(2.7, 0.3, 2.3, 0.05, 0, 0, 0, "#15803d").box(2.4, 0.02, 2.0, 0, 0.3, 0, "#166534")), 0.9, 0, -0.2), glow = inG(gC, K.mesh(K.boxGeo(), K.own("#22c55e", { op: 0.35 })), 0.9, 0.5, -0.2); glow.scale.set(1.5, 0.05, 1.5); void chip; void cpuB;
  inG(gC, K.plate(3.6, 1.7, "#64748b", { grid: 5, line: "#94a3b8" }), 4.95, 0, -0.2); const rail = inG(gC, K.plate(12.6, 1.0, "#334155"), 0, 0, 2.3);
  const tx3 = (g, s, x, y, z, o = {}) => { const t = K.text(s, Object.assign({ h: 0.32, size: 52, color: "#0f172a" }, o)); t.position.set(x, y, z); if (o.flat) t.rotation.x = -Math.PI / 2; if (o.tilt) t.rotation.x = -0.5; g.add(t); return t; };
  tx3(gC, "Бэлэн дараалал", -3.9, 0.3, 0.46, { color: "#1e3a8a", h: 0.3, bg: "#ffffff" }); tx3(gC, "Дууссан", 4.95, 0.3, 0.72, { color: "#166534", h: 0.3, bg: "#ffffff" });
  const fill = K.inst(K.boxGeo(), 5, { parent: gC, r: 0.4 }), ghost = K.inst(K.boxGeo(), 5, { parent: gC, op: 0.25 }), gan = K.inst(K.boxGeo(), 80, { parent: gC, r: 0.5 });
  const pos = Array.from({ length: 5 }, () => ({ x: -7, y: 0.64, z: -0.2, tx: -7, ty: 0.64, h: 1, th: 1, H: 1, on: false, t: tx3(gC, "P1", 0, 0, 0, { color: "#ffffff", h: 0.34, size: 64 }), u: tx3(gC, "0", 0, 0, 0, { color: "#0f172a", h: 0.34, size: 60 }) }));
  const gt = Array.from({ length: 16 }, () => tx3(gC, "P1", 0, 0, 0, { color: "#ffffff", h: 0.3, size: 60 })), tk = Array.from({ length: 12 }, () => tx3(gC, "0", 0, 0, 0, { color: "#ffffff", h: 0.24, size: 48, flat: true })), pin = inG(gC, K.mesh(K.boxGeo(), K.lit("#facc15", 0.8)), 0, 0.12, 2.3); pin.scale.set(0.06, 0.95, 0.8);

  /* ---- Хуудаслалт: хандалтын тууз, RAM фрейм, диск ---- */
  inG(gM, K.pcb({ w: 8.2, d: 1.9, c: "#166534", seed: 9 }), 0.2, 0.06, -0.3); const disk = inG(gM, K.db({ r: 0.75, h: 1.5 }), 6.0, 0, -0.3), cpu2 = inG(gM, K.chip({ w: 1.5, label: "CPU" }), -5.6, 0.05, -0.3); void cpu2;
  tx3(gM, "Диск", 6.0, 0.26, 0.6, { bg: "#ffffff", color: "#0e7490", h: 0.3 }); tx3(gM, "RAM фрейм", 0.2, 0.2, 0.86, { bg: "#ffffff", color: "#166534", h: 0.3 }); const tape = inG(gM, K.plate(12.6, 1.0, "#334155"), 0, 0, 2.3); X.tag(tape, "Хуудасны хандалтын цуваа"); X.tag(rail, "Гантт диаграмм: CPU-г хэн хэзээ эзэлснийг харуулна"); X.tag(disk.g, "Диск (swap) — алдаа гарсан хуудас эндээс уншигдана");
  const slotB = K.inst(K.boxGeo(), 7, { parent: gM, r: 0.7 }), pg = K.inst(K.boxGeo(), 9, { parent: gM, r: 0.45 }), cards = K.inst(K.boxGeo(), 24, { parent: gM, r: 0.6 }), pgT = Array.from({ length: 9 }, () => tx3(gM, "0", 0, 0, 0, { color: "#ffffff", h: 0.62, size: 80 })), cdT = Array.from({ length: 24 }, () => tx3(gM, "0", 0, 0, 0, { color: "#0f172a", h: 0.36, size: 60 })), hand = inG(gM, K.mesh(K.geo("ptr", () => new K.T.ConeGeometry(0.16, 0.42, 16)), K.lit("#f59e0b", 0.5)), 0, 0, 0); hand.rotation.x = Math.PI;
  const fly = { on: 0, t: 1, f: 0, p: 0, ev: -1 }; const px = (f, m) => 0.2 + (f - (m - 1) / 2) * 1.12;

  /* ---- Мухардал: 5 урсгал, 5 түгжээ ---- */
  inG(gD, K.sculpt("tbl", (s) => s.cyl(2.0, 2.0, 0.14, 0, 0.5, 0, "#64748b", { seg: 48, sz: 0.72 }).cyl(0.35, 0.7, 0.5, 0, 0, 0, "#475569")), 0, 0, 0.5);
  const ang = (i) => -Math.PI / 2 + i / 5 * Math.PI * 2, TP = (i, r) => [Math.cos(ang(i)) * r, Math.sin(ang(i)) * r * 0.72 + 0.5], thr = PC.map((c, i) => { const [x, z] = TP(i, 3.1), m = inG(gD, K.person({ c }), x, 0, z), l = K.led(0, 1.95, 0, 0.14, "off"); m.g.add(l); const t = tx3(gD, "T" + (i + 1), x, 0.16, z + 0.48, { color: "#ffffff", bg: c, h: 0.34 }); void t; return { x, z, l }; });
  const lk = PC.map((_, i) => { const [x, z] = TP(i - 0.5, 1.35), m = inG(gD, K.lock({ c: "#f59e0b" }), x, 0.64, z); m.g.scale.setScalar(0.62); return { m, x, z, cx: x, cz: z }; }), arcs = K.inst(K.rodGeo(), 10, { parent: gD, glow: true });

  const [B1, B2] = duo(K, { lt: "Төлөвийн хүснэгт", rt: "Үзүүлэлт", left: (c, W, H) => (sc === "cpu" ? bCpu : sc === "mem" ? bMem : bDead)(c, W, H, B1.fs), right: (c, W, H) => bRight(c, W, H, B2.fs) });
  function bCpu(c, W, H, fs) {
    const J = JOBS[X.p.set].p, T = now(), ok = P.done, y = panel(c, 8, 8, W - 16, H - 16, { t: `${CPUA[X.p.alg]} · t = ${nf(T, 1)} мс`, s: fs + 3 });
    table(c, 20, y, W - 40, Math.min(fs * 1.55, (H - y - 20) / (J.length + 1)), SM ? ["", "Ирэх", "CPU", "Хүлээ", "Хариу"] : ["Процесс", "Ирэх", "CPU", "Зэрэг", "Дуусах", "Эргэлт", "Хүлээлт", "Хариу"],
      J.map((j, i) => { const d = ok || R.ct[i] <= T + 1e-9, f = (v) => d ? nf(v, v % 1 ? 1 : 0) : "…"; return SM ? [PN(i), j[0], j[1], f(R.wt[i]), f(R.rt[i])] : [PN(i), j[0], j[1], j[2], f(R.ct[i]), f(R.tat[i]), f(R.wt[i]), f(R.rt[i])]; }), { s: fs * 0.9, hl: (r, k) => k === 0 ? mixc(PC[r], "#ffffff", 0.55) : null, cw: SM ? [0.8, 1, 1, 1.15, 1.15] : [1.25, 0.8, 0.8, 0.9, 1.1, 1.1, 1.25, 1.05] });
  }
  function bMem(c, W, H, fs) {
    const ref = REFS[X.p.ref].r, m = R.m, y = panel(c, 8, 8, W - 16, H - 16, { t: `${PGA[X.p.pal]} · ${m} фрейм`, sub: `алдаа ${P.i ? R.tr[P.i - 1].faults : 0}`, s: fs + 3 }), n = ref.length, cw = (W - 60) / (n + 1.4), rh = Math.min((H - y - 24) / (m + 2), fs * 1.5);
    tx(c, "r", 26, y + rh / 2, { s: fs * 0.8, w: 800, c: "#475569" });
    ref.forEach((p, i) => { const x = 26 + cw * (i + 1.4), q = R.tr[i], on = i < P.i; tx(c, p, x + cw / 2, y + rh / 2, { s: fs * 0.85, w: 800, a: "center", c: i === P.i - 1 ? "#c2410c" : "#0f172a" });
      for (let f = 0; f < m; f++) { const yy = y + rh * (f + 1); c.fillStyle = on ? (q.f === f ? (q.hit ? "#bbf7d0" : "#fecaca") : "#f1f5f9") : "#f8fafc"; c.fillRect(x + 1, yy + 1, cw - 2, rh - 2); if (on && q.fr[f] >= 0) tx(c, q.fr[f], x + cw / 2, yy + rh / 2, { s: fs * 0.8, a: "center" }); }
      if (on) tx(c, q.hit ? "·" : "F", x + cw / 2, y + rh * (m + 1.5), { s: fs * 0.8, w: 800, a: "center", c: q.hit ? "#16a34a" : "#dc2626" }); });
  }
  const DS = ["тооцоолж байна", "түгжээ хүсэв", "нэгийг барьж хүлээв", "эгзэгтэй хэсэгт"], DSs = ["тооцоо", "хүсэв", "хүлээв", "ажил"], DC = ["#64748b", "#d97706", "#dc2626", "#16a34a"];
  const dF = () => R.F[Math.max(0, P.i - 1)];
  function bDead(c, W, H, fs) {
    const f = P.i ? dF() : null, y = panel(c, 8, 8, W - 16, H - 16, { t: "Урсгалын төлөв (thread)", sub: `алхам ${P.i}`, s: fs + 3 }), rh = Math.min(fs * 1.55, (H - y - 20) / 6);
    table(c, 20, y, W - 40, rh, SM ? ["", "Төлөв", "Барьсан", "Ажил"] : ["Урсгал", "Төлөв", "Барьсан", "Ажил", "Хүлээлт", "Буцалт"], PC.map((_, i) => { const own = f ? f.own.map((o, k) => o === i ? "L" + (k + 1) : "").filter(Boolean).join(" ") || "—" : "—", s = f ? f.s[i] : 0; return SM ? ["T" + (i + 1), DSs[s], own, f ? f.n[i] : 0] : ["T" + (i + 1), DS[s], own, f ? f.n[i] : 0, f ? f.w[i] : 0, f ? f.r[i] : 0]; }), { s: fs * 0.88, cw: SM ? [0.6, 1.5, 1.4, 0.9] : [1, 2.5, 1.2, 0.8, 1.1, 1], hl: (r, k) => f && f.cyc && f.cyc.includes(r) ? "#fecaca" : k === 0 ? mixc(PC[r], "#ffffff", 0.55) : null });
  }
  function bRight(c, W, H, fs) {
    const x = 28, w = W - 56, ok = "#15803d", bad = "#b91c1c";
    if (sc === "cpu") {
      const y = panel(c, 8, 8, W - 16, H - 16, { t: "Дундаж хүлээлт, мс", sub: "бага нь сайн", s: fs + 3 }), L = Object.keys(CPUA).map((a) => { const r = sched(JOBS[X.p.set].p, a, X.p.q, X.p.sw), v = avgA(r.wt); return [CPUA[a] + (a === "rr" ? ` q=${X.p.q}` : ""), v, a === X.p.alg ? "#2563eb" : "#94a3b8", nf(v, 2)]; }); bars(c, x, y, w, H - y - 22, L, { s: fs * 0.95, lw: 0.4 });
    } else if (sc === "mem") {
      const i = P.i, f = i ? R.tr[i - 1].faults : 0, n = REFS[X.p.ref].r.length, p = i ? f / i : 0, y = panel(c, 8, 8, W - 16, H - 16, { t: "Хуудасны алдаа (page fault)", s: fs + 3 }), L = Object.keys(PGA).map((a) => { const v = paging(REFS[X.p.ref].r, a, R.m).faults; return [PGA[a], v, a === X.p.pal ? "#2563eb" : "#94a3b8", String(v)]; });
      bars(c, x, y, w, (H - y) * 0.56, L, { s: fs * 0.92, max: n, lw: 0.2 }); kv(c, x, y + (H - y) * 0.58, w, (H - y) * 0.17, [["Алдааны хувь p", `${nf(p * 100, 0)} %`], ["EAT = (1 − p)·200 нс + p·8 мс", KIT.dur((1 - p) * 200e-9 + p * 8e-3)]], fs * 0.92, 0.66);
    } else {
      const f = P.i ? dF() : null, tot = f ? f.n.reduce((a, b) => a + b, 0) : 0, y = panel(c, 8, 8, W - 16, H - 16, { t: "Мухардлын илрүүлэлт", s: fs + 3 }), cy = f && f.cyc;
      const y2 = kv(c, x, y, w, Math.min(fs * 1.6, (H - y) * 0.16), [["Дууссан ажил", nfi(tot)], ["Бүтээмж", f ? `${nf(tot / P.i * 100, 0)} / 100 алхам` : "—"], ["Хүлээлтийн граф", cy ? ["циклтэй", bad] : ["циклгүй", ok]]], fs);
      wrap(c, cy ? "МУХАРДАЛ: " + cy.concat(cy[0]).map((i) => "T" + (i + 1)).join(" → ") : X.p.lock === "ord" ? "Түгжээг дугаарын өсөх дарааллаар авдаг тул цикл үүсэх боломжгүй." : X.p.lock === "try" ? "Хоёр дахь түгжээ завгүй бол эхнийхээ тавьж буцна (hold-and-wait алга)." : "Урсгал бүр зүүн түгжээгээ түрүүлж авна — цикл үүсэж болзошгүй.", x, y2 + fs * 1.0, w, fs * 1.3, { s: fs * 0.95, w: 800, c: cy ? bad : "#334155" }, 4);
    }
  }

  /* ---- алхам: CPU 0.5 мс, санах ой нэг хандалт, түгжээ нэг алхам ---- */
  const now = () => Math.min(R.T, P.i * 0.5);
  const P = K.player({ n: () => !R ? 0 : sc === "cpu" ? Math.round(R.T * 2) : sc === "mem" ? R.tr.length : R.F.length, rate: () => X.p.rate * (sc === "cpu" ? 1 : sc === "mem" ? 0.25 : 0.6),
    step(i) { if (sc === "mem") { const q = R.tr[i]; Object.assign(fly, { t: q.hit ? 1 : 0, f: q.f, p: q.p, ev: q.out }); } paint(); }, seek() { fly.t = 1; paint(); }, end: finish,
    state(p) { X.act("run", { n: p.on ? "Түр зогсоох" : p.i && !p.done ? "Үргэлжлүүлэх" : "Ажиллуулах", icon: p.on ? "pause" : "play" }); X.act("step", { disabled: p.done }); X.act("back", { disabled: !p.i }); } });
  function paint() { B1.dirty(); B2.dirty(); if (sc === "cpu") paintCpu(); else if (sc === "mem") paintMem(); else paintDead(); }
  function paintCpu() {
    const J = JOBS[X.p.set].p, T = now(), sg = R.segs.find((s) => T >= s.a - 1e-9 && T < s.b - 1e-9), mx = Math.max(...J.map((j) => j[1])); let L = R.log[0]; for (const l of R.log) if (l.t <= T + 1e-9) L = l;
    const run = sg && sg.p >= 0 ? sg.p : -1, q = P.done ? [] : L.q.concat(J.map((_, i) => i).filter((i) => J[i][0] > L.t + 1e-9 && J[i][0] <= T + 1e-9 && i !== L.cur && !L.q.includes(i))); let nd = 0;
    pos.forEach((o, i) => {
      const j = J[i]; o.on = !!j; if (!j) return; const ran = R.segs.reduce((a, s) => s.p === i ? a + clamp(T - s.a, 0, s.b - s.a) : a, 0), rem = Math.max(0, j[1] - ran), k = q.indexOf(i), fin = rem < 1e-9; o.H = 0.3 + 1.25 * j[1] / mx; o.th = Math.max(0.03, o.H * rem / j[1]); K.setText(o.t, PN(i)); K.setText(o.u, Math.ceil(rem)); o.wait = !fin && i !== run;
      if (fin) { o.tx = 3.65 + nd++ * 0.65; o.ty = 0.14; } else if (i === run || (sg && sg.p === -2 && L.cur === i)) { o.tx = 0.9; o.ty = 0.54; } else if (k >= 0) { o.tx = -1.75 - k * 0.95; o.ty = 0.66; } else { o.tx = -6.35 - (J[i][0] > T ? 0.0 : 0); o.ty = 0.66; o.hid = J[i][0] > T; } if (!(J[i][0] > T)) o.hid = false;
    });
    glow.material.color.copy(X.col(run >= 0 ? PC[run] : sg && sg.p === -2 ? "#f59e0b" : "#94a3b8")); belt.run = !P.done && P.on;
    const S = 12 / R.T, x0 = -6; let nt = 0, nk = 0, i = 0, lastX = -99; gt.forEach((t) => { t.visible = false; }); tk.forEach((t) => { t.visible = false; });
    for (const s of R.segs) { if (s.a >= T || i >= 80) break; const b = Math.min(s.b, T), w = (b - s.a) * S; gan.set(i, x0 + (s.a + b) / 2 * S, 0.13, 2.22, Math.max(0.01, w - 0.02), s.p >= 0 ? 0.55 : 0.2, 0.5); gan.color(i, s.p >= 0 ? PC[s.p] : s.p === -2 ? "#f59e0b" : "#94a3b8"); i++;
      if (s.p >= 0 && w > 0.42 && nt < 16) { const t = gt[nt++]; K.setText(t, PN(s.p)); t.position.set(x0 + (s.a + b) / 2 * S, 0.41, 2.49); t.visible = true; } const ex = x0 + s.b * S; if (s.b <= T && ex - lastX > 0.62 && nk < 12) { const t = tk[nk++]; K.setText(t, nf(s.b, s.b % 1 ? 1 : 0)); t.position.set(ex, 0.13, 2.65); t.visible = true; lastX = ex; } }
    for (; i < 80; i++) gan.hide(i); pin.position.x = x0 + T * S;
  }
  function paintMem() {
    const m = R.m, q = P.i ? R.tr[P.i - 1] : null, ref = REFS[X.p.ref].r, n = ref.length, g = 12.3 / n;
    for (let f = 0; f < 7; f++) { if (f < m) { slotB.set(f, px(f, m), 0.14, -0.3, 1.0, 0.1, 1.2); slotB.color(f, q && q.f === f ? (q.hit ? "#22c55e" : "#ef4444") : "#1e293b"); } else slotB.hide(f); }
    for (let i = 0; i < 24; i++) { const t = cdT[i]; t.visible = i < n; if (i >= n) { cards.hide(i); continue; } const x = -6.15 + g * (i + 0.5), on = i === P.i - 1; cards.set(i, x, 0.13, 2.3, g * 0.82, on ? 0.5 : 0.22, 0.6); cards.color(i, i >= P.i ? "#e2e8f0" : R.tr[i].hit ? "#86efac" : "#fca5a5"); K.setText(t, ref[i]); t.position.set(x, on ? 0.9 : 0.6, 2.35); }
    hand.visible = X.p.pal === "clock" && !!q; if (q) hand.position.set(px(q.ptr, m), 1.75, -0.3);
  }
  function paintDead() {
    const f = P.i ? dF() : null; let k = 0; thr.forEach((t, i) => t.l.state(f ? ["off", "warn", "err", "ok"][f.s[i]] : "off"));
    lk.forEach((l, i) => { const o = f ? f.own[i] : -1; l.m.open(o < 0); const to = o >= 0 ? thr[o] : l; l.gx = o >= 0 ? lerp(l.x, to.x, 0.42) : l.x; l.gz = o >= 0 ? lerp(l.z, to.z, 0.42) : l.z; l.o = o; });
    for (let i = 0; i < 5; i++) { const s = f ? f.s[i] : 0, t = R.T[i], cy = f && f.cyc && f.cyc.includes(i); if (s === 2 || s === 1) { const L = lk[s === 2 ? t.b : t.a]; arcs.seg(k, [thr[i].x, 1.0, thr[i].z], [L.x, 1.0, L.z], cy ? 0.07 : 0.035); arcs.color(k, cy ? "#ef4444" : "#f59e0b"); } else arcs.hide(k); k++; if (f && (s === 2 || s === 3)) { const L = lk[t.a]; arcs.seg(k, [thr[i].x, 0.85, thr[i].z], [L.gx, 0.85, L.gz], 0.035); arcs.color(k, "#22c55e"); } else arcs.hide(k); k++; }
  }
  const CPUOK = 7;
  function finish() {
    if (sc === "cpu") {
      const w = avgA(R.wt), r = avgA(R.rt), u = JOBS[X.p.set].p.reduce((a, j) => a + j[1], 0) / R.T; if (X.p.alg === "fcfs") X.step(0); else if (w <= CPUOK + 1e-9) X.step(1); if (X.p.alg === "rr" && X.p.sw > 0) X.step(2);
      if (!st.logged) { X.row([CPUA[X.p.alg] + (X.p.alg === "rr" ? ` q=${X.p.q}` : ""), JOBS[X.p.set].n, +w.toFixed(2), `хариу ${nf(r, 2)} мс, CPU ${nf(u * 100, 0)} %`]); sweepCpu(); }
      X.result(`<b>${CPUA[X.p.alg]}</b>: дундаж хүлээлт <b>${nf(w, 2)} мс</b>, дундаж хариу ${nf(r, 2)} мс, контекст солилт ${R.sw} удаа, CPU ашиглалт ${nf(u * 100, 1)} %.<br>Шалгуур «дундаж хүлээлт ≤ ${CPUOK} мс»: <b>${w <= CPUOK + 1e-9 ? "хангав" : "хангасангүй"}</b>.${X.p.alg === "fcfs" && w > CPUOK ? " Урт процесс түрүүлж орсноос богино процессууд араас нь хүлээдэг — «цуваа үзэгдэл» (convoy effect). SJF эсвэл RR сонгож дахин хэмжинэ." : X.p.alg === "rr" ? (X.p.sw > 0 ? ` Солилтын алдагдал ${nf(R.sw * X.p.sw, 1)} мс: квант хэт бага бол CPU цагаа солилтод үрнэ.` : " Квант багасах тусам хариу хурдсаж, солилтын тоо өснө — солилтын хугацааг 0-ээс их болгож шалгана.") : X.p.alg === "prio" ? " Анхаар: доод зэргийн процесс «өлсөж» (starvation) болзошгүй тул бодит системд aging хэрэглэдэг." : " Гэхдээ бодит системд CPU-ийн дараагийн хугацааг урьдчилан мэдэхгүй тул үнэлгээ ашигладаг."}`);
    } else if (sc === "mem") {
      const ref = REFS[X.p.ref].r, n = ref.length, f = R.faults, o = paging(ref, "opt", R.m).faults, l3 = X.p.pal === "fifo" ? paging(ref, "fifo", R.m - 1).faults : 0, lim = Math.floor(o * 1.35), an = X.p.pal === "fifo" && R.m > 2 && f > l3; if (an) X.step(3); else if (X.p.pal !== "fifo") X.step(4);
      if (!st.logged) { X.row([`${PGA[X.p.pal]}, ${R.m} фрейм`, REFS[X.p.ref].n, f, `онолт ${nf((1 - f / n) * 100, 0)} %, EAT ${KIT.dur((1 - f / n) * 200e-9 + f / n * 8e-3)}`]); sweepMem(); }
      X.result(`<b>${PGA[X.p.pal]}</b>, ${R.m} фрейм: ${n} хандалтаас <b>${f} алдаа</b> (онолт ${nf((1 - f / n) * 100, 0)} %), OPT-ийн доод хязгаар ${o}.<br>Шалгуур «алдаа ≤ 1.35 × OPT = ${lim}»: <b>${f <= lim ? "хангав" : "хангасангүй"}</b>.${an ? `<br><b>Беладийн гажуудал:</b> ${R.m - 1} фреймд ${l3} алдаа байсан атал фрейм нэмэхэд ${f} болж өслөө. LRU, OPT-д ийм зүйл гардаггүй (стек алгоритм).` : ""}`);
    } else {
      const f = R.F[R.F.length - 1], tot = f.n.reduce((a, b) => a + b, 0), cy = f.cyc; if (X.p.lock !== "circ") X.step(5); if (!st.logged) X.row([{ circ: "Цагираг дараалал", ord: "Эрэмбэтэй түгжээ", try: "tryLock + буцалт" }[X.p.lock], `${P.n} алхам`, tot, cy ? `${R.dead + 1}-р алхамд мухардав` : `буцалт ${f.r.reduce((a, b) => a + b, 0)}`]);
      X.result(cy ? `<b>Мухардал</b> ${R.dead + 1}-р алхамд үүслээ: ${cy.concat(cy[0]).map((i) => "T" + (i + 1)).join(" → ")}. Коффманы 4 нөхцөл (харилцан үгүйсгэх, барьж хүлээх, булаахгүй байх, цагираг хүлээлт) зэрэг биеллээ. Аль нэгийг нь эвд: «Эрэмбэтэй» эсвэл «tryLock» сонгоно.` : X.p.lock === "circ" ? `Энэ удаа мухардал үүссэнгүй (${tot} ажил), гэхдээ энэ нь аюулгүй гэсэн үг биш — урсгалуудын солигдох дарааллаас хамаарна. «Шинэ өгөгдөл» дарж дахин шалгана.` : `Мухардалгүй: ${P.n} алхамд <b>${tot}</b> ажил дууслаа. ${X.p.lock === "ord" ? "Бүх урсгал бага дугаартай түгжээг эхэлж авдаг тул цагираг хүлээлт үүсэх боломжгүй." : `Буцалт ${f.r.reduce((a, b) => a + b, 0)} удаа — санамсаргүй хүлээлтгүй бол «амьд мухардал» (livelock) үүсэж болно.`}`);
    }
    st.logged = true;
  }
  function sweepCpu() { X.chartCfg({ x: "Алгоритм", y: "Дундаж хүлээлт, мс", lines: [{ y: CPUOK, c: "#16a34a", n: "шалгуур" }] }); X.bars(Object.keys(CPUA).map((a, i) => [CPUA[a].replace("Round Robin", "RR"), avgA(sched(JOBS[X.p.set].p, a, X.p.q, X.p.sw).wt), a === X.p.alg ? "#2563eb" : ["#94a3b8", "#a3a3a3"][i % 2]])); }
  function sweepMem() { X.bars(null); X.chartCfg({ x: "Фреймийн тоо", y: "Хуудасны алдаа", type: "both", lines: [], xr: [2, 7], yr: null, series: [{ n: "FIFO", c: "#e11d48" }, { n: "LRU", c: "#2563eb" }, { n: "OPT", c: "#16a34a" }, { n: "Clock", c: "#f59e0b" }] }); Object.keys(PGA).forEach((a, k) => X.plotSet(k, [2, 3, 4, 5, 6, 7].map((m) => [m, paging(REFS[X.p.ref].r, a, m).faults]))); }
  function chartFor() { if (sc === "cpu") sweepCpu(); else if (sc === "mem") sweepMem(); else { X.bars(null); X.chartCfg({ x: "Алхам", y: "Дууссан ажил", type: "line", lines: [], xr: null, series: [{ n: "Дууссан ажил", c: "#16a34a" }] }); const A = R.F.map((f, i) => [i + 1, f.n.reduce((a, b) => a + b, 0)]); X.plotSet(0, A.filter((_, i) => i % 3 === 0 || i === A.length - 1)); } }
  function rebuild() {
    sc = X.p.t; R = sc === "cpu" ? sched(JOBS[X.p.set].p, X.p.alg, X.p.q, X.p.sw) : sc === "mem" ? Object.assign(paging(REFS[X.p.ref].r, X.p.pal, X.p.fr), { m: Math.round(X.p.fr) }) : locks(st.seed, X.p.lock);
    gC.visible = sc === "cpu"; gM.visible = sc === "mem"; gD.visible = sc === "dead"; st.logged = false; P.pause(); P.seek(0); X.result(null); pos.forEach((o) => { o.x = o.tx; o.y = o.ty; o.h = o.th; }); chartFor();
  }
  return {
    title: "Үйлдлийн систем: процесс, санах ой, мухардал",
    goal: "CPU төлөвлөлтийн алгоритм сонгож дундаж хүлээлтийг <b>≤ 7 мс</b> болгох, хуудас солих алгоритмын алдааг OPT-той жишиж, 5 урсгалын <b>мухардлыг</b> оношлон арилгах.",
    theory: "<p><b>Төлөвлөлт:</b> эргэлтийн хугацаа TAT = дууссан − ирсэн; хүлээлт W = TAT − CPU хугацаа; хариу = эхэлсэн − ирсэн. FCFS — ирсэн дараалал, SJF — хамгийн богиныг (дундаж хүлээлтийг хамгийн бага болгодог), SRTF — түүний таслан эзлэх хувилбар, RR — q квантаар ээлжлэх.</p><p><b>Контекст солих</b> бүрд s мс алдана: CPU ашиглалт U = ΣCPU / (ΣCPU + k·s).</p><p><b>Хуудаслалт:</b> хуудас фреймд байхгүй бол алдаа (page fault) гарч дискнээс уншина. Үр дүнтэй хандалтын хугацаа EAT = (1 − p)·t<sub>RAM</sub> + p·t<sub>алдаа</sub>; t<sub>RAM</sub> = 200 нс, t<sub>алдаа</sub> = 8 мс үед p = 1/1000 ч EAT-ыг 8.2 мкс болгож 40 дахин удаашруулна.</p><p>FIFO — хамгийн эрт орсныг, LRU — хамгийн удаан хэрэглээгүйг, OPT — ирээдүйд хамгийн хожуу хэрэгтэйг, Clock — лавлах биттэй FIFO-г гаргана.</p><p><b>Мухардал</b> (deadlock) нь Коффманы 4 нөхцөл зэрэг биелэхэд үүснэ. Түгжээг нэгдсэн эрэмбээр авбал цагираг хүлээлт арилна.</p>",
    steps: ["«24, 3, 3 мс» ачааллыг FCFS-ээр ажиллуулж дундаж хүлээлтийг бүртгэнэ.", "SJF, SRTF, RR сонгож «дундаж хүлээлт ≤ 7 мс» шалгуурыг хангуулна.", "RR-ийн квант ба контекст солих хугацааг өөрчилж CPU ашиглалтын алдагдлыг хэмжинэ.", "Хуудаслалтад шилжиж Беладийн цувааг FIFO, 3 ба 4 фреймээр ажиллуулж гажуудлыг илрүүлнэ.", "Ижил цуваан дээр LRU, OPT, Clock-ийг жишиж EAT-ыг тооцно.", "Мухардлыг ажиллуулж циклийг олоод, түгжээ авах дүрмийг өөрчилж арилгана."],
    kit: ["Бэлэн дарааллын тууз, CPU, дууссан тавиур", "3D Гантт диаграмм", "RAM фрейм, диск, хандалтын тууз", "5 урсгал, 5 түгжээ", "Төлөв, үзүүлэлтийн самбар"],
    params: [
      { k: "t", n: "Судлах хэсэг", opts: [["cpu", "Процессын төлөвлөлт (CPU)"], ["mem", "Хуудаслалт (виртуал санах ой)"], ["dead", "Урсгал ба мухардал"]], v: "cpu" },
      { k: "set", n: "CPU: процессууд", opts: Object.entries(JOBS).map(([k, v]) => [k, v.n]), v: "s1" }, { k: "alg", n: "CPU: алгоритм", opts: [["fcfs", "FCFS — ирсэн дараалал"], ["sjf", "SJF — хамгийн богино"], ["srtf", "SRTF — үлдсэн нь хамгийн богино"], ["rr", "Round Robin"], ["prio", "Priority — тэргүүлэх зэрэг"]], v: "fcfs" },
      { k: "q", n: "CPU: RR квант q", u: "мс", min: 1, max: 10, step: 1, v: 4 }, { k: "sw", n: "CPU: контекст солих", u: "мс", min: 0, max: 2, step: 0.5, v: 0 },
      { k: "ref", n: "Санах ой: хандалтын цуваа", opts: Object.entries(REFS).map(([k, v]) => [k, v.n]), v: "bel" }, { k: "pal", n: "Санах ой: солих алгоритм", opts: Object.entries(PGA), v: "fifo" }, { k: "fr", n: "Санах ой: фреймийн тоо", min: 2, max: 7, step: 1, v: 3 },
      { k: "lock", n: "Түгжээ авах дүрэм", opts: [["circ", "Зүүн, дараа нь баруун (цагираг)"], ["ord", "Бага дугаараас (эрэмбэтэй)"], ["try", "tryLock, болохгүй бол буцах"]], v: "circ" }, { k: "rate", n: "Хурд", u: "×", min: 1, max: 20, step: 1, v: 6 }],
    actions: [{ k: "run", n: "Ажиллуулах", icon: "play", pri: true }, { k: "step", n: "Нэг алхам", icon: "plus" }, { k: "back", n: "Ухраах", icon: "minus" }, { k: "end", n: "Төгсгөл рүү", icon: "check" }, { k: "mix", n: "Шинэ өгөгдөл", icon: "shuffle" }],
    chart: { x: "Алгоритм", y: "Дундаж хүлээлт, мс", series: [{ n: "" }] }, cols: ["Арга", "Өгөгдөл", "Хүлээлт / алдаа / ажил", "Тайлбар"],
    view: wideView(K), reset: rebuild,
    onParam(k) { if (k === "rate") return; const g = { t: "*", set: "cpu", alg: "cpu", q: "cpu", sw: "cpu", ref: "mem", pal: "mem", fr: "mem", lock: "dead" }[k]; if (g === "*" || g === sc) rebuild(); },
    onAction(k) { if (k === "run") P.toggle(); else if (k === "step") { P.pause(); P.next(); } else if (k === "back") P.prev(); else if (k === "end") { P.pause(); if (!P.done) { P.seek(P.n); finish(); } } else { st.seed = seed0(); if (sc !== "dead") X.note("Энэ хэсэгт өгөгдлийг цуваа, процессын сонголтоор өөрчилнө"); rebuild(); } },
    tick(dt) {
      if (sc === "cpu") {
        const a = 1 - Math.exp(-dt * 9); belt.roll(belt.run ? dt * 0.8 : 0);
        pos.forEach((o, i) => { const v = o.on && !o.hid; o.t.visible = o.u.visible = v; if (!v) { fill.hide(i); ghost.hide(i); o.x = -6.35; return; } o.x += (o.tx - o.x) * a; o.y += (o.ty - o.y) * a; o.h += (o.th - o.h) * a; fill.set(i, o.x, o.y, -0.2, 0.6, o.h, 0.7); fill.color(i, PC[i]); ghost.set(i, o.x, o.y, -0.2, 0.62, o.H, 0.72); ghost.color(i, PC[i]); o.t.position.set(o.x, o.y + Math.max(0.2, o.h * 0.5), 0.18); o.u.position.set(o.x, o.y + o.H + 0.2, -0.1); });
      } else if (sc === "mem") {
        if (fly.t < 1) fly.t = Math.min(1, fly.t + dt * Math.max(1.4, X.p.rate * 0.3)); const m = R.m, q = P.i ? R.tr[P.i - 1] : null, e = ease(fly.t);
        for (let f = 0; f < 7; f++) { let p = q && f < m ? q.fr[f] : -1; const t = pgT[f]; t.visible = p >= 0; if (p < 0) { pg.hide(f); continue; } let x = px(f, m), y = 0.26, z = -0.3; if (f === fly.f && fly.t < 1) { x = lerp(6.0, x, e); y = lerp(1.5, y, e) + Math.sin(Math.PI * e) * 0.9; } pg.set(f, x, y, z, 0.86, 1.0, 0.9); pg.color(f, PC[p % 5]); K.setText(t, p); t.position.set(x, y + 0.5, z + 0.47); }
        const ev = fly.t < 1 && fly.ev >= 0; pgT[7].visible = ev; if (ev) { const x = lerp(px(fly.f, m), 6.0, e), y = lerp(0.26, 1.4, e) + Math.sin(Math.PI * e) * 1.9; pg.set(7, x, y, -0.3, 0.8 - 0.3 * e, 0.9 - 0.4 * e, 0.8); pg.color(7, "#94a3b8"); K.setText(pgT[7], fly.ev); pgT[7].position.set(x, y + 0.45, 0.14); } else pg.hide(7); disk.led(fly.t < 1 ? "warn" : "ok");
      } else { const a = 1 - Math.exp(-dt * 8); lk.forEach((l) => { l.cx += ((l.gx ?? l.x) - l.cx) * a; l.cz += ((l.gz ?? l.z) - l.cz) * a; l.m.g.position.set(l.cx, 0.64, l.cz); }); }
    },
    read() {
      if (!R) return []; if (sc === "cpu") return [["Хугацаа", nf(now(), 1), "мс"], ["Дундаж хүлээлт", P.done ? nf(avgA(R.wt), 2) : "…", P.done ? "мс" : ""], ["Дундаж хариу", P.done ? nf(avgA(R.rt), 2) : "…", P.done ? "мс" : ""], ["Контекст солилт", nfi(R.sw)], ["CPU ашиглалт", nf(JOBS[X.p.set].p.reduce((a, j) => a + j[1], 0) / R.T * 100, 0), "%"]];
      if (sc === "mem") { const f = P.i ? R.tr[P.i - 1].faults : 0, p = P.i ? f / P.i : 0; return [["Хандалт", `${P.i} / ${P.n}`], ["Хуудасны алдаа", nfi(f)], ["Онолт", nf((1 - p) * 100, 0), "%"], ["EAT", P.i ? KIT.dur((1 - p) * 200e-9 + p * 8e-3) : "—"], ["OPT хязгаар", nfi(paging(REFS[X.p.ref].r, "opt", R.m).faults)]]; }
      const f = P.i ? dF() : null; return [["Алхам", nfi(P.i)], ["Дууссан ажил", f ? nfi(f.n.reduce((a, b) => a + b, 0)) : "0"], ["Хүлээж буй урсгал", f ? nfi(f.s.filter((s) => s === 1 || s === 2).length) : "0"], ["Төлөв", f && f.cyc ? "мухардсан" : "хэвийн"]];
    },
    snap: () => pack({ ...st, run: P.snap() }),
    load(s) { keep(st, s); const lg = st.logged; rebuild(); P.load(s?.run); st.logged = lg; pos.forEach((o) => { o.x = o.tx; o.y = o.ty; o.h = o.th; }); },
  };
};

/* ======================= par — зэрэгцээ тооцоолол: Амдал, Густафсон, тэнцвэр, өрсөлдөөний нөхцөл ======================= */
// Шалгалт (f = 10 %, алдагдалгүй, тэнцүү даалгавар): Амдал S(4) = 1/(0.1 + 0.9/4) = 3.08, S(8) = 4.71, S(16) = 6.40, хязгаар 1/f = 10;
//   Густафсон S(8) = 8 − 0.1·7 = 7.30. Хэмжсэн S нь N нь p-д хуваагдах үед яг тэнцэнэ, Karp–Flatt e = 0.100.
//   Өрсөлдөөн: 4 урсгал × 8 нэмэлт = 32; mutex, atomic, reduction үргэлж 32, хамгаалалтгүй үед 32-оос бага.
const amdahl = (f, p) => 1 / (f + (1 - f) / p), gustaf = (f, p) => p - f * (p - 1);
// parSim: ажлыг p цөмд хуваарилсан бодит хуваарь → {T1, T, seg: [{c, a, b, k: "s" цуваа | "w" ажил | "o" синк, id}], S, E, e}
function parSim(o) {
  const { p, f, N, imb, ov, dyn, weak, seed } = o, r = rng(seed), W = 100, ser = f * W, par = (1 - f) * W * (weak ? p : 1), w = Array.from({ length: N }, () => Math.max(0.05, 1 + imb * r.g())), sum = w.reduce((a, b) => a + b, 0), d = w.map((v) => v / sum * par), seg = [], free = new Array(p).fill(ser); let lock = ser;
  if (ser > 0) seg.push({ c: 0, a: 0, b: ser, k: "s", id: -1 });
  const put = (c, k, len, id) => { if (len <= 0) return; seg.push({ c, a: free[c], b: free[c] + len, k, id }); free[c] += len; };
  if (p === 1) d.forEach((v, i) => put(0, "w", v, i)); // нэг цөм: синкийн алдагдалгүй цуваа хувилбар
  else if (dyn) d.forEach((v, i) => { let c = 0; for (let k = 1; k < p; k++) if (free[k] < free[c] - 1e-9) c = k; const st = Math.max(free[c], lock); if (ov > 0) { lock = st + ov; seg.push({ c, a: free[c], b: lock, k: "o", id: -1 }); free[c] = lock; } put(c, "w", v, i); });
  else { const q = Math.ceil(N / p); for (let c = 0; c < p; c++) put(c, "o", ov, -1); d.forEach((v, i) => put(Math.min(p - 1, Math.floor(i / q)), "w", v, i)); }
  let T = Math.max(...free); if (p > 1 && ov > 0) { const a = T; T += ov * Math.ceil(Math.log2(p)); for (let c = 0; c < p; c++) seg.push({ c, a, b: T, k: "o", id: -1 }); } // саад (barrier) — мод хэлбэрийн нийлэлт
  const T1 = ser + par, S = T1 / T, sync = seg.reduce((a, s) => a + (s.k === "o" ? s.b - s.a : 0), 0);
  return { T1, T, seg, S, E: S / p, e: p > 1 ? (1 / S - 1 / p) / (1 - 1 / p) : 0, d, idle: Math.max(0, 1 - (par + sync) / ((T - ser) * p)), sync: sync / ((T - ser) * p), bound: weak ? gustaf(f, p) : amdahl(f, p) };
}
// Өрсөлдөөний нөхцөл: урсгал бүр K удаа counter++ (load, add, store) хийнэ; slot бүрд урсгал бүр нэг микро үйлдэл гүйцэтгэнэ
function raceSim(p, K, mode, seed) {
  const r = rng(seed), T = Array.from({ length: p }, () => ({ pc: 0, reg: 0, n: 0, skip: 0 })), F = []; let mem = 0, own = -1, bus = -1;
  for (let k = 0; k < 2000 && T.some((t) => t.n < K || (mode === "red" && t.pc < 9)); k++) {
    const ev = []; let used = false; if (bus > 0) bus--;
    for (const i of r.shuffle(T.map((_, j) => j))) {
      const t = T[i]; if (mode !== "red" && t.n >= K) continue;
      if (mode === "red") { if (t.n < K) { t.reg++; t.n++; } else if (t.pc === 0 && !used && bus <= 0) { mem += t.reg; ev.push([i, 1, mem]); t.pc = 9; used = true; bus = 2; } else if (t.pc === 0) t.skip++; continue; }
      if (mode === "atomic") { if (!used && bus <= 0) { mem++; t.reg = mem; t.n++; used = true; bus = 2; ev.push([i, 1, mem]); } else t.skip++; continue; }
      if (mode === "none" && t.pc === 0 && r() < 0.25) continue; // урсгалууд яг ижил хэмнэлээр явдаггүй
      if (mode === "mutex" && t.pc === 0) { if (own < 0) { own = i; t.pc = 1; ev.push([i, 2, 0]); } else t.skip++; continue; }
      const q = mode === "mutex" ? t.pc - 1 : t.pc;
      if (q === 0) { t.reg = mem; t.pc++; ev.push([i, 0, mem]); } else if (q === 1) { t.reg++; t.pc++; } else if (q === 2) { mem = t.reg; ev.push([i, 1, mem]); if (mode === "mutex") t.pc++; else { t.pc = 0; t.n++; } } else { own = -1; t.pc = 0; t.n++; }
    }
    F.push({ mem, own, ev, reg: T.map((t) => t.reg), n: T.map((t) => t.n), w: T.map((t) => t.skip) });
  }
  return { F, mem, want: p * K, T: F.length };
}
M.par = (X, K) => {
  const SM = K.small, HS = 2.7, CX = 1.55, KI = 8, st = { seed: 20260, logged: false, pts: [], p1: 0, p4: 0, rk: "" }; let R = null, Q = null, sc = "amd";
  const gA = K.group(), gR = K.group(); K.root.add(gA, gR); const at = (g, m, x, y, z) => { const o = m.g || m; o.position.set(x, y, z); g.add(o); return m; }, txt = (g, s, x, y, z, o) => { const t = K.text(s, Object.assign({ h: 0.3, size: 52, color: "#0f172a" }, o)); t.position.set(x, y, z); g.add(t); return t; };

  /* ---- олон цөмт процессор: цөм бүр дээр хугацааны цамхаг өснө ---- */
  at(gA, K.sculpt("die", (s) => { s.rbox(7.0, 0.2, 4.5, 0.05, 0, 0, 0, "#166534").rbox(6.2, 0.14, 3.9, 0.04, 0, 0.2, 0, "#334155"); for (let i = 0; i < 22; i++) [-1, 1].forEach((k) => s.box(0.12, 0.04, 0.3, -3.15 + i * 0.3, 0.2, k * 2.1, "#e5c07b", { m: 1 })); }), CX, 0, 0.35);
  const cores = K.inst(K.boxGeo(), 16, { parent: gA, r: 0.5 }), segI = K.inst(K.boxGeo(), 260, { parent: gA, r: 0.45 }), pile = K.inst(K.boxGeo(), 64, { parent: gA, r: 0.5 }), plane = at(gA, K.mesh(K.boxGeo(), K.own("#38bdf8", { op: 0.16 })), CX, 0.4, 0.35); plane.scale.set(6.3, 0.02, 4.0);
  at(gA, K.plate(3.7, 1.3, "#64748b"), -4.75, 0, 0.35); txt(gA, "Даалгавар", -4.75, 0.3, 1.05, { color: "#1e3a8a", bg: "#ffffff" });
  at(gA, K.sculpt("ruler", (s) => { s.box(0.1, HS + 0.3, 0.1, 0, 0, 0, "#475569").box(0.7, 0.08, 0.5, 0, 0, 0, "#334155"); for (let i = 0; i <= 10; i++) s.box(i % 5 ? 0.18 : 0.34, 0.025, 0.06, 0.1, 0.34 + HS * i / 10, 0.03, "#1e293b"); }), 5.55, 0, 0.35); const rul = [0, 1, 2].map((i) => txt(gA, "0", 6.15, 0.36 + HS * i / 2, 0.4, { h: 0.28 }));
  const cT = Array.from({ length: 16 }, (_, i) => txt(gA, "C" + i, 0, 0, 0, { color: "#ffffff", h: 0.26, size: 48 })), lT = K.label("", [CX, 3.6, 0.35]);
  const cellOf = (c, p) => { const rows = Math.ceil(p / 4), z = Math.floor(c / 4); return [CX + (c % 4 - (Math.min(4, p) - 1) / 2) * 1.5, 0.35 + (z - (rows - 1) / 2) * (rows > 2 ? 0.95 : 1.3)]; };
  const HX = { s: "#dc2626", w: "#2563eb", o: "#d97706" };

  /* ---- өрсөлдөөний нөхцөл: урсгалууд ба дундын санах ой ---- */
  at(gR, K.plate(12.6, 5.0, "#64748b", { grid: 14, line: "#8494ab" }), 0, 0, 0.5); const G = K.graph({ v: 6 }); const mdb = K.chip({ w: 1.9, pins: 8, label: "RAM" }); G.node("m", { at: [0, 0.12, -0.5], model: mdb, ay: 0.35 }); gR.add(G.nodes.m.g);
  const ths = Array.from({ length: 8 }, (_, i) => { const m = K.chip({ w: 1.05, pins: 4, c: "#1e3a8a", label: "T" + (i + 1) }), n = G.node("t" + i, { at: [0, 0.12, 2], model: m, ay: 0.3 }); gR.add(n.g); const l = G.link("m", "t" + i, { c: "#94a3b8", r: 0.03 }); gR.add(l.g); const t = txt(gR, "0", 0, 0, 0, { h: 0.42, color: "#ffffff", bg: "#1e3a8a", size: 60 }); return { n, l, t }; });
  const memT = txt(gR, "0", 0, 1.25, -0.5, { h: 0.95, size: 90, color: "#ffffff", bg: "#0f172a" }), lockM = at(gR, K.lock({}), 1.9, 0.12, -0.5), memL = K.label("counter (дундын санах ой)", [0, 2.0, -0.5], { wide: true });

  const [B1, B2] = duo(K, { lt: "Хурдсалтын муруй", rt: "Хэмжилт", left: (c, W, H) => drawL(c, W, H, B1.fs), right: (c, W, H) => drawR(c, W, H, B2.fs) });
  const opts = (p) => ({ p: p ?? Math.round(X.p.p), f: X.p.f / 100, N: Math.round(X.p.N), imb: X.p.imb / 100, ov: X.p.ov, dyn: X.p.sch === "dyn", weak: X.p.law === "weak", seed: st.seed });
  function drawL(c, W, H, fs) {
    if (sc === "amd") {
      const f = X.p.f / 100, A = [], U = [], I = []; for (let p = 1; p <= 16; p += 0.5) { A.push([p, amdahl(f, p)]); U.push([p, gustaf(f, p)]); I.push([p, p]); } const y = panel(c, 8, 8, W - 16, H - 16, { t: "Хурдсалт S(p)", sub: `f = ${nf(X.p.f, 0)} %`, s: fs + 2 });
      plot(c, 14, y, W - 34, H - y - 14, [{ pts: I, c: "#94a3b8", dash: [8, 8], w: 3, n: "идеал" }, { pts: A, c: "#e11d48", n: "Амдал" }, { pts: U, c: "#16a34a", n: "Густафсон" }, { pts: st.pts.map((q) => [q[0], q[1]]), c: "#2563eb", line: false, dots: SM ? 11 : 8, n: "хэмжсэн" }], { xr: [1, 16], yr: [0, 16], xl: "цөмийн тоо p", s: fs * 0.82, lines: P.done && R ? [{ x: X.p.p, c: "#2563eb" }] : [] });
    } else {
      const k = Math.max(0, P.i - 1), F = Q.F, A = F.slice(0, P.i).map((q, i) => [i + 1, q.mem]), y = panel(c, 8, 8, W - 16, H - 16, { t: "counter-ийн утга", sub: `slot ${P.i}`, s: fs + 2 }); void k;
      plot(c, 14, y, W - 34, H - y - 14, [{ pts: A, c: "#2563eb", n: "counter" }], { xr: [0, Math.max(10, Q.T)], yr: [0, Q.want * 1.1], xl: "хугацаа, slot", s: fs * 0.82, lines: [{ y: Q.want, c: "#16a34a", n: `зөв хариу ${Q.want}` }], legend: false });
    }
  }
  function drawR(c, W, H, fs) {
    const x = 28, w = W - 56;
    if (sc === "amd") {
      const d = P.done, y = panel(c, 8, 8, W - 16, H - 16, { t: "Гүйцэтгэлийн хэмжүүр", sub: `p = ${R.p}`, s: fs + 2 }), rh = Math.min(fs * 1.55, (H - y - 18) / 7), v = (q) => d ? q : "…";
      kv(c, x, y, w, rh, [["T₁ → Tₚ", `${nf(R.T1, 0)} → ${v(nf(R.T, 1))} мс`], ["Хурдсалт S = T₁/Tₚ", [v(nf(R.S, 2)), "#1d4ed8"]], [X.p.law === "weak" ? "Густафсоны онол" : "Амдалын онол", nf(R.bound, 2)], ["Үр ашиг E = S/p", v(nf(R.E * 100, 0) + " %")], ["Karp–Flatt e", v(nf(R.e, 3))], ["Сул зогсолт", v(nf(R.idle * 100, 0) + " %")], ["Синкийн алдагдал", v(nf(R.sync * 100, 0) + " %")]], fs, 0.62);
    } else {
      const q = P.i ? Q.F[P.i - 1] : null, done = q ? q.n.reduce((a, b) => a + b, 0) : 0, y = panel(c, 8, 8, W - 16, H - 16, { t: { none: "Хамгаалалтгүй counter++", mutex: "mutex: lock / unlock", atomic: "atomic fetch_add", red: "reduction: локал нийлбэр" }[X.p.syn], s: fs + 2 }), m = q ? q.mem : 0;
      const src = { none: ["reg = load(counter)", "reg = reg + 1", "store(counter, reg)"], mutex: ["lock(m)", "counter = counter + 1", "unlock(m)"], atomic: ["fetch_add(&counter, 1)", "# нэг салшгүй үйлдэл"], red: ["local[i] += 1    # синкгүй", "fetch_add(&counter, local[i])"] }[X.p.syn];
      code(c, 20, y, W - 40, fs * 1.42 * 3 + fs * 0.7, src, { s: fs * 0.86 }); const y2 = y + fs * 5.3; kv(c, x, y2, w, Math.min(fs * 1.5, (H - y2 - 16) / 4), [["Хийсэн counter++", nfi(done)], ["counter", [nfi(m), X.p.syn !== "red" && m < done ? "#b91c1c" : "#15803d"]], ["Алдагдсан шинэчлэл", X.p.syn === "red" ? "0" : nfi(Math.max(0, done - m))], ["Хүлээсэн slot", q ? nfi(q.w.reduce((a, b) => a + b, 0)) : "0"]], fs);
    }
  }

  const P = K.player({ n: () => !R && !Q ? 0 : sc === "amd" ? Math.ceil(R.T) : Q.F.length, rate: () => X.p.rate * (sc === "amd" ? 1.2 : 0.5),
    step(i) { if (sc === "race") for (const [t, k, v] of Q.F[i].ev) if (k < 2) G.send(k ? ["t" + t, "m"] : ["m", "t" + t], { c: k ? "#f97316" : "#2563eb", dur: clamp(1.2 / X.p.rate, 0.18, 0.7), size: 0.3, label: !SM && Q.F[i].ev.length < 3 ? String(v) : undefined }); paint(); }, seek() { G.clear(); paint(); }, end: finish,
    state(p) { X.act("run", { n: p.on ? "Түр зогсоох" : p.i && !p.done ? "Үргэлжлүүлэх" : "Ажиллуулах", icon: p.on ? "pause" : "play" }); X.act("step", { disabled: p.done }); } });
  function paint() {
    B1.dirty(); B2.dirty(); if (sc === "race") { const q = P.i ? Q.F[P.i - 1] : null, done = q ? q.n.reduce((a, b) => a + b, 0) : 0; K.setText(memT, q ? q.mem : 0); ths.forEach((t, i) => { if (i >= Q.p) return; K.setText(t.t, q ? q.reg[i] : 0); t.n.set({ halo: q && q.own === i ? "warn" : q && q.ev.some((e) => e[0] === i) ? "info" : null }); }); lockM.open(!q || q.own < 0); memL.set(X.p.syn !== "red" && q && done > q.mem ? `${done - q.mem} нэмэлт алдагдсан!` : "counter (дундын санах ой)").hot(!!q && X.p.syn === "none" && done > q.mem); return; }
    const T = Math.min(R.T, P.i), p = R.p, kH = HS / R.scale, y0 = 0.36; let k = 0, n = 0; const live = new Array(p).fill(0);
    for (const s of R.seg) { if (s.a >= T || k >= 260) continue; const [x, z] = cellOf(s.c, p), b = Math.min(s.b, T), h = (b - s.a) * kH; segI.set(k, x, y0 + s.a * kH, z, 0.86, Math.max(0.004, h - 0.012), 0.62); segI.color(k, s.k === "w" && s.id % 2 ? "#1e40af" : HX[s.k]); k++; if (s.b > T - 1e-9 || T >= R.T) live[s.c] = 1; } for (; k < 260; k++) segI.hide(k);
    const start = []; R.seg.forEach((s) => { if (s.k === "w") start[s.id] = s; });
    for (let i = 0; i < 64; i++) { const s = start[i]; if (!s || s.a < T) { pile.hide(i); continue; } const q = 0.14 + 0.2 * Math.cbrt(R.d[i] / R.dm), hx = -6.2 + (i % 8) * 0.415, hy = 0.14 + Math.floor(i / 8) * 0.36, go = clamp((T - (s.a - 2.2)) / 2.2, 0, 1), [cx2, cz] = cellOf(s.c, p); pile.set(i, lerp(hx, cx2, go), lerp(hy, y0 + s.a * kH, go) + Math.sin(Math.PI * go) * 0.8, lerp(0.35, cz, go), q, q, q); pile.color(i, "#3b82f6"); n++; }
    for (let c = 0; c < 16; c++) { const t = cT[c]; t.visible = c < p; if (c >= p) { cores.hide(c); continue; } const [x, z] = cellOf(c, p); cores.set(c, x, 0.3, z, 1.15, 0.06, 0.78); cores.color(c, live[c] && T < R.T && T > 0 ? "#15803d" : "#1e293b"); t.position.set(x, 0.42, z + 0.42); }
    plane.position.y = y0 + T * kH; lT.at([CX, y0 + Math.max(T * kH, 0.4) + 0.55, 0.35]).set(P.done ? `Tₚ = ${nf(R.T, 1)} мс · S = ${nf(R.S, 2)}` : `t = ${nf(T, 0)} мс · үлдсэн ${n} даалгавар`).hot(P.done);
  }
  // Karp–Flatt: strong үед e ≈ f; weak үед ажил p дахин өсдөг тул цуваа хувь f/(f + (1 − f)p) болж багасна
  const kf = (p) => { const f = X.p.f / 100, w = X.p.law === "weak", t = w ? f / (f + (1 - f) * p) : f; return Math.abs(R.e - t) < 0.005 ? `Karp–Flatt e = ${nf(R.e, 3)} нь ${w ? "өссөн ажил дахь цуваа хувь f/(f + (1 − f)·p)" : "f"} = ${nf(t, 3)}-тай тэнцүү — хурдсалтыг зөвхөн цуваа хэсэг хязгаарлаж байна.` : `Karp–Flatt e = ${nf(R.e, 3)} нь цуваа хувь ${nf(t, 3)}-аас их — зөрүү нь тэнцвэргүй хуваарилалт, синкийн алдагдал.`; };
  function finish() {
    if (sc === "amd") {
      const p = R.p, q = R.S / R.bound, ok = q >= 0.9; if (p === 1) st.p1 = 1; else if (p === 4) st.p4 = 1; if (st.p1 && st.p4) X.step(0); if (X.p.law === "weak" && p > 1) X.step(2); if (p === 8 && X.p.imb >= 40 && X.p.ov >= 0.1 && ok) X.step(3);
      if (!st.logged) { st.logged = true; st.pts = st.pts.filter((a) => a[0] !== p).concat([[p, +R.S.toFixed(4)]]).sort((a, b) => a[0] - b[0]); X.row([p, `${X.p.f} %`, X.p.law === "weak" ? "өсөх ажил" : "тогтмол ажил", +R.T.toFixed(2), +R.S.toFixed(3), `${nf(R.E * 100, 0)} %`, +R.e.toFixed(3)]); X.plotSet(0, st.pts); B1.dirty(); }
      X.result(`p = ${p}: S = <b>${nf(R.S, 2)}</b>, онолын хязгаар ${nf(R.bound, 2)}${X.p.f > 0 && X.p.law !== "weak" ? ` (p → ∞ үед 1/f = ${nf(100 / X.p.f, 1)})` : ""}, үр ашиг ${nf(R.E * 100, 0)} %.<br>Шалгуур «S ≥ 0.9 × онол»: <b>${ok ? "хангав" : "хангасангүй"}</b> (${nf(q * 100, 0)} %).${ok ? p > 1 ? ` ${kf(p)}` : "" : R.idle > R.sync ? ` Сул зогсолт ${nf(R.idle * 100, 0)} %: ажил жигд бус хуваарилагджээ — динамик хуваарилалт эсвэл илүү жижиг даалгавар (N ↑) сонгоно.` : ` Синкийн алдагдал ${nf(R.sync * 100, 0)} %: даалгавар хэт жижиг тул цөмүүд дарааллын түгжээг хүлээж байна — N-ийг багасгана.`}`);
    } else {
      const ok = Q.mem === Q.want; if (X.p.syn === "none") X.step(4); else { if (!st.rk.includes(X.p.syn[0])) st.rk += X.p.syn[0]; if (st.rk.length === 3) X.step(5); } if (!st.logged) { st.logged = true; X.row([Q.p, { none: "хамгаалалтгүй", mutex: "mutex", atomic: "atomic", red: "reduction" }[X.p.syn], "өрсөлдөөн", Q.T, `${Q.mem} / ${Q.want}`, ok ? "зөв" : "алдаатай", "—"]); }
      X.result(ok ? `<b>counter = ${Q.mem}</b> — зөв, ${Q.T} slot зарцуулав. ${X.p.syn === "mutex" ? "Эгзэгтэй хэсэг цуваа болсон тул урсгал нэмэхэд хурдсахгүй; түгжээний хугацааг богиносгох эсвэл reduction ашиглана." : X.p.syn === "atomic" ? "Нэг салшгүй заавар mutex-ээс хөнгөн, гэхдээ кэш мөрийн төлөөх өрсөлдөөн үлдэнэ." : X.p.syn === "red" ? "Локал нийлбэрийг эцэст нь л нэгтгэсэн тул хамгийн хурдан — энэ нь OpenMP reduction-ий санаа." : "Энэ удаа аз таарчээ: дахин ажиллуулбал алдагдаж болно."}` : `<b>Өрсөлдөөний алдаа:</b> ${Q.want} байх ёстой counter ${Q.mem} боллоо — ${Q.want - Q.mem} шинэчлэл алдагдсан. Хоёр урсгал ижил утга load хийгээд тус бүр +1 болгож буцаан бичсэн (lost update). mutex, atomic эсвэл reduction сонгоно.`);
    }
  }
  function curves() { const f = X.p.f / 100, A = [], U = []; for (let p = 1; p <= 16; p++) { A.push([p, amdahl(f, p)]); U.push([p, gustaf(f, p)]); } X.plotSet(0, st.pts); X.plotSet(1, A); X.plotSet(2, U); X.plotSet(3, [[1, 1], [16, 16]]); }
  let sig = "";
  function rebuild() {
    sc = X.p.t; gA.visible = sc === "amd"; gR.visible = sc === "race"; lT.show(sc === "amd"); memL.show(sc === "race"); G.clear(); const s2 = [X.p.f, X.p.N, X.p.imb, X.p.ov, X.p.sch, X.p.law, st.seed].join("|"); if (s2 !== sig) { if (sig) st.pts = []; sig = s2; }
    R = parSim(opts()); R.p = Math.round(X.p.p); R.scale = Math.max(100, Math.ceil(R.T / 50) * 50); R.dm = Math.max(...R.d, 1e-6); rul.forEach((t, i) => K.setText(t, `${R.scale * i / 2} мс`)); const p = clamp(R.p, 2, 8); Q = raceSim(p, KI, X.p.syn, st.seed); Q.p = p; lockM.g.visible = X.p.syn === "mutex";
    ths.forEach((t, i) => { const on = i < p; t.n.g.visible = t.l.g.visible = t.t.visible = on; if (!on) return; const x = (i - (p - 1) / 2) * Math.min(2.6, 11.4 / p), z = 2.1 - 0.06 * x * x * (p > 4 ? 0.5 : 0.6); t.n.move([x, 0.12, z], 0); t.t.position.set(x, 1.0, z); });
    st.logged = false; P.pause(); P.seek(0); X.result(null); curves();
  }
  function sweep() { st.pts = []; for (const p of [1, 2, 4, 6, 8, 10, 12, 14, 16]) st.pts.push([p, +parSim(opts(p)).S.toFixed(4)]); curves(); B1.dirty(); const a = parSim(opts(16)), b = parSim(opts(8)); X.step(1); X.result(`p = 8: S = <b>${nf(b.S, 2)}</b> (онол ${nf(b.bound, 2)}), p = 16: S = <b>${nf(a.S, 2)}</b> (онол ${nf(a.bound, 2)}). Цөмийг 2 дахин нэмэхэд хурдсалт ${nf(a.S / b.S, 2)} дахин өсөв${a.S / b.S < 1.4 ? " — нэмэлт цөмийн ашиг буурч байна." : "."}`); }
  return {
    title: "Зэрэгцээ тооцоолол: хурдсалт ба синхрончлол",
    goal: "Даалгаврыг p цөмд хуваарилж хурдсалтыг хэмжин <b>Амдал, Густафсоны хуультай</b> тулгах; тэнцвэр, даалгаврын хэмжээг тохируулж онолын ≥ 90 %-д хүргэх; өрсөлдөөний алдааг засах.",
    theory: "<p><b>Хурдсалт</b> S(p) = T₁ / T<sub>p</sub>, <b>үр ашиг</b> E = S / p.</p><p><b>Амдалын хууль</b> (ажлын хэмжээ тогтмол, strong scaling): S = 1 / (f + (1 − f)/p), f — цуваа хэсгийн хувь. p → ∞ үед S ≤ 1/f.</p><p><b>Густафсоны хууль</b> (ажил цөмтэй хамт өсөх, weak scaling): S = p − f·(p − 1).</p><p><b>Karp–Flatt хэмжүүр</b>: e = (1/S − 1/p) / (1 − 1/p) — хэмжилтээс гаргасан цуваа хувь. p өсөхөд e өсвөл синк, тэнцвэргүй байдлын алдагдал байна.</p><p><b>Даалгаврын хэмжээ</b> (granularity): том бол ачаалал тэнцвэргүй, жижиг бол дарааллын түгжээ өртөг нэмнэ.</p><p><b>Өрсөлдөөний нөхцөл</b> (race condition): counter++ нь load, add, store гэсэн 3 үйлдэл. Хоёр урсгал зэрэг load хийвэл нэг шинэчлэл алдагдана. Шийдэл: mutex, atomic, reduction.</p>",
    steps: ["p = 1 ба 4 цөмөөр ажиллуулж T₁, Tₚ, S-ийг бүртгэнэ.", "«p = 1…16 хэмжих» товчоор муруй байгуулж Амдалын хуультай тулгана.", "Weak scaling болгож Густафсоны шулуунтай жишнэ.", "p = 8, тэнцвэргүй байдал 40 %, синк 0.1 мс болгож, N ба хуваарилалтыг тааруулан шалгуурыг хангана.", "Өрсөлдөөний хэсэгт хамгаалалтгүй counter++ ажиллуулж алдагдсан шинэчлэлийг тоолно.", "mutex, atomic, reduction-ийг хугацаагаар нь жишнэ."],
    kit: ["16 хүртэл цөмтэй процессорын загвар", "Даалгаврын овоолго, хугацааны шугам", "8 хүртэл урсгал, дундын санах ой, түгжээ", "Хурдсалтын график, хэмжүүрийн самбар"],
    params: [
      { k: "t", n: "Судлах хэсэг", opts: [["amd", "Хурдсалт (Амдал, Густафсон)"], ["race", "Өрсөлдөөний нөхцөл, түгжээ"]], v: "amd" }, { k: "p", n: "Цөм / урсгалын тоо p", min: 1, max: 16, step: 1, v: 4 }, { k: "f", n: "Цуваа хэсэг f", u: "%", min: 0, max: 50, step: 1, v: 10 },
      { k: "law", n: "Ажлын хэмжээ", opts: [["strong", "Тогтмол — strong scaling"], ["weak", "p-тэй хамт өснө — weak scaling"]], v: "strong" }, { k: "N", n: "Даалгаврын тоо N", min: 16, max: 64, step: 16, v: 32 }, { k: "imb", n: "Даалгаврын тэнцвэргүй байдал", u: "%", min: 0, max: 80, step: 5, v: 0 },
      { k: "ov", n: "Синкийн зардал", u: "мс", min: 0, max: 2, step: 0.1, v: 0 }, { k: "sch", n: "Хуваарилалт", opts: [["stat", "Статик (урьдчилан хуваасан)"], ["dyn", "Динамик (дундын дараалал)"]], v: "stat" }, { k: "syn", n: "counter++-ийн хамгаалалт", opts: [["none", "Хамгаалалтгүй"], ["mutex", "mutex түгжээ"], ["atomic", "atomic заавар"], ["red", "reduction (локал нийлбэр)"]], v: "none" }, { k: "rate", n: "Хурд", u: "×", min: 1, max: 20, step: 1, v: 5 }],
    actions: [{ k: "run", n: "Ажиллуулах", icon: "play", pri: true }, { k: "step", n: "Нэг алхам", icon: "plus" }, { k: "end", n: "Төгсгөл рүү", icon: "check" }, { k: "sweep", n: "p = 1…16 хэмжих", icon: "rec" }, { k: "mix", n: "Шинэ өгөгдөл", icon: "shuffle" }],
    chart: { x: "Цөмийн тоо p", y: "Хурдсалт S", type: "both", series: [{ n: "хэмжсэн", c: "#2563eb" }, { n: "Амдал", c: "#e11d48" }, { n: "Густафсон", c: "#16a34a" }, { n: "идеал", c: "#a3a3a3" }], xr: [0, 16], yr: [0, 16] },
    cols: ["p", "f / хамгаалалт", "Горим", "Tₚ, мс (slot)", "S / counter", "E", "e"],
    view: wideView(K), reset: rebuild, onParam(k) { if (k !== "rate") rebuild(); },
    onAction(k) { if (k === "run") P.toggle(); else if (k === "step") { P.pause(); P.next(); } else if (k === "end") { P.pause(); if (!P.done) { P.seek(P.n); finish(); } } else if (k === "sweep") { if (sc !== "amd") X.note("Хэмжилтийг «Хурдсалт» хэсгийн тохиргоогоор хийлээ"); sweep(); } else { st.seed = seed0(); rebuild(); } },
    read() { if (sc === "race") { const q = P.i ? Q.F[P.i - 1] : null, d = q ? q.n.reduce((a, b) => a + b, 0) : 0; return [["counter", nfi(q ? q.mem : 0)], ["Зөв хариу", nfi(Q.want)], ["Хийсэн нэмэлт", nfi(d)], ["Хугацаа", `${P.i} / ${P.n}`, "slot"]]; } const d = P.done; return [["Хугацаа", nf(Math.min(P.i, R.T), 0), "мс"], ["Tₚ", d ? nf(R.T, 1) : "…", d ? "мс" : ""], ["Хурдсалт S", d ? nf(R.S, 2) : "…"], ["Онол", nf(R.bound, 2)], ["Үр ашиг E", d ? nf(R.E * 100, 0) : "…", d ? "%" : ""], ["Karp–Flatt e", d ? nf(R.e, 3) : "…"]]; },
    snap: () => pack({ ...st, run: P.snap() }), load(s) { keep(st, s); const lg = st.logged, pts = st.pts; sig = ""; rebuild(); st.pts = pts; curves(); P.load(s?.run); st.logged = lg; },
  };
};

/* ======================= cloud — виртуал машин, автомат өргөтгөл (autoscaling), SLO ба зардал ======================= */
// Шалгалт (M/M/c): тогтмол ачаалал λ = 80 хүс/с, бодлого «тогтмол», 2 ширхэг S төрлийн VM → c = 4 ажилчин, μ = 25 хүс/с тус бүр:
//   a = λ/μ = 3.2, ρ = 0.80, Erlang C(4; 3.2) = 0.596, дундаж хүлээлт Wq = C/(cμ − λ) = 29.8 мс, дундаж хариу 40 + 29.8 = 69.8 мс → лаб 70 мс үзүүлнэ.
//   Kubernetes HPA-ийн дүрэм: N' = ⌈N · U/U*⌉ — N = 4, U = 90 %, U* = 60 % → 6 VM.
const erlC = (c, a) => { let b = 1; for (let k = 1; k <= c; k++) b = a * b / (k + a * b); const r = a / c; return r >= 1 ? 1 : b / (1 - r * (1 - b)); };
// M/M/c хариу өгөх хугацааны p квантиль (секунд): P(T > t) = e^(−μt)·[1 + C·(1 − e^(−μt(c−1−a)))/(c−1−a)]
function mmcQ(c, lam, mu, q) {
  const a = lam / mu, C2 = erlC(c, a), d = c - 1 - a, tail = (t) => Math.exp(-mu * t) * (1 + C2 * (Math.abs(d) < 1e-6 ? mu * t : (1 - Math.exp(-mu * t * d)) / d)); let lo = 0, hi = 1 / mu;
  for (let i = 0; i < 40 && tail(hi) > 1 - q; i++) hi *= 2; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (tail(m) > 1 - q) lo = m; else hi = m; } return (lo + hi) / 2;
}
const VMT = { s: { n: "S — 2 vCPU", c: 2, p: 0.1 }, m: { n: "M — 4 vCPU", c: 4, p: 0.2 }, l: { n: "L — 8 vCPU", c: 8, p: 0.4 } }, CMU = 25, CDT = 10, CNS = 720; // μ = 25 хүс/с (40 мс), алхам 10 с, нийт 2 цаг
const LOADS = { const: "Тогтмол", day: "Өдрийн хэлбэлзэл", step: "Шаталсан өсөлт", flash: "Огцом үер (flash crowd)" };
const loadAt = (pat, pk, i) => { const x = i / CNS; return pk * (pat === "const" ? 1 : pat === "day" ? 0.25 + 0.75 * Math.sin(Math.PI * x) ** 2 : pat === "step" ? (x < 0.2 ? 0.25 : x < 0.45 ? 0.5 : x < 0.8 ? 1 : 0.4) : x < 0.35 || x > 0.75 ? 0.2 : 0.2 + 0.8 * Math.min(1, (x - 0.35) / 0.02)); };
// cloudSim → алхам бүрийн {lam, run, boot, cap, u, q, p95, avg, err}; kills — VM унасан алхмууд
// Урьдчилсан бодлого зөвхөн өчигдрийн хэв маягийг мэднэ: огцом үер өчигдөр болоогүй тул таамагт ороогүй
const fcAt = (pat, pk, i) => pat === "flash" ? 0.2 * pk : loadAt(pat, pk, i);
function cloudSim(o) {
  const { pat, pk, pol, tgt, min, boot, cool, typ, kills, seed } = o, r = rng(seed), V = VMT[typ], S = []; let run = min, q = 0, last = -1e9, cost = 0, bad = 0, errN = 0, totN = 0, sumV = 0; const bq = []; // bq — асаж буй VM-үүдийн бэлэн болох алхам
  for (let i = 0; i < CNS; i++) {
    const lam = loadAt(pat, pk, i) * (pat === "const" ? 1 : 1 + 0.05 * r.g()); let ev = "";
    for (let k = bq.length - 1; k >= 0; k--) if (bq[k] <= i) { bq.splice(k, 1); run++; ev = "VM бэлэн болов"; }
    for (const k of kills) if (k === i && run > 0) { run--; ev = "VM унав"; }
    const c = run * V.c, cap = c * CMU, u = cap > 0 ? Math.min(1, (lam + q / CDT) / cap) : 1; let p95, avg, err = 0;
    if (q < 1 && lam < cap * 0.995) { q = 0; avg = 1 / CMU + erlC(c, lam / CMU) / (cap - lam); p95 = mmcQ(c, lam, CMU, 0.95); }
    else { q = Math.max(0, q + (lam - cap) * CDT); const mx = Math.max(cap, 25) * 2; if (q > mx) { err = q - mx; q = mx; } const w = cap > 0 ? q / cap : 5; avg = Math.min(5, 1 / CMU + w); p95 = Math.min(5, 3 / CMU + w); } // хэт ачаалал: дараалал 2 с-ээс урт бол HTTP 503
    if (pol !== "fixed") {
      const N = run + bq.length, raw = cap > 0 ? (lam + q / CDT) / cap : 2; let want = N;
      if (pol === "react") { const m = Math.min(2, raw); want = Math.abs(m / tgt - 1) > 0.1 ? Math.ceil(run * m / tgt - 1e-9) : run; }
      else { const h = Math.ceil(boot / CDT) + 2; let f = lam; for (let j = 1; j <= h; j += 2) f = Math.max(f, fcAt(pat, pk, Math.min(CNS - 1, i + j))); want = Math.ceil(f / (V.c * CMU * tgt) - 1e-9); } // урьдчилсан: өмнөх өдрийн хэв маягаар
      want = clamp(want, min, 20);
      if (want > N && run + bq.length < 20) { for (let k = N; k < want; k++) bq.push(i + Math.ceil(boot / CDT)); last = i; ev = `+${want - N} VM захиалав`; }
      else if (want < N && !bq.length && (i - last) * CDT >= cool) { const dn = Math.max(1, Math.floor((N - want) / 2)); run = Math.max(min, run - dn); last = i; ev = `−${dn} VM унтраав`; }
    } else if (run + bq.length < min) bq.push(i + Math.ceil(boot / CDT)); // эрүүл мэндийн шалгалт унасан VM-ийг солино
    cost += (run + bq.length) * V.p * CDT / 3600; sumV += run + bq.length; totN += lam * CDT; errN += err; if (p95 > 0.2 || err > 0) bad++;
    S.push({ lam, run, boot: bq.length, cap, u, q, p95, avg, err, ev, cost, slo: 1 - bad / (i + 1), er: errN / totN, av: sumV / (i + 1) });
  }
  return S;
}
M.cloud = (X, K) => {
  const SM = K.small, st = { seed: 4711, kills: [], logged: false }; let S = [];
  /* ---- хэрэглэгчид (үүл) → ачаалал хуваарилагч → VM тавиурууд ---- */
  K.put(K.plate(13.6, 5.2, "#64748b", { grid: 16, line: "#8494ab" }), 0, 0, 0.35);
  const G = K.graph({ v: 7 }), RX = [0.4, 2.35, 4.3, 6.25 - 0.1], net = G.node("net", { at: [-5.6, 0.5, -0.1], model: K.cloud({ c: "#60a5fa" }), label: "Хэрэглэгчид", ay: 0.6 }), lb = G.node("lb", { at: [-2.5, 0.12, -0.1], model: K.switch({ w: 1.7, ports: 4, c: "#7c3aed" }), label: SM ? undefined : "Ачаалал хуваарилагч", ly: 1.25, ay: 0.3 }); void net;
  G.link("net", "lb", { c: "#cbd5e1", r: 0.05 }); const racks = RX.map((x, i) => { const g = K.sculpt("vmrack", (s) => { s.box(1.72, 0.12, 1.3, 0, 0, 0, "#1e293b").box(1.72, 0.1, 1.3, 0, 2.75, 0, "#475569"); [-1, 1].forEach((k) => [-1, 1].forEach((m) => s.box(0.08, 2.75, 0.08, k * 0.82, 0, m * 0.6, "#475569"))); for (let j = 0; j < 5; j++) s.box(1.6, 0.03, 1.2, 0, 0.16 + j * 0.52, 0, "#334155"); }); const n = G.node("r" + i, { at: [x, 0.12, -0.35], model: { g, w: 1.7, h: 2.8 }, ay: 1.35 }); G.link("lb", "r" + i, { c: "#cbd5e1", r: 0.035, via: [[-1.0, 0.5, 1.1], [x, 0.5, 1.1]] }); return n; });
  const vm = K.inst(K.boxGeo(), 20, { r: 0.4 }), mt = K.inst(K.boxGeo(), 20, { glow: true }), bg = K.inst(K.boxGeo(), 20, { r: 0.6 }), leds = K.inst(K.ballGeo(), 20, { glow: true }), qb = K.inst(K.boxGeo(), 60, { r: 0.5 }), wall = X.tag(K.put(K.mesh(K.boxGeo(), K.own("#ef4444", { op: 0.25 })), -2.5, 0.12, 1.55), "Хүлээлтийн дараалал: дүүрвэл 503 алдаа"); wall.scale.set(2.5, 0.03, 1.0);
  racks.forEach((r, i) => X.tag(r.g, `VM тавиур ${i + 1}`)); X.tag(lb.g, "Ачаалал хуваарилагч (load balancer)"); const pos = Array.from({ length: 20 }, () => ({ x: 0, s: 0 })), lN = K.label("", SM ? [2.9, 2.95, 1.2] : [2.9, 3.45, -0.3]), lQ = K.label("", [-2.5, 0.95, 1.6], { wide: true });
  const fl = racks.map((_, i) => G.flow(["net", "lb", "r" + i], 0, { c: "#2563eb", size: 0.2, shape: "ball" })), [B1, B2] = duo(K, { lt: "Ачаалал ба багтаамж", rt: "SLO, зардал", left: (c, W, H) => drawL(c, W, H, B1.fs), right: (c, W, H) => drawR(c, W, H, B2.fs), y: 3.35, ys: 3.45 });
  const cur = () => S[clamp(P.i - 1, 0, CNS - 1)] || S[0], mm = (i) => i * CDT / 60;
  function drawL(c, W, H, fs) {
    const n = P.i, st2 = SM ? 6 : 4, A = [], B = [], U = []; for (let i = 0; i < CNS; i += st2) { U.push([mm(i), loadAt(X.p.pat, X.p.pk, i)]); if (i < n) { A.push([mm(i), S[i].lam]); B.push([mm(i), S[i].cap]); } }
    const y = panel(c, 8, 8, W - 16, H - 16, { t: "Хүсэлт / секунд", sub: `t = ${nf(mm(n), 0)} мин`, s: fs + 2 }), mx = Math.max(X.p.pk * 1.25, ...S.map((q) => q.cap)) * 1.02; plot(c, 14, y, W - 34, H - y - 14, [{ pts: U, c: "#cbd5e1", w: 3, dash: [6, 6] }, { pts: B, c: "#16a34a", n: "багтаамж" }, { pts: A, c: "#2563eb", fill: true, n: "ачаалал λ" }], { xr: [0, 120], yr: [0, mx], xl: "минут", s: fs * 0.82 });
  }
  function drawR(c, W, H, fs) {
    const q = cur(), y = panel(c, 8, 8, W - 16, H - 16, { t: "Үйлчилгээний түвшин", sub: "SLO: p95 ≤ 200 мс", s: fs + 2 }), g = "#15803d", b = "#b91c1c", on = P.i > 0;
    kv(c, 28, y, W - 56, Math.min(fs * 1.55, (H - y - 18) / 7), [["VM: ажиллаж / асаж буй", `${q.run} / ${q.boot}`], ["CPU ачаалал ρ", nf(q.u * 100, 0) + " %"], ["Хариу: дундаж", KIT.dur(q.avg)], ["Хариу: p95", [KIT.dur(q.p95), q.p95 <= 0.2 ? g : b]], ["SLO биелэлт", [on ? nf(q.slo * 100, 2) + " %" : "—", q.slo >= 0.99 ? g : b]], ["Алдаа 503", [on ? nf(q.er * 100, 2) + " %" : "—", q.er > 0 ? b : g]], ["Зардал", `$${nf(q.cost, 2)}`]], fs, 0.58);
  }
  const P = K.player({ n: () => S.length, rate: () => X.p.rate * 6, step() { paint(); }, seek() { paint(); }, end: finish, state(p) { X.act("run", { n: p.on ? "Түр зогсоох" : p.i && !p.done ? "Үргэлжлүүлэх" : "Ажиллуулах", icon: p.on ? "pause" : "play" }); fl.forEach((f) => { if (!p.on) f.rate = 0; }); } });
  function paint() {
    const q = cur(); B1.dirty(); B2.dirty(); const n = q.run, act = racks.map((_, i) => Math.min(5, Math.max(0, n - i * 5))); fl.forEach((f, i) => { f.rate = P.on ? Math.min(7, 1 + q.lam / 260) * act[i] / Math.max(1, n) : 0; });
    lN.set(`${n} VM${q.boot ? ` + ${q.boot} асаж байна` : ""} · ρ = ${nf(q.u * 100, 0)} %`).hot(q.u > 0.9); const full = q.cap ? q.q / (Math.max(q.cap, 25) * 2) : 1, m = Math.round(60 * clamp(full, 0, 1)); for (let i = 0; i < 60; i++) { if (i >= m) { qb.hide(i); continue; } qb.set(i, -3.55 + (i % 10) * 0.235, 0.16 + Math.floor(i / 20) * 0.2, 1.4 + (Math.floor(i / 10) % 2) * 0.3, 0.19, 0.17, 0.24); qb.color(i, q.err > 0 ? "#dc2626" : "#f59e0b"); } lQ.set(q.err > 0 ? "503 — дараалал дүүрсэн" : `Дараалалд ${nfi(q.q)}`).show(q.q >= 1);
    if (P.i % 5 === 0 || P.i === S.length) plotTo(P.i);
  }
  let plotted = -1; function plotTo(n) { if (n === plotted) return; plotted = n; const A = [], B = [], C2 = []; for (let i = 0; i < n; i += 5) { A.push([mm(i), S[i].lam]); B.push([mm(i), S[i].cap]); } X.plotSet(0, A); X.plotSet(1, B); void C2; }
  const PN2 = { fixed: "Тогтмол тоо", react: "Реактив (HPA)", pred: "Урьдчилсан" };
  function finish() {
    const q = S[S.length - 1], ok = q.slo >= 0.99 && q.er < 0.001, ref = Math.ceil(X.p.pk * 1.05 / (VMT[X.p.typ].c * CMU * 0.8)), fx = ref * VMT[X.p.typ].p * 2; const early = S.slice(0, Math.ceil(X.p.boot / CDT) + 1).some((a) => a.p95 > 0.2 || a.err > 0); if (X.p.pat === "flash") { if (ok) X.step(3); } else if (X.p.pol !== "fixed") X.step(2); else if (X.p.pat === "const") X.step(0); else if (ok) X.step(1); if (st.kills.length) X.step(4);
    if (!st.logged) { st.logged = true; X.row([PN2[X.p.pol], LOADS[X.p.pat], X.p.pol === "fixed" ? "—" : `${X.p.tgt} %`, +q.av.toFixed(2), +(q.slo * 100).toFixed(2), +(q.er * 100).toFixed(2), +q.cost.toFixed(2)]); }
    const why = ok ? (q.cost <= fx * 0.8 ? `Оргил ачаалалд 80 % ачаалагдахаар тооцсон тогтмол ${ref} VM ($${nf(fx, 2)})-тэй харьцуулахад ${nf((1 - q.cost / fx) * 100, 0)} % хэмнэв.` : X.p.pol === "fixed" ? "SLO хангасан ч ачаалал буурах үед VM сул зогсоно: автомат өргөтгөл асааж зардлыг жишнэ." : "SLO хангасан ч зардлыг бууруулах боломжтой: зорилтот CPU-г өсгөж, доод тоог багасгана.") : X.p.pol === "fixed" ? "Тогтмол багтаамж оргил ачааллыг даахгүй байна: VM нэмэх эсвэл автомат өргөтгөл асаана." : early ? `Эхний ${nfi(X.p.boot)} с-д доод ${Math.round(X.p.min)} VM (${nfi(Math.round(X.p.min) * VMT[X.p.typ].c * CMU)} хүс/с) ачааллыг даагаагүй, шинэ VM асаж амжаагүй: эхлээд VM-ийн доод тоог нэм.` : X.p.pat === "flash" ? `Ачаалал VM асах хугацаанаас хурдан өссөн тул өргөтгөл хоцорчээ${X.p.pol === "pred" ? " (үер өчигдрийн хэв маягт байгаагүй тул таамаг тус болсонгүй)" : ""}: доод тоог нэмж, зорилтот CPU-г бууруулж эсвэл асах хугацааг богиносгоно.` : "Нөөц багтаамж бага байна: зорилтот CPU-г бууруулж эсвэл VM асах хугацааг богиносгоно.";
    X.result(`<b>${PN2[X.p.pol]}</b>: SLO ${nf(q.slo * 100, 2)} %, алдаа ${nf(q.er * 100, 2)} %, дундаж ${nf(q.av, 1)} VM, зардал <b>$${nf(q.cost, 2)}</b> / 2 цаг.<br>Шалгуур «SLO ≥ 99 %, алдаа &lt; 0.1 %»: <b>${ok ? "хангав" : "хангасангүй"}</b>. ${why}`);
  }
  const sim = () => { S = cloudSim({ pat: X.p.pat, pk: X.p.pk, pol: X.p.pol, tgt: X.p.tgt / 100, min: Math.round(X.p.min), boot: X.p.boot, cool: X.p.cool, typ: X.p.typ, kills: st.kills, seed: st.seed }); plotted = -1; };
  function rebuild() { sim(); st.logged = false; G.clear(); P.pause(); P.seek(0); X.result(null); X.plotSet(0, []); X.plotSet(1, []); }
  return {
    title: "Үүлэн үйлчилгээ: автомат өргөтгөл, SLO, зардал",
    goal: "Хувьсах ачаалалд VM-ийн тоог автоматаар тохируулж, <b>p95 ≤ 200 мс SLO-г ≥ 99 %</b> биелүүлэх хамгийн бага зардлыг олох.",
    theory: "<p>VM бүр vCPU тус бүрд 1 ажилчинтай, нэг хүсэлт дунджаар 40 мс (μ = 25 хүс/с). Багтаамж = c·μ, ачаалал ρ = λ / (c·μ).</p><p><b>M/M/c дараалал</b>: дундаж хариу R = 1/μ + C(c, a)/(c·μ − λ), a = λ/μ, C — Эрланг C (хүсэлт хүлээх магадлал). ρ → 1 үед хүлээлт огцом өснө, ρ ≥ 1 үед дараалал хязгааргүй уртасна.</p><p><b>Реактив өргөтгөл</b> (Kubernetes HPA-ийн дүрэм): N′ = ⌈N · U / U*⌉, U — хэмжсэн (дараалалд хуримтлагдсан ажлыг оруулаад), U* — зорилтот CPU; |U/U* − 1| ≤ 0.1 бол өөрчлөхгүй. Багасгахын өмнө тайвшрах хугацаа (cooldown) хүлээнэ.</p><p>Шинэ VM асах хугацаанд ачаалал өссөөр байдаг тул нөөц (U* бага) эсвэл <b>урьдчилсан</b> төлөвлөлт хэрэгтэй. Урьдчилсан бодлого зөвхөн давтагддаг хэв маягт тусална, гэнэтийн үерийг мэдэхгүй.</p><p><b>SLO</b> — үйлчилгээний зорилтот түвшин, <b>SLA</b> — торгуультай гэрээ. Зардал = Σ VM · үнэ · цаг (үнэ нь жишиг).</p>",
    steps: ["«Тогтмол» ачаалал λ = 80 хүс/с, 2 ширхэг S VM-ээр ажиллуулж хариуг M/M/c томьёотой тулгана.", "Өдрийн хэлбэлзэлд тогтмол тооны VM-ээр SLO хангах хамгийн бага зардлыг олно.", "Реактив бодлого сонгож зорилтот CPU-г 50–80 %-д өөрчлөн SLO, зардлыг жишнэ.", "«Огцом үер»-т реактив дүрэм яагаад хоцордгийг оношилж засна.", "Ажиллаж байх үед «VM унагаах» дарж сэргээлтийг шалгана."],
    kit: ["4 тавиур, 20 хүртэл виртуал машин", "Ачаалал хуваарилагч, хүлээлтийн дараалал", "Автомат өргөтгөгч (HPA)", "SLO, зардлын хяналтын самбар"],
    params: [
      { k: "pat", n: "Ачааллын хэлбэр", opts: Object.entries(LOADS), v: "day" }, { k: "pk", n: "Оргил ачаалал λ", u: "хүс/с", min: 40, max: 2400, step: 40, v: 1200 }, { k: "pol", n: "Өргөтгөх бодлого", opts: [["fixed", "Тогтмол тооны VM"], ["react", "Реактив — CPU зорилтот түвшин"], ["pred", "Урьдчилсан (өчигдрийн хэв маягаар)"]], v: "react" },
      { k: "tgt", n: "Зорилтот CPU U*", u: "%", min: 30, max: 95, step: 5, v: 70 }, { k: "min", n: "VM-ийн доод (тогтмол) тоо", min: 1, max: 20, step: 1, v: 2 }, { k: "typ", n: "VM төрөл", opts: Object.entries(VMT).map(([k, v]) => [k, `${v.n}, $${v.p.toFixed(2)}/цаг`]), v: "m" },
      { k: "boot", n: "VM асах хугацаа", u: "с", min: 10, max: 300, step: 10, v: 120 }, { k: "cool", n: "Тайвшрах хугацаа", u: "с", min: 0, max: 900, step: 60, v: 300 }, { k: "rate", n: "Хурд", u: "мин/с", min: 1, max: 20, step: 1, v: 4 }],
    actions: [{ k: "run", n: "Ажиллуулах", icon: "play", pri: true }, { k: "kill", n: "VM унагаах", icon: "bolt" }, { k: "end", n: "Төгсгөл рүү", icon: "check" }, { k: "cmp", n: "Бодлогуудыг жиших", icon: "rec" }, { k: "clr", n: "Дахин эхлэх", icon: "reset" }],
    chart: { x: "Хугацаа, мин", y: "Хүсэлт / с", type: "line", series: [{ n: "ачаалал λ", c: "#2563eb" }, { n: "багтаамж c·μ", c: "#16a34a" }], xr: [0, 120] }, cols: ["Бодлого", "Ачаалал", "U*", "Дундаж VM", "SLO, %", "Алдаа, %", "Зардал, $"],
    view: wideView(K, { t: 2.65, h: 7.7 }), reset() { st.kills = []; rebuild(); }, onParam(k) { if (k !== "rate") { st.kills = []; rebuild(); } },
    onAction(k) {
      if (k === "run") P.toggle(); else if (k === "end") { P.pause(); if (!P.done) { P.seek(P.n); finish(); } } else if (k === "clr") { st.kills = []; rebuild(); }
      else if (k === "kill") { if (P.done) { X.note("Туршилт дууссан — дахин эхлүүлээд VM унагаана", true); return; } if (st.kills.length < 30) { st.kills.push(P.i); sim(); paint(); X.note("Нэг VM уналаа — хяналт шинийг асаана"); } }
      else { const o = { pat: X.p.pat, pk: X.p.pk, min: Math.round(X.p.min), boot: X.p.boot, cool: X.p.cool, typ: X.p.typ, kills: [], seed: st.seed, tgt: X.p.tgt / 100 }, nP = clamp(Math.ceil(X.p.pk * 1.05 / (VMT[X.p.typ].c * CMU * 0.8)), 1, 20), L = [["fixed", nP, `Тогтмол ${nP} VM`], ["react", o.min, "Реактив"], ["pred", o.min, "Урьдчилсан"]].map(([pol, min, n]) => { const q = cloudSim({ ...o, pol, min }).pop(); X.row([n, LOADS[o.pat], pol === "fixed" ? "—" : `${X.p.tgt} %`, +q.av.toFixed(2), +(q.slo * 100).toFixed(2), +(q.er * 100).toFixed(2), +q.cost.toFixed(2)]); return [n, q]; }), good = L.filter((a) => a[1].slo >= 0.99 && a[1].er < 0.001).sort((a, b) => a[1].cost - b[1].cost)[0]; X.step(2);
        X.result(L.map(([n, q]) => `${n}: SLO ${nf(q.slo * 100, 1)} %, $${nf(q.cost, 2)}`).join("<br>") + `<br>${good ? `SLO ≥ 99 % хангасан хамгийн хямд нь <b>${good[0]}</b>.` : "Аль нь ч SLO хангасангүй — VM-ийн доод тоог нэмж, зорилтот CPU-г бууруулна."}`); }
    },
    tick(dt) {
      const q = cur(), a = 1 - Math.exp(-dt * 6); for (let i = 0; i < 20; i++) { const on = i < q.run ? 1 : i < q.run + q.boot ? 2 : 0, o = pos[i]; o.s += ((on ? 1 : 0) - o.s) * a; o.k = on || o.k; if (o.s < 0.02) { vm.hide(i); mt.hide(i); bg.hide(i); leds.hide(i); continue; }
        const x = RX[Math.floor(i / 5)], y = 0.31 + (i % 5) * 0.52, z = -0.35 + (1 - o.s) * 1.6, u = o.k === 1 ? q.u : 0; vm.set(i, x, y, z, 1.46, 0.4 * o.s, 1.08); vm.color(i, o.k === 2 ? "#b45309" : "#1e3a8a"); bg.set(i, x + 0.12, y + 0.13, z + 0.55, 0.96, 0.14 * o.s, 0.02); bg.color(i, "#0f172a"); if (u > 0.01) { mt.set(i, x + 0.12 - 0.48 + 0.48 * u, y + 0.13, z + 0.565, 0.96 * u, 0.14 * o.s, 0.02); mt.color(i, u > 0.9 ? "#ef4444" : u > 0.75 ? "#f59e0b" : "#22c55e"); } else mt.hide(i); leds.set(i, x - 0.56, y + 0.2, z + 0.56, 0.05); leds.color(i, o.k === 2 ? "#f59e0b" : "#22c55e"); }
    },
    read() { const q = cur(); return [["Хугацаа", nf(mm(P.i), 0), "мин"], ["Ачаалал λ", nfi(q.lam), "хүс/с"], ["VM", `${q.run}${q.boot ? " + " + q.boot : ""}`], ["Дундаж хариу", nf(q.avg * 1e3, 0), "мс"], ["p95", nf(q.p95 * 1e3, 0), "мс"], ["SLO", P.i ? nf(q.slo * 100, 1) : "—", P.i ? "%" : ""], ["Зардал", "$" + nf(q.cost, 2)]]; },
    snap: () => pack({ ...st, run: P.snap() }), load(s) { keep(st, s); sim(); const lg = st.logged; P.load(s?.run); st.logged = lg; },
  };
};

/* ======================= comp — компилятор: лексер → парсер (AST) → семантик → оновчлол → код → гүйцэтгэл ======================= */
// Шалгалт: a = 5, b = 8: int x = (a + 3) * 2 - b / 4; → 15 токен (int x = ( a + 3 ) * 2 - b / 4 ;), x = 16 − 2 = 14.
//   int y = 2 * 3 + a * 1 + 0; → стекийн код 10 заавар, тогтмол нугалалт ба алгебрын хялбарчлалын дараа 6 + a → 4 заавар, y = 11.
//   float z = a / 2 + 1.5; → бүхэл хуваалт 5/2 = 2, z = 3.5.
const SRCS = {
  p1: { n: "int x = (a + 3) * 2 - b / 4;", s: "int x = (a + 3) * 2 - b / 4;" }, p2: { n: "Оновчлох боломжтой: 2 * 3 + a * 1 + 0", s: "int y = 2 * 3 + a * 1 + 0;" }, p3: { n: "Төрөл хөрвүүлэлт: a / 2 + 1.5", s: "float z = a / 2 + 1.5; print z;" },
  p4: { n: "Алдаа 1: int x = a $ 3;", s: "int x = a $ 3;" }, p5: { n: "Алдаа 2: int x = (a + 3 * 2;", s: "int x = (a + 3 * 2;" }, p6: { n: "Алдаа 3: x = a + c;", s: "x = a + c;" }, p7: { n: "Алдаа 4: int n = a * 0.5;", s: "int n = a * 0.5;" }, own: { n: "Өөрийн код (доорх талбараас)", s: "" },
};
const TKN = { kw: ["түлхүүр үг", "#7c3aed"], id: ["нэр", "#2563eb"], num: ["тоо", "#16a34a"], op: ["оператор", "#ea580c"], pn: ["хаалт", "#475569"], end: ["төгсгөл ;", "#64748b"], bad: ["танигдаагүй", "#dc2626"] };
// compile(эх, утгууд, оновчлох, бай) → бүх үе шатны үр дүн; алдаа гарвал err = {ph, msg, p: эх дэх байр}
function compile(src, env, opt, tgt) {
  const R = { src, tok: [], nodes: [], err: null, types: [], folds: [], code: [], run: [], out: [], sym: Object.assign(Object.create(null), { a: "int", b: "int" }) }; let m; const re = /\s+|([A-Za-z_]\w*)|(\d+\.\d+|\d+)|([-+*/=])|([()])|(;)|(.)/gu;
  const fail = (ph, msg, p, n) => { if (!R.err) R.err = { ph, msg, p: p ?? src.length, n: n || 1 }; throw R; };
  try {
    while ((m = re.exec(src))) { if (/^\s/.test(m[0])) continue; const k = m[1] ? (/^(int|float|print)$/.test(m[1]) ? "kw" : "id") : m[2] ? "num" : m[3] ? "op" : m[4] ? "pn" : m[5] ? "end" : "bad"; R.tok.push({ k, s: m[0], p: m.index }); if (k === "bad") fail(0, `Лексик алдаа: «${m[0]}» тэмдэгт хэлний цагаан толгойд алга`, m.index); if (R.tok.length > 34) fail(0, "Код хэт урт: 34 токеноос хэтэрлээ", m.index); }
    if (!R.tok.length) fail(1, "Синтакс алдаа: код хоосон байна", 0);
    // рекурсив буух (recursive descent) парсер; зангилааг үүссэн дарааллаар нь бүртгэнэ
    let i = 0; const pk = () => R.tok[i] || { k: "eof", s: "файлын төгсгөл", p: src.length }, want = (s) => { const t = pk(); if (t.s !== s) fail(1, `Синтакс алдаа: «${s}» хүлээж байсан ч «${t.s}» ирлээ`, t.p, t.s.length); i++; return t; }, nd = (o, ...ch) => { const n = Object.assign({ id: R.nodes.length, ch, upto: i }, o); R.nodes.push(n); return n; };
    const prim = () => { const t = pk(); if (t.s === "(") { i++; const e = expr(); want(")"); return e; } if (t.k === "num") { i++; return nd({ t: "num", s: t.s, v: +t.s, p: t.p }); } if (t.k === "id") { i++; return nd({ t: "var", s: t.s, p: t.p }); } return fail(1, `Синтакс алдаа: илэрхийлэл хүлээж байсан ч «${t.s}» ирлээ`, t.p, t.s.length); };
    const un = () => { const t = pk(); if (t.s === "-") { i++; const e = un(); return nd({ t: "neg", s: "−", p: t.p }, e); } return prim(); };
    const bin = (sub, ops) => { let l = sub(); while (ops.includes(pk().s)) { const t = pk(); i++; const r = sub(); l = nd({ t: "bin", s: t.s, p: t.p }, l, r); } return l; }, term = () => bin(un, ["*", "/"]), expr = () => bin(term, ["+", "-"]);
    const sts = []; while (i < R.tok.length) {
      const t = pk(); if (t.s === "print") { i++; const e = expr(); want(";"); sts.push(nd({ t: "print", s: "print", p: t.p }, e)); continue; }
      let ty = null; if (t.k === "kw") { ty = t.s; i++; } const v = pk(); if (v.k !== "id") fail(1, `Синтакс алдаа: хувьсагчийн нэр хүлээж байсан ч «${v.s}» ирлээ`, v.p, v.s.length); i++; want("="); const e = expr(); want(";"); sts.push(nd({ t: "asg", s: "=", name: v.s, dt: ty, p: v.p }, e));
    }
    R.root = sts.length === 1 ? sts[0] : nd({ t: "prog", s: "{ }", p: 0 }, ...sts);
    // семантик: тэмдэгтийн хүснэгт, төрөл; int → float далд хөрвүүлнэ, эсрэгээр нь алдаа
    const ty = (n) => {
      n.ch.forEach(ty); let t = "";
      if (n.t === "num") { t = /\./.test(n.s) ? "float" : "int"; if (t === "int" && n.v > 2147483647) fail(2, `Семантик алдаа: ${n.s} нь 32 битийн int-д багтахгүй`, n.p, n.s.length); } else if (n.t === "var") { if (!R.sym[n.s]) fail(2, `Семантик алдаа: «${n.s}» хувьсагч зарлагдаагүй`, n.p, n.s.length); t = R.sym[n.s]; } else if (n.t === "neg" || n.t === "print") t = n.ch[0].ty; else if (n.t === "bin") t = n.ch.some((c) => c.ty === "float") ? "float" : "int";
      else if (n.t === "asg") { if (n.dt) { if (R.sym[n.name]) fail(2, `Семантик алдаа: «${n.name}» давхар зарлагдсан`, n.p, n.name.length); R.sym[n.name] = n.dt; } else if (!R.sym[n.name]) fail(2, `Семантик алдаа: «${n.name}» хувьсагч зарлагдаагүй`, n.p, n.name.length); t = R.sym[n.name]; if (t === "int" && n.ch[0].ty === "float") fail(2, `Төрлийн алдаа: float утгыг int «${n.name}»-д олгож болохгүй`, n.p, n.name.length); } else t = "—";
      n.ty = t; R.types.push(n.id); return t;
    }; ty(R.root);
    // оновчлол: тогтмол нугалалт + x·1, x+0, x·0 (int) хялбарчлал. mk — AST-ийн шинэ хуулбар
    const isN = (n, v) => n.t === "num" && (v == null || n.v === v), clone = (n) => Object.assign({}, n, { ch: n.ch.map(clone) });
    const fold = (n) => {
      n.ch = n.ch.map(fold); const [l, r] = n.ch, hit = (q, msg) => { R.folds.push({ id: n.id, msg, to: q.id }); return q; };
      if (n.t === "neg" && isN(l)) return hit(Object.assign({}, l, { id: n.id, v: 0 - l.v, s: nsT(0 - l.v, l.ty) }), `−${l.s} → ${nsT(0 - l.v, l.ty)}`);
      if (n.t === "bin") {
        if (isN(l) && isN(r) && !(n.s === "/" && r.v === 0)) { let v = n.s === "+" ? l.v + r.v : n.s === "-" ? l.v - r.v : n.s === "*" ? l.v * r.v : l.v / r.v; if (n.ty === "int") v = i32(n.s === "*" ? Math.imul(l.v, r.v) : v); return hit({ t: "num", s: nsT(v, n.ty), v, ty: n.ty, id: n.id, ch: [], p: n.p }, `${l.s} ${n.s} ${r.s} → ${nsT(v, n.ty)}`); }
        if ((n.s === "*" && isN(r, 1)) || ((n.s === "+" || n.s === "-") && isN(r, 0)) || (n.s === "/" && isN(r, 1))) { if (l.ty === n.ty) return hit(l, `${l.s === "num" ? l.v : "e"} ${n.s} ${r.s} → e`); } if ((n.s === "*" && isN(l, 1)) || (n.s === "+" && isN(l, 0))) { if (r.ty === n.ty) return hit(r, `${l.s} ${n.s} e → e`); }
        if (n.s === "*" && n.ty === "int" && ((isN(r, 0) && l.t === "var") || (isN(l, 0) && r.t === "var"))) return hit({ t: "num", s: "0", v: 0, ty: "int", id: n.id, ch: [], p: n.p }, "e * 0 → 0");
      } return n;
    };
    R.n0 = gen(R.root, "stack").length; R.n1 = gen(R.root, tgt).length; R.ast2 = opt ? fold(clone(R.root)) : R.root; R.code = gen(R.ast2, tgt); exec(R, env, tgt);
  } catch (e) { if (e !== R) throw e; } return R;
}
const i32 = (v) => Math.trunc(v) | 0; // int — 32 бит (хэтэрвэл тойрно), −0 үүсэхгүй
const nsT = (v, t) => t === "int" ? String(v) : t === "float" && Number.isInteger(v) ? v.toFixed(1) : String(+(+v).toPrecision(7));
// Код үүсгэгч: stack — стекийн машин, riscv — RISC-V маягийн регистрт код (Сэти–Ульманы дугаарлалтаар гүн талыг нь түрүүлж бодно)
function gen(root, tgt) {
  const C = [], need = (n) => !n.ch.length ? 1 : n.ch.length === 1 ? need(n.ch[0]) : need(n.ch[0]) === need(n.ch[1]) ? need(n.ch[0]) + 1 : Math.max(need(n.ch[0]), need(n.ch[1])), OPN = { "+": "add", "-": "sub", "*": "mul", "/": "div" };
  const S = (n, want) => { if (n.t === "num") C.push(["push", nsT(n.v, n.ty), n.id]); else if (n.t === "var") C.push(["load", n.s, n.id]); else if (n.t === "neg") { S(n.ch[0]); C.push(["neg", n.ty, n.id]); } else if (n.t === "bin") { S(n.ch[0], n.ty); S(n.ch[1], n.ty); C.push([OPN[n.s], n.ty, n.id]); } if (want === "float" && n.ty === "int") C.push(["i2f", "", n.id]); };
  const rg = (f, k) => (f ? "ft" : "t") + k; const E = (n, k, want) => {
    const f = n.ty === "float"; if (n.t === "num") C.push([f ? "fli" : "li", rg(f, k), nsT(n.v, n.ty), n.id]); else if (n.t === "var") C.push([f ? "flw" : "lw", rg(f, k), n.s, n.id]); else if (n.t === "neg") { E(n.ch[0], k); C.push([f ? "fneg.s" : "neg", rg(f, k), rg(f, k), n.id]); }
    else if (n.t === "bin") { const [l, r] = n.ch, sw = need(r) > need(l), A = sw ? r : l, B = sw ? l : r; E(A, k, n.ty); E(B, k + 1, n.ty); const x = rg(f, sw ? k + 1 : k), y = rg(f, sw ? k : k + 1); C.push([f ? "f" + OPN[n.s] + ".s" : OPN[n.s], rg(f, k), x + ", " + y, n.id]); } if (want === "float" && !f) C.push(["fcvt.s.w", rg(true, k), rg(false, k), n.id]);
  };
  (root.t === "prog" ? root.ch : [root]).forEach((s) => { const w = s.ty; if (tgt === "stack") { S(s.ch[0], w); C.push(s.t === "print" ? ["print", "", s.id] : ["store", s.name, s.id]); } else { E(s.ch[0], 0, w); const f = w === "float"; C.push(s.t === "print" ? ["print", rg(f, 0), "", s.id] : [f ? "fsw" : "sw", rg(f, 0), s.name, s.id]); } }); return C;
}
// Гүйцэтгэл: заавар бүрийн дараах стек/регистр ба санах ой
function exec(R, env, tgt) {
  const mem = Object.assign(Object.create(null), { a: env.a, b: env.b }), st = [], rg = {}, ar = (op, x, y, f) => { if (op === "div") { if (!f && y === 0) { R.err = { ph: 5, msg: "Гүйцэтгэлийн алдаа: бүхэл тоог 0-д хуваав", p: 0, n: 1 }; throw R; } return f ? x / y : i32(x / y); } if (!f) return op === "add" ? i32(x + y) : op === "sub" ? i32(x - y) : Math.imul(x, y); return op === "add" ? x + y : op === "sub" ? x - y : x * y; };
  for (const c of R.code) {
    const [o, x, y] = c; let hl = "";
    if (tgt === "stack") { if (o === "push") st.push(+x); else if (o === "load") st.push(mem[x]); else if (o === "i2f") { /* утга хэвээр, дүрслэл нь float */ } else if (o === "neg") { const v = st.pop(); st.push(x === "int" ? i32(-v) : -v); } else if (o === "store") { mem[x] = st.pop(); hl = x; } else if (o === "print") R.out.push(st.pop()); else { const b = st.pop(), a = st.pop(); st.push(ar(o, a, b, x === "float")); } }
    else if (o === "li" || o === "fli") rg[x] = +y; else if (o === "lw" || o === "flw") rg[x] = mem[y]; else if (o === "sw" || o === "fsw") { mem[y] = rg[x]; hl = y; } else if (o === "fcvt.s.w") rg[x] = rg[y]; else if (o === "neg") rg[x] = i32(-rg[y]); else if (o === "fneg.s") rg[x] = -rg[y]; else if (o === "print") R.out.push(rg[x]); else { const [a, b] = y.split(", "); rg[x] = ar(o.replace(/^f|\.s$/g, ""), rg[a], rg[b], o[0] === "f"); }
    R.run.push({ st: tgt === "stack" ? st.slice() : Object.entries(rg).slice(0, 8), mem: { ...mem }, hl, out: R.out.slice() });
  }
}
M.comp = (X, K) => {
  const SM = K.small, cx = SM ? 0 : -2.75, PH = ["Лексер", "Парсер", "Семантик", "Оновчлол", "Код үүсгэх", "Гүйцэтгэл"], PHs = ["Лексер", "Парсер", "Семантик", "Оновч.", "Код", "Гүйц."], view = SM ? K.view({ w: 9.8, h: 13, target: [0, 5.8, 0], dir: [0, 0.3, 1] }) : K.view({ w: 14.9, h: 7.4, target: [0, 2.85, 0], dir: [0.03, 0.34, 1] });
  const st = { own: "float r = (a + b) / 2.0;", logged: false, er: "" }; let R = null, cut = [];
  const { show, tick } = itemKit(K, view.pos), stage = K.put(K.plate(SM ? 9.4 : 8, 3.4, "#64748b", { grid: 12, line: "#8494ab" }), cx, 0, 0.2); X.tag(stage, "Синтакс мод (AST) энд баригдана");
  K.put(K.conveyor({ l: 7.9, w: 0.62, y: 0.3 }), cx, 0, 2.5); // токены тууз
  const mach = PH.map((n, i) => { const x = cx - 3.25 + i * 1.3, g = K.put(K.sculpt("phs", (s) => s.rbox(1.18, 0.5, 0.5, 0.05, 0, 0, 0, "#334155").box(1.0, 0.04, 0.4, 0, 0.5, 0, "#1e293b")), x, 0.12, -1.15), l = K.led(x, 0.72, -1.15, 0.09, "off"), t = K.text(PHs[i], { h: 0.24, size: 44, color: "#e2e8f0" }); t.position.set(x, 0.38, -0.885); K.root.add(l, t); X.tag(g, n); return l; });
  const lM = K.label("", [cx, SM ? 5.36 : 5.45, 0.2]), gone = new Set();
  const B = K.board({ w: SM ? 9 : 4.9, h: SM ? 4.5 : 5.2, y: SM ? 6.1 : 0.75, at: SM ? [0, 0, -1.6] : [4.35, 0, -0.9], ry: SM ? 0 : -0.1, title: "Компиляторын самбар", draw });
  // алхмын хуваарь: cut[k] — k-р үе шат эхлэх алхам
  const phase = () => { const i = P.i; let k = 0; while (k < 5 && i >= cut[k + 1] && cut[k + 1] < P.n) k++; return { k, j: i - cut[k] }; };
  function draw(c, W, H) {
    const { k, j } = phase(), tall = H > W * 0.8, fs = tall ? 30 : 27, e = P.done && R.err, src = R.src; tx(c, "Эх код", 22, 30, { s: fs, w: 800, c: "#1e3a8a" });
    rr(c, 14, 54, W - 28, fs * 2.1, 8); c.fillStyle = "#0f172a"; c.fill(); c.font = "600 100px ui-monospace, Menlo, Consolas, monospace"; const cr = c.measureText("0").width / 100 || 0.602, ss = Math.min(fs * 1.1, (W - 60) / Math.max(10, src.length) / cr), cw = ss * cr, y = 54 + fs * 1.05; const t = k === 0 && j > 0 ? R.tok[j - 1] : null, h = e ? [R.err.p, R.err.n] : t ? [t.p, t.s.length] : null; if (h) { c.fillStyle = e ? "#b91c1c" : "#1d4ed8"; c.fillRect(30 + Math.min(h[0], src.length) * cw, 60, Math.max(1, h[1]) * cw, fs * 1.7); } tx(c, src, 30, y, { s: ss, w: 600, m: true, c: "#e2e8f0" });
    let y0 = 54 + fs * 2.1 + 14; const w = tall ? W - 28 : W * 0.5 - 20; tx(c, `${k + 1}. ${PH[k]}`, 22, y0 + fs * 0.6, { s: fs, w: 800, c: "#0f766e" }); y0 += fs * 1.35;
    if (e) { rr(c, 14, y0, W - 28, fs * 4.4, 10); c.fillStyle = "#fef2f2"; c.fill(); wrap(c, R.err.msg, 28, y0 + fs, W - 56, fs * 1.3, { s: fs, w: 800, c: "#b91c1c" }, 3); y0 += fs * 4.8; kv(c, 22, y0, W - 44, fs * 1.5, [["Токен", nfi(R.tok.length)], ["Илэрсэн үе шат", PH[R.err.ph]]], fs); return; }
    const list = (L, hl, x, yy, ww, hh, s) => code(c, x, yy, ww, hh, L, { hl, s });
    if (k === 0) { const L = R.tok.slice(Math.max(0, j - (tall ? 10 : 5)), j); table(c, 14, y0, W - 28, fs * 1.5, ["Лексем", "Ангилал"], L.map((q) => [q.s, TKN[q.k][0]]), { s: fs * 0.95, hl: L.length - 1 }); }
    else if (k === 1) { const G = ["stmt  → type? id = expr ; | print expr ;", "expr  → term ((+|-) term)*", "term  → unary ((*|/) unary)*", "unary → - unary | prim", "prim  → num | id | ( expr )"], n = R.nodes[j - 1]; list(G, n ? (n.t === "asg" || n.t === "print" || n.t === "prog" ? 0 : n.t === "bin" ? (n.s === "+" || n.s === "-" ? 1 : 2) : n.t === "neg" ? 3 : 4) : null, 14, y0, W - 28, fs * 7.6, fs * 0.9); if (tall) kv(c, 22, y0 + fs * 8.2, W - 44, fs * 1.5, [["Арга", "рекурсив буух"], ["AST зангилаа", `${j} / ${R.nodes.length}`]], fs); }
    else if (k === 2) table(c, 14, y0, W - 28, fs * 1.5, ["Хувьсагч", "Төрөл", "Анхны утга"], Object.entries(R.sym).map(([n, q]) => [n, q, n === "a" ? X.p.a : n === "b" ? X.p.b : "код"]), { s: fs * 0.95 });
    else if (k === 3) { const L = R.folds.slice(0, j).map((f) => f.msg); list(X.p.opt ? (R.folds.length ? L.length ? L : ["…"] : ["# хялбарчлах зүйл алга"]) : ["# оновчлол унтраалттай"], L.length ? L.length - 1 : null, 14, y0, W - 28, fs * 7, fs); if (tall) kv(c, 22, y0 + fs * 7.6, W - 44, fs * 1.5, [["Заавар: өмнө → дараа", `${R.n1} → ${R.code.length}`]], fs, 0.64); }
    else { const L = R.code.map((q, i) => `${String(i).padStart(2)}  ${q[0].padEnd(X.p.tgt === "stack" ? 6 : 8)} ${q.slice(1, -1).filter((z) => z !== "").join(", ")}`), n = k === 4 ? j : L.length, hh = tall ? H - y0 - 14 : H - y0 - 12, ww = tall ? W * 0.56 : w, r = k === 5 && j > 0 ? R.run[j - 1] : null; list(L.slice(0, Math.max(1, n)), k === 4 ? n - 1 : j - 1, 14, y0, ww, hh, fs * 0.9); const xx = 14 + ww + 18, w2 = W - xx - 18, rows = r ? Object.entries(r.mem).map(([a, b]) => [a, [nf2(b), r.hl === a ? "#b45309" : "#0f172a"]]) : [["Заавар", `${n} / ${L.length}`], ["Оновчлолгүй", nfi(R.n1)]]; tx(c, r ? "Санах ой" : "Код", xx, y0 + fs * 0.6, { s: fs, w: 800, c: "#1e3a8a" }); kv(c, xx, y0 + fs * 1.4, w2, fs * 1.5, rows, fs); if (r && r.out.length) tx(c, "print: " + r.out.map(nf2).join(" "), xx, y0 + fs * (2 + 1.5 * rows.length), { s: fs, w: 800, c: "#15803d", max: w2 }); }
  }
  const nf2 = (v) => v == null ? "—" : v !== v ? "тодорхойгүй" : Math.abs(v) === Infinity ? (v < 0 ? "−∞" : "∞") : Number.isInteger(v) && Math.abs(v) < 2 ** 31 + 1 ? String(v) : String(+(+v).toPrecision(6)), KC = { num: "#16a34a", var: "#2563eb", neg: "#ea580c", bin: "#ea580c", asg: "#7c3aed", print: "#7c3aed", prog: "#475569" };
  const P = K.player({ n: () => R ? R.N : 0, rate: () => X.p.rate, step: () => paint(), seek: () => paint(), end: finish, state(p) { X.act("run", { n: p.on ? "Түр зогсоох" : p.i && !p.done ? "Үргэлжлүүлэх" : "Хөрвүүлэх", icon: p.on ? "pause" : "play" }); X.act("step", { disabled: p.done }); X.act("back", { disabled: !p.i }); } });
  function paint() {
    const { k, j } = phase(), it = [], es = [], e = P.done && R.err; gone.clear(); let msg = ""; mach.forEach((l, i) => l.state(e && i === R.err.ph ? "err" : i < k || (P.done && !R.err) ? "ok" : i === k && P.i ? "warn" : "off"));
    const nt = k === 0 ? j : R.tok.length, used = k === 1 ? (R.nodes[Math.min(j, R.nodes.length) - 1]?.upto ?? 0) : k > 1 ? 99 : 0, g = Math.min(0.62, 7.6 / Math.max(1, R.tok.length)); for (let i = 0; i < nt; i++) if (i >= used) { const q = R.tok[i]; it.push({ id: "k" + i, txt: q.s, x: cx + (i - (R.tok.length - 1) / 2) * g, y: 0.32, z: 2.5, r: 0.23, w: g / 0.23 / 2.1 * 0.92, box: true, c: TKN[q.k][1] }); }
    if (k === 0 && j) msg = `«${R.tok[j - 1].s}» → ${TKN[R.tok[j - 1].k][0]}`;
    if (k >= 1 && R.nodes.length) {
      const made = k === 1 ? j : R.nodes.length, has = (n) => n.id < made; let X0 = 0; const ps = {}, root = k > 3 || (k === 3 && j >= R.folds.length) ? R.ast2 : R.root || null, isCh = new Set(); R.nodes.slice(0, made).forEach((n) => n.ch.forEach((c) => isCh.add(c.id)));
      const tops = root ? (has(root) ? [root] : R.nodes.slice(0, made).filter((n) => !isCh.has(n.id))) : R.nodes.slice(0, made).filter((n) => !isCh.has(n.id)), dep = (n) => 1 + Math.max(0, ...n.ch.map(dep)), D = Math.max(1, ...tops.map(dep), root ? dep(root) : 1), lv = Math.min(0.98, 3.3 / D); const lay = (n, d) => { const xs = n.ch.map((c) => lay(c, d + 1)), x = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : X0++; ps[n.id] = { n, x, d }; return x; };
      tops.forEach((n) => lay(n, D - dep(n))); const gx = Math.min(1.25, 7.2 / Math.max(1, X0)), r = clamp(gx * 0.42, 0.22, 0.36), rn = k === 5 || k === 4 ? (k === 4 ? R.code[j - 1] : R.code[j - 1]) : null, act = rn ? rn[rn.length - 1] : k === 1 ? made - 1 : k === 2 && j ? R.types[j - 1] : k === 3 && j ? R.folds[j - 1]?.to : -1, typed = k === 2 ? new Set(R.types.slice(0, j)) : null;
      Object.values(ps).forEach(({ n, x, d }) => { const px = cx + (x - (X0 - 1) / 2) * gx, py = (SM ? 4.55 : 4.85) - d * lv; it.push({ id: "n" + n.id, txt: n.t === "asg" ? n.name + " =" : n.s, x: px, y: py, z: 0.2, r, c: n.id === act ? "#f59e0b" : (typed ? typed.has(n.id) : k > 2) && n.ty === "float" ? "#0891b2" : KC[n.t] }); n.ch.forEach((c) => es.push(["n" + n.id, "n" + c.id, "#64748b", 0.04])); });
      if (k === 1 && R.nodes[j - 1]) { const n = R.nodes[j - 1]; msg = `Зангилаа «${n.t === "asg" ? n.name + " =" : n.s}» үүсэв`; } if (k === 2 && j && j <= R.types.length) { const n = R.nodes.find((q) => q.id === R.types[j - 1]); msg = `«${n.t === "asg" ? n.name : n.s}» : ${n.ty}`; } if (k === 3) msg = j && R.folds[j - 1] ? "Оновчлол: " + R.folds[j - 1].msg : "Оновчлол"; if (rn) msg = rn.slice(0, -1).filter((z) => z !== "").join(" ");
      if (k === 5 && j > 0) { const q = R.run[j - 1], T = X.p.tgt === "stack"; q.st.slice(0, 8).forEach((v, i) => it.push({ id: "s" + i, txt: T ? nf2(v) : `${v[0]}=${nf2(v[1])}`, x: T ? cx - 3.3 : cx - 3.2 + i * 1.28, y: T ? 0.14 + i * 0.42 : 0.14, z: 1.35, r: 0.27, w: 2.1, box: true, c: "#be185d" })); }
    }
    if (e) msg = R.err.msg; lM.set(msg.length > (SM ? 34 : 60) ? msg.slice(0, SM ? 33 : 59) + "…" : msg).show(!!msg).hot(!!e); show(it, es); B.dirty();
  }
  function finish() {
    const n = R.code.length, X1 = { stack: "стекийн машин", riscv: "RISC-V" }[X.p.tgt]; if (!st.logged) { st.logged = true; X.row([R.src.length > 34 ? R.src.slice(0, 33) + "…" : R.src, R.tok.length, R.nodes.length, R.err ? "—" : n, R.err ? PH[R.err.ph] + ": алдаа" : `${X1}: ${resT()}`]); } X.bars([["токен", R.tok.length, "#2563eb"], ["AST", R.nodes.length, "#ea580c"], ["код", R.err ? 0 : R.n1, "#94a3b8"], ["оновчтой", R.err ? 0 : n, "#16a34a"]]);
    if (R.err) { if (/^p[4-7]$/.test(X.p.src) && !st.er.includes(X.p.src)) st.er += X.p.src; if (st.er.length === 8) X.step(3); X.result(`<b>${esc(R.err.msg)}</b> — ${PH[R.err.ph].toLowerCase()} үе шат, ${R.err.p + 1}-р тэмдэгт.<br>${["Лексер зөвхөн хэлний дүрмэнд байгаа тэмдэгтийг токен болгоно.", "Токенууд зөв ч дараалал нь дүрэмд (grammar) таарахгүй байна.", "Синтакс зөв ч утга нь буруу: зарлалт, төрлийг засна.", "", "", "Компилятор утгыг урьдчилан мэдэхгүй тул энэ алдаа ажиллах үед л илэрнэ."][R.err.ph]} «Өөрийн код»-оор засаад дахин хөрвүүлнэ.`); return; }
    if (X.p.opt) { if (R.n1 > n) X.step(2); } else if (X.p.tgt === "stack") X.step(1); if (X.p.tgt === "riscv") X.step(4); if (X.p.src === "own") X.step(5); X.result(`<b>0 алдаа.</b> ${R.tok.length} токен → ${R.nodes.length} AST зангилаа → ${n} заавар (${X1}). Үр дүн: <b>${esc(resT())}</b>.<br>${X.p.opt ? (R.n1 > n ? `Оновчлол ${R.n1} → ${n} заавар болгож ${nf((1 - n / R.n1) * 100, 0)} % бууруулав: ${R.folds.map((f) => esc(f.msg)).join("; ")}.` : "Энэ кодод нугалах тогтмол алга тул оновчлол нөлөөлсөнгүй.") : "Оновчлолыг асааж зааврын тоог харьцуулна."}`);
  }
  const resT = () => { const q = R.run[R.run.length - 1]; if (!q) return "—"; const L = Object.entries(q.mem).filter(([k]) => k !== "a" && k !== "b").map(([k, v]) => `${k} = ${nf2(v)}`); if (q.out.length) L.push("print " + q.out.map(nf2).join(" ")); return L.join(", ") || `a = ${nf2(q.mem.a)}, b = ${nf2(q.mem.b)}`; };
  function ownUi() {
    if (X.p.src !== "own") { X.ui(""); return; } const b = X.ui(`<label style="display:block;font-weight:700;margin-bottom:6px" for="cc-src">Өөрийн код (int, float, print, + − * / , a ба b бэлэн)</label><textarea id="cc-src" rows="2" maxlength="90" spellcheck="false" autocapitalize="off" style="width:100%;box-sizing:border-box;font:600 14px ui-monospace,Menlo,Consolas,monospace;padding:8px;border:1px solid #94a3b8;border-radius:8px"></textarea>`), t = b.querySelector("textarea"); if (!t) return; t.value = st.own; t.addEventListener("input", () => { st.own = t.value.replace(/\s+/g, " ").slice(0, 90); rebuild(true); X.sync(); });
  }
  function rebuild(keepUi) {
    R = compile(X.p.src === "own" ? st.own : SRCS[X.p.src].s, { a: Math.round(X.p.a), b: Math.round(X.p.b) }, X.p.opt, X.p.tgt); const L = [R.tok.length, R.nodes.length + (R.err?.ph === 1 ? 1 : 0), R.types.length + (R.err?.ph === 2 ? 1 : 0), R.code.length || R.run.length ? Math.max(1, R.folds.length) : 0, R.code.length, R.run.length + (R.err?.ph === 5 ? 1 : 0)]; cut = [0]; for (let i = 0; i < 6; i++) cut.push(cut[i] + L[i] + (i < 5 && L[i + 1] ? 1 : 0)); R.N = Math.max(1, cut[6]); st.logged = false; P.pause(); P.seek(0); X.result(null); if (!keepUi) ownUi();
  }
  return {
    title: "Компилятор: эх кодоос машины код хүртэл",
    goal: "Нэг мөр эх кодыг лексер, парсер, семантик шинжилгээ, оновчлол, код үүсгэлтээр дамжуулж, <b>алдаа аль үе шатанд илэрдгийг</b> оношлон, оновчлолоор зааврын тоог бууруулах.",
    theory: "<p><b>Лексер</b> (lexer): тэмдэгтийн цувааг регуляр илэрхийллээр токен болгоно. Хугацаа O(n).</p><p><b>Парсер</b> (parser): контекстээс чөлөөт дүрмээр токенуудаас хийсвэр синтакс мод (AST) барина. Үйлдлийн эрэмбэ дүрмийн түвшинд орсон: expr → term ((+|−) term)*, term → unary ((*|/) unary)*.</p><p><b>Семантик шинжилгээ</b>: тэмдэгтийн хүснэгт, төрлийн шалгалт. int → float далд хөрвөнө, float → int нь алдаа (энэ хэлний дүрэм).</p><p><b>Оновчлол</b>: тогтмол нугалалт (constant folding) 2·3 → 6, алгебрын хялбарчлал e·1 → e, e + 0 → e.</p><p><b>Код үүсгэгч</b>: стекийн машинд модыг post-order явж push/оператор гаргана. Регистрт машинд Сэти–Ульманы тоо: хүүхдүүд нь тэнцүү k бол k + 1, үгүй бол max(k₁, k₂) регистр хэрэгтэй.</p>",
    steps: ["«int x = (a + 3) * 2 - b / 4;»-ийг хөрвүүлж токен, AST-ийг үе шатаар нь ажиглана.", "Стекийн машины код алхам бүрд стекийг хэрхэн өөрчилснийг дагаж x-ийг гараар шалгана.", "Оновчлох боломжтой жишээг сонгож, оновчлолыг асаан зааврын тоог жишнэ.", "Алдаатай 4 кодыг хөрвүүлж, алдаа бүр аль үе шатанд илэрснийг бүртгэнэ.", "Байг RISC-V болгож регистрийн хэрэглээг ажиглана.", "«Өөрийн код»-д засварласан эсвэл шинэ илэрхийлэл бичиж алдаагүй хөрвүүлнэ."],
    kit: ["6 үе шаттай компиляторын шугам", "Токены тууз", "Синтакс модны 3D загвар", "Виртуал машин: стек, регистр, санах ой", "Эх код, листингийн самбар"],
    params: [
      { k: "src", n: "Эх код", opts: Object.entries(SRCS).map(([k, v]) => [k, v.n]), v: "p1" }, { k: "opt", n: "Оновчлол (constant folding)", bool: true, v: false }, { k: "tgt", n: "Зорилтот машин", opts: [["stack", "Стекийн машин"], ["riscv", "Регистрт машин (RISC-V маяг)"]], v: "stack" },
      { k: "a", n: "a-гийн утга (int)", min: -10, max: 20, step: 1, v: 5 }, { k: "b", n: "b-гийн утга (int)", min: -10, max: 20, step: 1, v: 8 }, { k: "rate", n: "Хурд", u: "алхам/с", min: 1, max: 20, step: 1, v: 4 }],
    actions: [{ k: "run", n: "Хөрвүүлэх", icon: "play", pri: true }, { k: "step", n: "Нэг алхам", icon: "plus" }, { k: "back", n: "Ухраах", icon: "minus" }, { k: "next", n: "Дараагийн үе шат", icon: "check" }, { k: "end", n: "Төгсгөл рүү", icon: "bolt" }],
    chart: { x: "Үе шат", y: "Тоо", series: [{ n: "" }] }, cols: ["Эх код", "Токен", "AST", "Заавар", "Үр дүн"], view, reset: () => rebuild(),
    onParam(k) { if (k !== "rate") rebuild(); }, onAction(k) { if (k === "run") { X.step(0); P.toggle(); } else if (k === "step") { P.pause(); P.next(); } else if (k === "back") P.prev(); else if (k === "next") { P.pause(); const n = cut.find((c) => c > P.i && c <= P.n) ?? P.n; if (!P.done) { P.seek(n); if (P.done) finish(); } } else { P.pause(); if (!P.done) { P.seek(P.n); finish(); } } },
    tick(dt) { tick(dt, X.p.rate); },
    read() { const { k } = phase(), r = P.done && !R.err; return [["Үе шат", PH[k]], ["Алхам", `${P.i} / ${P.n}`], ["Токен", nfi(R.tok.length)], ["AST зангилаа", nfi(R.nodes.length)], ["Заавар", R.err ? "—" : nfi(R.code.length)], ["Үр дүн", r ? resT() : P.done ? "алдаа" : "…"]]; },
    snap: () => pack({ ...st, run: P.snap() }), load(s) { keep(st, s); const lg = st.logged; rebuild(); P.load(s?.run); st.logged = lg; },
  };
};

/* ======================= dist — тархмал систем: Raft зөвшилцөл (удирдагч сонгох, бүртгэл хуулбарлах, сүлжээ тасрах) ======================= */
// Шалгалт: n = 5 → олонх ⌊5/2⌋ + 1 = 3, тэсвэрлэх гэмтэл ⌊(5 − 1)/2⌋ = 2. Нэг чиглэлийн хоцролт L = 20 мс, алдагдалгүй үед бичилт
//   харилцагч → удирдагч → дагагч → удирдагч → харилцагч = 4L = 80 мс; удирдагч дээрх commit = 2L = 40 мс (лаб яг энэ тоог бүртгэнэ).
// Бүх төлөв S нэг JSON объект (синк, сэргээлт): nodes[i] = {u: асаалттай, r: 0 дагагч | 1 нэр дэвшигч | 2 удирдагч, T: term, v: санал өгсөн, L: [[term, тушаал]], c: commitIndex, …}
const rfRnd = (S) => { let t = (S.seed + Math.imul(++S.ctr, 0x6D2B79F5)) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rfNew = (n, seed, C) => { const S = { t: 0, seed, ctr: 0, n, nodes: [], M: [], cmd: 0, pend: [], pt: new Array(n).fill(0), ev: [], lost: 1, lostAt: 0, msg: 0, out: [] }; for (let i = 0; i < n; i++) S.nodes.push({ u: 1, r: 0, T: 0, v: -1, L: [], c: 0, vt: [], nx: [], mt: [], tm: 0, hb: 0 }); S.nodes.forEach((q) => { q.tm = C.eto * (1 + rfRnd(S)); }); return S; };
const rfQ = (n) => Math.floor(n / 2) + 1;
function rfSend(S, C, m) { m.s = S.t; m.a = S.t + C.lat; if (m.f >= 0 && m.t >= 0) { S.msg++; if (S.pt[m.f] !== S.pt[m.t]) m.x = 1; else if (C.loss > 0 && rfRnd(S) < C.loss) m.x = 1; } S.M.push(m); if (S.M.length > 160) S.M.shift(); }
function rfAE(S, C, i, j) { const q = S.nodes[i], pi = q.nx[j] - 1; rfSend(S, C, { k: "ae", f: i, t: j, T: q.T, pi, pt: pi > 0 ? q.L[pi - 1][0] : 0, e: q.L.slice(pi, pi + 6), lc: q.c }); }
const rfLog = (S, s, o) => { S.ev.push([Math.round(S.t), s]); if (S.ev.length > 9) S.ev.shift(); if (o) S.out.push(Object.assign({ t: Math.round(S.t) }, o)); };
function rfDown(S, C, i, T) { const q = S.nodes[i]; if (T > q.T) { q.T = T; q.v = -1; } if (q.r === 2) rfLog(S, `S${i + 1} удирдагчаас буув (term ${T})`); q.r = 0; q.vt = []; }
function rfLead(S, C, i) {
  const q = S.nodes[i]; q.r = 2; q.nx = S.nodes.map(() => q.L.length + 1); q.mt = S.nodes.map(() => 0); q.hb = S.t + C.hb; const d = S.t - S.lostAt; rfLog(S, `S${i + 1} удирдагч боллоо — term ${q.T}`, { e: "lead", i, T: q.T, d }); S.lost = 0;
  S.nodes.forEach((_, j) => { if (j !== i) rfAE(S, C, i, j); });
}
function rfCommit(S, C, i) {
  const q = S.nodes[i]; for (let N = q.L.length; N > q.c; N--) { if (q.L[N - 1][0] !== q.T) break; if (1 + q.mt.filter((m, j) => j !== i && m >= N).length < rfQ(S.n)) continue;
    for (let k = q.c + 1; k <= N; k++) { const p = S.pend.find((z) => z.c === q.L[k - 1][1] && !z.ok); if (p) { p.ok = 1; p.d = S.t - p.ap; rfSend(S, C, { k: "cr", f: i, t: -1, T: q.T, c: p.c }); } } q.c = N; rfLog(S, `S${i + 1}: #${N} commit — олонх баталлаа`); break; }
}
function rfRecv(S, C, m) {
  if (m.x) return; if (m.t < 0) { const p = S.pend.find((z) => z.c === m.c); if (p) { S.out.push({ t: Math.round(S.t), e: "ack", c: p.c, d: S.t - p.s, d2: p.d, T: m.T, i: m.f }); S.pend = S.pend.filter((z) => z !== p); } return; }
  const q = S.nodes[m.t], i = m.t; if (!q.u) return;
  if (m.k === "cl") { if (q.r !== 2) { rfLog(S, `S${i + 1} удирдагч биш — хүсэлт буцлаа`); return; } q.L.push([q.T, m.c]); const p = S.pend.find((z) => z.c === m.c); if (p) p.ap = S.t; S.nodes.forEach((_, j) => { if (j !== i) rfAE(S, C, i, j); }); q.hb = S.t + C.hb; return; }
  if (m.T > q.T) rfDown(S, C, i, m.T);
  if (m.k === "rv") { const lt = q.L.length ? q.L[q.L.length - 1][0] : 0, up = m.lt > lt || (m.lt === lt && m.li >= q.L.length), g = m.T === q.T && (q.v < 0 || q.v === m.f) && up && q.r === 0; if (g) { q.v = m.f; q.tm = S.t + C.eto * (1 + rfRnd(S)); } rfSend(S, C, { k: "vr", f: i, t: m.f, T: q.T, g: g ? 1 : 0 }); }
  else if (m.k === "vr") { if (q.r === 1 && m.T === q.T && m.g && !q.vt.includes(m.f)) { q.vt.push(m.f); if (q.vt.length >= rfQ(S.n)) rfLead(S, C, i); } }
  else if (m.k === "ae") {
    if (m.T < q.T) { rfSend(S, C, { k: "ar", f: i, t: m.f, T: q.T, ok: 0, mi: 0 }); return; } q.r = 0; q.tm = S.t + C.eto * (1 + rfRnd(S));
    if (m.pi > 0 && (q.L.length < m.pi || q.L[m.pi - 1][0] !== m.pt)) { rfSend(S, C, { k: "ar", f: i, t: m.f, T: q.T, ok: 0, mi: Math.min(q.L.length, m.pi - 1) }); return; }
    m.e.forEach((e, k) => { const p = m.pi + k; if (q.L.length > p && q.L[p][0] !== e[0]) { rfLog(S, `S${i + 1}: зөрчилтэй #${p + 1}…#${q.L.length} бичлэгийг устгав`, { e: "cut", i, n: q.L.length - p }); q.L.length = p; } if (q.L.length <= p) q.L.push(e.slice()); });
    q.c = Math.max(q.c, Math.min(m.lc, m.pi + m.e.length)); rfSend(S, C, { k: "ar", f: i, t: m.f, T: q.T, ok: 1, mi: m.pi + m.e.length });
  } else if (m.k === "ar" && q.r === 2 && m.T === q.T) { const j = m.f; if (m.ok) { if (m.mi > q.mt[j]) { q.mt[j] = m.mi; rfCommit(S, C, i); } q.nx[j] = Math.max(q.nx[j], m.mi + 1); } else { q.nx[j] = Math.max(1, Math.min(q.nx[j] - 1, m.mi + 1)); rfAE(S, C, i, j); } }
}
// Хамгийн ойрын үйл явдлуудыг (мессеж ирэх, сонгуулийн хугацаа, heartbeat) дарааллаар нь гүйцэтгэж t1 хүртэл явна
function rfRun(S, C, t1) {
  for (let g = 0; g < 600; g++) {
    let te = t1, w = null; for (const m of S.M) if (m.a < te) { te = m.a; w = m; } S.nodes.forEach((q, i) => { if (!q.u) return; const t = q.r === 2 ? q.hb : q.tm; if (t < te) { te = t; w = i; } }); if (w === null) break; S.t = Math.max(S.t, te);
    if (typeof w === "object") { S.M.splice(S.M.indexOf(w), 1); rfRecv(S, C, w); continue; } const q = S.nodes[w];
    if (q.r === 2) { q.hb = S.t + C.hb; S.nodes.forEach((_, j) => { if (j !== w) rfAE(S, C, w, j); }); }
    else { if (!S.nodes.some((z) => z.u && z.r === 2 && S.pt[S.nodes.indexOf(z)] === S.pt[w]) && !S.lost) { S.lost = 1; S.lostAt = S.t; } q.r = 1; q.T++; q.v = w; q.vt = [w]; q.tm = S.t + C.eto * (1 + rfRnd(S)); rfLog(S, `S${w + 1} нэр дэвшив — term ${q.T}`, { e: "cand", i: w }); const lt = q.L.length ? q.L[q.L.length - 1][0] : 0; S.nodes.forEach((_, j) => { if (j !== w) rfSend(S, C, { k: "rv", f: w, t: j, T: q.T, li: q.L.length, lt }); }); }
  }
  S.t = t1;
}
const rfLeader = (S, side) => { let b = -1; S.nodes.forEach((q, i) => { if (q.u && q.r === 2 && (side == null || S.pt[i] === side) && (b < 0 || q.T > S.nodes[b].T)) b = i; }); return b; };
const rfSafe = (S) => { for (let i = 0; i < S.n; i++) for (let j = 0; j < i; j++) { const a = S.nodes[i], b = S.nodes[j]; for (let k = 0; k < Math.min(a.c, b.c); k++) if (a.L[k][0] !== b.L[k][0] || a.L[k][1] !== b.L[k][1]) return false; } return true; };
M.dist = (X, K) => {
  const SM = K.small, TC = ["#94a3b8", ...KIT.PAL], tc = (T) => TC[1 + (T - 1) % 8], cfg = () => ({ lat: X.p.lat, loss: X.p.loss / 100, eto: X.p.eto, hb: X.p.hb }), st = { S: null, run: 0, el: 0 }; let S = null, cand = 0;
  K.put(K.plate(13.4, 5.6, "#475569", { grid: 16, line: "#64748b" }), 0, 0, 0.3);
  const N = Array.from({ length: 7 }, (_, i) => { const r = K.rack({ u: 4, w: 1.05, h: 1.7, d: 0.85 }); K.put(r, 0, 0.12, 0); const t = K.text("S" + (i + 1), { h: 0.4, size: 64, color: "#ffffff", bg: "#1d4ed8" }); t.position.set(0, 1.95, 0.25); r.g.add(t); X.tag(r.g, `Сервер S${i + 1} — дарж унтраах / сэргээх`, () => toggle(i)); return { r, t, x: 0, z: 0 }; });
  const disc = K.inst(K.geo("dsc", () => new K.T.CylinderGeometry(1, 1, 0.04, 36)), 7, { r: 0.8 }), logs = K.inst(K.boxGeo(), 70, { r: 0.45 }), tmr = K.inst(K.boxGeo(), 7, { glow: true }), lines = K.inst(K.rodGeo(), 21, { r: 0.7 }), pkt = K.inst(K.boxGeo(), 90, { glow: true });
  const crown = K.put(K.sculpt("crw", (s) => { s.cyl(0.34, 0.3, 0.16, 0, 0, 0, "#fbbf24", { m: 1 }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s.cone(0.085, 0.24, Math.cos(a) * 0.27, 0.15, Math.sin(a) * 0.27, "#fbbf24", { m: 1, seg: 8 }); } }), 0, 3, 0), lap = K.put(K.laptop({ sc: "#0e7490" }), 0, 0.12, 0.55, 0, 0.9), lC = K.label("Харилцагч", [0, 1.3, 0.4], { wide: true }), lE = K.label("", [0, 3.05, -1.6]); X.tag(lap.g, "Харилцагчийн програм"); void lC;
  const at = (i, n) => { const a = -Math.PI / 2 + i / n * Math.PI * 2; return [Math.cos(a) * 5.2, 0.25 + Math.sin(a) * 1.95]; };
  function place() { N.forEach((q, i) => { const on = i < S.n; q.r.g.visible = on; if (!on) { disc.hide(i); tmr.hide(i); return; } [q.x, q.z] = at(i, S.n); q.r.g.position.set(q.x - 0.25, 0.12, q.z); }); }
  const [B1, B2] = duo(K, { lt: "Хуулбарласан бүртгэл (log)", rt: "Үйл явдал", y: 3.25, ys: 3.45, left: (c, W, H) => drawL(c, W, H, B1.fs), right: (c, W, H) => drawR(c, W, H, B2.fs) });
  const ROLE = ["дагагч", "нэр дэвшигч", "УДИРДАГЧ"];
  function drawL(c, W, H, fs) {
    const y = panel(c, 8, 8, W - 16, H - 16, { t: "Бүртгэл: term-ийн өнгө, тод = commit", s: fs }), n = S.n, rh = Math.min(fs * 1.75, (H - y - 14) / n), mx = Math.max(...S.nodes.map((q) => q.L.length)), vis = SM ? 7 : 10, o = Math.max(0, mx - vis), x0 = SM ? 260 : 310, cw = (W - x0 - 26) / vis;
    S.nodes.forEach((q, i) => { const yy = y + rh * i; tx(c, `S${i + 1}`, 24, yy + rh / 2, { s: fs, w: 800, c: S.pt[i] ? "#b91c1c" : "#0f172a" }); tx(c, q.u ? `${SM ? ["дагагч", "дэвшигч", "удирдагч"][q.r] : ROLE[q.r]} T${q.T}` : "унтарсан", SM ? 92 : 76, yy + rh / 2, { s: fs * 0.82, w: 700, c: !q.u ? "#dc2626" : q.r === 2 ? "#a16207" : "#475569", max: x0 - (SM ? 100 : 84) });
      for (let k = o; k < Math.min(q.L.length, o + vis); k++) { const e = q.L[k], ok = k < q.c, x = x0 + (k - o) * cw; rr(c, x + 2, yy + 4, cw - 4, rh - 8, 6); c.fillStyle = ok ? tc(e[0]) : mixc(tc(e[0]), "#ffffff", 0.72); c.fill(); if (!ok) { c.strokeStyle = tc(e[0]); c.lineWidth = 2; c.setLineDash([5, 4]); c.stroke(); c.setLineDash([]); } tx(c, e[1], x + cw / 2, yy + rh / 2, { s: fs * 0.85, a: "center", c: ok ? "#ffffff" : "#0f172a" }); } });
  }
  function drawR(c, W, H, fs) {
    const y = panel(c, 8, 8, W - 16, H - 16, { t: `t = ${nfi(S.t)} мс`, sub: `олонх ${rfQ(S.n)} / ${S.n}`, s: fs }), L = S.ev.slice(-Math.floor((H - y - 10) / (fs * 1.45))).reverse(); if (!L.length) tx(c, "«Эхлүүлэх» дарна: бүх сервер дагагч төлөвтэй", 26, y + fs, { s: fs * 0.95, c: "#475569", max: W - 50 });
    L.forEach(([t, s], i) => { const yy = y + fs * 1.45 * (i + 0.5); tx(c, nfi(t), 26 + fs * 2.9, yy, { s: fs * 0.85, a: "right", c: "#64748b" }); tx(c, s, 26 + fs * 3.4, yy, { s: fs * 0.92, w: i ? 600 : 800, c: i ? "#334155" : "#0f172a", max: W - 60 - fs * 3.4 }); });
  }
  const KC = { rv: "#a855f7", vr: "#e879f9", ae: "#38bdf8", ar: "#4ade80", cl: "#facc15", cr: "#facc15" };
  function paint() {
    const n = S.n, L = rfLeader(S); let k = 0; S.nodes.forEach((q, i) => {
      const o = N[i]; disc.set(i, o.x, 0.13, o.z, 1.12, 1, 0.78); disc.color(i, !q.u ? "#7f1d1d" : S.pt[i] ? "#b45309" : q.r === 2 ? "#ca8a04" : q.r === 1 ? "#7e22ce" : "#1e40af"); o.r.led(q.u ? (q.r === 1 ? "warn" : "ok") : "err");
      const f = q.u && q.r !== 2 ? clamp((q.tm - S.t) / (2 * X.p.eto), 0, 1) : 0; if (f > 0.01) { tmr.set(i, o.x - 0.95, 0.15, o.z + 0.3, 0.1, 1.5 * f, 0.1); tmr.color(i, f < 0.15 ? "#ef4444" : "#a3e635"); } else tmr.hide(i);
      const off = Math.max(0, q.L.length - 10); for (let j = 0; j < 10; j++) { const id = i * 10 + j, e = q.L[off + j]; if (!e) { logs.hide(id); continue; } const ok = off + j < q.c; logs.set(id, o.x + 0.62, 0.15 + j * 0.19, o.z + 0.12, ok ? 0.5 : 0.34, 0.165, ok ? 0.5 : 0.34); logs.color(id, ok ? tc(e[0]) : mixc(tc(e[0]), "#ffffff", 0.45)); }
    }); for (let i = n * 10; i < 70; i++) logs.hide(i);
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { if (S.pt[a] !== S.pt[b] || !S.nodes[a].u || !S.nodes[b].u) lines.hide(k); else { lines.seg(k, [N[a].x, 0.22, N[a].z], [N[b].x, 0.22, N[b].z], 0.018); lines.color(k, "#94a3b8"); } k++; } for (; k < 21; k++) lines.hide(k);
    crown.visible = L >= 0; if (L >= 0) crown.position.set(N[L].x - 0.25, 2.4, N[L].z + 0.1); paintM(); B1.dirty(); B2.dirty();
  }
  const P0 = [0, 0.75, 0.6], pp = (i) => i < 0 ? P0 : [N[i].x - 0.1, 1.0, N[i].z + 0.2];
  function paintM() { let k = 0; for (const m of S.M) { if (k >= 90) break; const a = pp(m.f), b = pp(m.t), f = clamp((S.t - m.s) / Math.max(1e-6, m.a - m.s), 0, 1), g = m.x ? Math.min(f, 0.5) : f, dr = m.x && f > 0.5 ? (f - 0.5) * 2 : 0, big = m.k === "cl" || m.k === "cr" || (m.k === "ae" && m.e.length), s = (big ? 0.26 : 0.16) * (1 - dr * 0.8); pkt.set(k, lerp(a[0], b[0], g), lerp(a[1], b[1], g) + Math.sin(Math.PI * g) * 0.7 - dr * 0.9, lerp(a[2], b[2], g), s, s * 0.8, s); pkt.color(k, m.x && f > 0.5 ? "#ef4444" : m.k === "ae" && m.e.length ? "#fb923c" : KC[m.k]); k++; } for (; k < 90; k++) pkt.hide(k); }

  function events() {
    for (const o of S.out.splice(0)) {
      if (o.e === "cand") { cand++; const bad = X.p.eto < 4 * X.p.lat; if (cand >= (bad ? 6 : 12)) { if (bad) X.step(5); X.result(`<b>Удирдагч тогтохгүй байна</b> (${cand} дараалсан нэр дэвшилт). ${bad ? `Сонгуулийн хугацаа ${nfi(X.p.eto)} мс нь саналын эргэлт 2L = ${nfi(2 * X.p.lat)} мс-тэй ойролцоо эсвэл бага: санал ирэхээс өмнө шинэ сонгууль эхэлж байна.` : `Амьд, холбогдсон сервер ${S.nodes.filter((q, i) => q.u && !S.pt[i]).length} — олонх ${rfQ(S.n)} бүрдэхгүй эсвэл алдагдал их байна.`} Raft-ийн шаардлага: сүлжээний хугацаа ≪ сонгуулийн хугацаа ≪ гэмтэл хоорондын хугацаа.`); } }
      else if (o.e === "lead") { cand = 0; st.el++; X.row([o.t, "Удирдагч сонгогдов", o.T, "S" + (o.i + 1), Math.round(o.d)]); X.plot(1, o.t, Math.round(o.d)); if (o.T > 1 && st.kl) X.step(2); else if (!S.pt.some((v) => v)) X.step(0); X.result(`<b>S${o.i + 1}</b> term ${o.T}-д ${rfQ(S.n)}-аас доошгүй санал авч удирдагч боллоо — ${st.el > 1 ? "үйлчилгээ зогссон" : "эхлэлээс"} ${nfi(o.d)} мс. Term бүрд хамгийн ихдээ нэг удирдагч байна, учир нь сервер term бүрд нэг л санал өгдөг.`); }
      else if (o.e === "ack") { X.row([o.t, `Бичилт ${o.c} батлагдав`, o.T, "S" + (o.i + 1), Math.round(o.d)]); X.plot(0, o.t, Math.round(o.d)); X.step(1); const ok = o.d <= 4 * X.p.lat + 1; X.result(`Бичилт <b>${o.c}</b> баталгаажлаа: харилцагчид <b>${nfi(o.d)} мс</b>, удирдагч дээр commit ${nfi(o.d2)} мс.<br>Онол 4L = ${nfi(4 * X.p.lat)} мс: <b>${ok ? "таарлаа" : "хэтэрлээ"}</b>${ok ? "" : " — пакет алдагдсан тул дараагийн heartbeat-ээр дахин илгээжээ"}. Дагагчдын олонх бичсэн л бол хамгийн удаан серверийг хүлээхгүй.`); }
      else if (o.e === "cut") { X.row([o.t, `S${o.i + 1}: батлагдаагүй ${o.n} бичлэг устав`, S.nodes[o.i].T, rfLeader(S) < 0 ? "—" : "S" + (rfLeader(S) + 1), "—"]); X.step(4); X.result(`Сүлжээ нийлэхэд <b>S${o.i + 1}</b>-ийн commit хийгдээгүй ${o.n} бичлэг шинэ удирдагчийн бүртгэлээр солигдлоо. Олонхын баталгаагүй бичилтийг харилцагчид «амжилттай» гэж хариулаагүй тул өгөгдөл алдагдаагүй: аюулгүй байдал <b>${rfSafe(S) ? "хадгалагдсан" : "зөрчигдсөн"}</b>.`); }
    }
    for (const p of S.pend.slice()) if (S.t - p.s > 2000) { S.pend.splice(S.pend.indexOf(p), 1); X.row([Math.round(S.t), `Бичилт ${p.c}: хугацаа хэтрэв`, "—", "—", 2000]); X.result(`Бичилт <b>${p.c}</b> 2000 мс-д батлагдсангүй. ${S.pt.some((v) => v) ? "Цөөнхийн талд үлдсэн удирдагч олонхын баталгаа авч чадахгүй: Raft нь CAP-ийн <b>CP</b> сонголт — тасралтын үед хүртээмжээс илүү нийцлийг хадгална." : "Удирдагч байхгүй эсвэл олонх бүрдэхгүй байна."}`); if (S.pt.some((v) => v)) X.step(3); }
  }
  function write(i) { if (S.nodes.some((q) => q.L.length >= 30)) { X.note("Бүртгэл 30 бичлэгт хүрлээ — «Шинэ кластер» дарна", true); return; } const c = "x" + (++S.cmd % 100); if (i < 0) { X.note("Удирдагч алга — хүсэлт хүлээгдэж байна", true); X.result(`Удирдагчгүй үед бичилт хүлээн авахгүй: амьд сервер ${S.nodes.filter((q) => q.u).length}, шаардлагатай олонх ${rfQ(S.n)}.`); return; } S.pend.push({ c, s: S.t, ap: S.t, d: 0, ok: 0 }); if (S.pend.length > 8) S.pend.shift(); rfSend(S, cfg(), { k: "cl", f: -1, t: i, T: 0, c }); if (!st.run) setRun(1); }
  function toggle(i) { if (i >= S.n) return; const q = S.nodes[i]; q.u = q.u ? 0 : 1; if (!q.u) { if (q.r === 2) { S.lost = 1; S.lostAt = S.t; st.kl = 1; } q.r = 0; q.c = 0; q.vt = []; rfLog(S, `S${i + 1} унтарлаа`); S.M = S.M.filter((m) => m.f !== i); } else { q.tm = S.t + X.p.eto * (1 + rfRnd(S)); rfLog(S, `S${i + 1} сэргэв — бүртгэлээ дискнээс уншлаа`); } paint(); X.sync(); }
  function setRun(v) { st.run = v; X.act("run", { n: v ? "Түр зогсоох" : S.t > 0 ? "Үргэлжлүүлэх" : "Эхлүүлэх", icon: v ? "pause" : "play" }); }
  function reset() { S = rfNew(Math.round(+X.p.n), seed0(), cfg()); st.el = 0; st.kl = 0; cand = 0; place(); setRun(0); X.act("part", { n: "Сүлжээ таслах", on: false }); X.result(null); X.plotClear(); lE.show(false); paint(); } let lastN = null; const g = gate(12);
  return {
    title: "Тархмал систем: Raft зөвшилцөл",
    goal: "Сервер унах, сүлжээ тасрах үед ч бүх хуулбар <b>ижил бүртгэлтэй</b> үлдэхийг Raft протоколоор шалгаж, удирдагч сонгох ба бичилт батлах хугацааг хэмжих.",
    theory: "<p><b>Raft</b> (Ongaro, Ousterhout, 2014): удирдагч сонгох + бүртгэл хуулбарлах. Хугацаа <b>term</b> гэсэн дугаарт хуваагдаж, term бүрд ихдээ нэг удирдагч байна.</p><p><b>Олонх</b> (quorum) Q = ⌊n/2⌋ + 1; тэсвэрлэх гэмтэл f = ⌊(n − 1)/2⌋. Дурын хоёр олонх дор хаяж нэг нийтлэг сервертэй.</p><p><b>Сонгууль</b>: heartbeat ирэхгүй [T, 2T] санамсаргүй хугацаа өнгөрвөл нэр дэвшинэ. Бүртгэл нь хоцрогдсон нэр дэвшигчид санал өгөхгүй.</p><p><b>Хуулбарлалт</b>: AppendEntries нь өмнөх бичлэгийн (индекс, term)-ийг шалгана; таарахгүй бол дагагчийн зөрүүтэй сүүлийг устгаж нөхнө. Өөрийн term-ийн бичлэг олонхид хүрмэгц commit болно.</p><p>Бичилтийн хариу: 4L (харилцагч → удирдагч → дагагч → удирдагч → харилцагч), L — нэг чиглэлийн хоцролт.</p><p><b>CAP</b>: сүлжээ тасрахад (P) нийцэл (C) эсвэл хүртээмж (A)-ийн нэгийг сонгоно. Raft — CP.</p>",
    steps: ["«Эхлүүлэх» дарж анхны сонгуулийг ажиглан удирдагч, term, хугацааг бүртгэнэ.", "«Бичих» дарж батлагдсан хугацааг 4L-тэй тулгана.", "Удирдагчийг унтрааж шинэ удирдагч хэдэн мс-д гарахыг хэмжинэ.", "«Сүлжээ таслах» — удирдагч цөөнхөд үлдэнэ; хоёр талд нь бичиж аль нь батлагдахыг шалгана.", "Сүлжээг нийлүүлээд дахин бичиж, цөөнхийн батлагдаагүй бичлэг хэрхэн солигдсоныг ажиглана.", "Сонгуулийн хугацааг 2L-ээс бага болгож сонгууль яагаад дуусахгүйг оношилно."],
    kit: ["3–7 серверийн кластер", "Сонгуулийн таймер, удирдагчийн титэм", "Бүртгэлийн блокууд (term-ийн өнгөтэй)", "Харилцагчийн компьютер", "Сүлжээний хоцролт, алдагдлын тохируулга"],
    params: [
      { k: "n", n: "Серверийн тоо n", opts: [["3", "3 — 1 гэмтэл тэсвэрлэнэ"], ["5", "5 — 2 гэмтэл тэсвэрлэнэ"], ["7", "7 — 3 гэмтэл тэсвэрлэнэ"]], v: "5" }, { k: "lat", n: "Нэг чиглэлийн хоцролт L", u: "мс", min: 5, max: 100, step: 5, v: 20 }, { k: "loss", n: "Пакет алдагдал", u: "%", min: 0, max: 40, step: 5, v: 0 },
      { k: "eto", n: "Сонгуулийн хугацаа T (T…2T)", u: "мс", min: 20, max: 600, step: 10, v: 150 }, { k: "hb", n: "Heartbeat завсар", u: "мс", min: 20, max: 200, step: 10, v: 50 }, { k: "rate", n: "Хурд", u: "мс/с", min: 20, max: 600, step: 10, v: 100 }],
    actions: [{ k: "run", n: "Эхлүүлэх", icon: "play", pri: true }, { k: "wr", n: "Бичих", icon: "plus" }, { k: "kill", n: "Удирдагчийг унтраах", icon: "bolt" }, { k: "heal", n: "Серверүүдийг сэргээх", icon: "check" }, { k: "part", n: "Сүлжээ таслах", icon: "x" }, { k: "wro", n: "Цөөнхийн удирдагч руу бичих", icon: "plus" }, { k: "new", n: "Шинэ кластер", icon: "reset" }],
    chart: { x: "Загварын хугацаа, мс", y: "Хугацаа, мс", type: "scatter", series: [{ n: "бичилт", c: "#f97316" }, { n: "сонгууль", c: "#7c3aed" }] }, cols: ["t, мс", "Үйл явдал", "Term", "Удирдагч", "Хугацаа, мс"],
    view: wideView(K, { t: 2.6, h: 7.7 }), reset() { lastN = X.p.n; reset(); }, onParam(k, v) { if (k === "n" && v !== lastN) { lastN = v; reset(); } else if (k !== "rate" && k !== "n" && S.t === 0) S.nodes.forEach((q) => { q.tm = X.p.eto * (1 + rfRnd(S)); }); },
    onAction(k) {
      if (k === "run") setRun(st.run ? 0 : 1); else if (k === "wr") write(rfLeader(S, S.pt.some((v) => v) ? 0 : null)); else if (k === "kill") { const L = rfLeader(S); if (L < 0) X.note("Одоогоор удирдагч алга", true); else { toggle(L); if (!st.run) setRun(1); } } else if (k === "heal") { S.nodes.forEach((q, i) => { if (!q.u) toggle(i); }); }
      else if (k === "part") { const on = S.pt.some((v) => v); if (on) { S.pt.fill(0); if (rfLeader(S) >= 0) S.lost = 0; rfLog(S, "Сүлжээ нийлэв"); } else { const L = Math.max(0, rfLeader(S)), m = S.n - rfQ(S.n); for (let j = 0; j < m; j++) S.pt[(L + j) % S.n] = 1; if (!S.lost) { S.lost = 1; S.lostAt = S.t; } rfLog(S, `Сүлжээ тасарлаа: ${S.pt.map((v, i) => v ? "S" + (i + 1) : "").filter(Boolean).join(", ")} тусгаарлагдав`); } X.act("part", { n: on ? "Сүлжээ таслах" : "Сүлжээ нийлүүлэх", on: !on }); paint(); }
      else if (k === "wro") { const L = S.pt.some((v) => v) ? rfLeader(S, 1) : -1; if (L < 0) X.note("Цөөнхийн талд удирдагч алга — эхлээд сүлжээг таслана", true); else write(L); } else reset();
    },
    tick(dt) { if (!st.run) return; rfRun(S, cfg(), S.t + dt * X.p.rate); events(); paintM(); const L = rfLeader(S), up = S.nodes.filter((q) => q.u).length; if (g(dt)) { paint(); const p = S.pt.some((v) => v); lE.set(L < 0 ? (up < rfQ(S.n) ? "Олонх бүрдэхгүй — бичилт зогссон" : "Удирдагч сонгож байна…") : p ? "Сүлжээ хоёр хуваагдсан" : ""); lE.show(L < 0 || p).hot(L < 0); } },
    busy: () => !!st.run,
    read() { const L = rfLeader(S), c = Math.max(...S.nodes.map((q) => q.c)); return [["Хугацаа", nfi(S.t), "мс"], ["Удирдагч", L < 0 ? "алга" : "S" + (L + 1)], ["Term", nfi(Math.max(...S.nodes.map((q) => q.T)))], ["Commit индекс", nfi(c)], ["Олонх", `${rfQ(S.n)} / ${S.n}`], ["Мессеж", nfi(S.msg)], ["Нийцэл", rfSafe(S) ? "зөрчилгүй" : "ЗӨРЧИЛТЭЙ"]]; },
    snap: () => pack({ run: st.run, el: st.el, kl: st.kl || 0, S: { ...S, out: [] } }),
    load(s) { if (!s?.S?.nodes) return; S = pack(s.S); S.out = []; st.el = s.el || 0; st.kl = s.kl || 0; lastN = X.p.n; cand = 0; place(); setRun(s.run ? 1 : 0); const p = S.pt.some((v) => v); X.act("part", { n: p ? "Сүлжээ нийлүүлэх" : "Сүлжээ таслах", on: p }); paint(); },
  };
};

KIT.engine("cs", M);
})();
