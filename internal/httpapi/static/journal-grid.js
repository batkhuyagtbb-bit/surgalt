/* Ухаалаг журналын хүснэгтийн туслах сан (window.SGGrid) — studio.js журнал нээхэд ачаална (lab.js шиг хойшлуулж).
   Цэвэр функцүүд (тоо задлах, TSV, статистик, тэгш өнцөгт, буцаах стек) нь DOM-гүй тул node дээр шалгагдана
   (tools/jgrid_selftest.js). create() — идэвхтэй нүд, сонголт, гарын шилжилтийн удирдлага (DOM-д зөвхөн класс, tabindex тавина). */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SGGrid = api;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";

  // "85,5" | "85.5" | "85 %" | "1 234,5" (NBSP, нарийн зай) → тоо; тоо биш бол null.
  const parseNum = (raw) => {
    if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
    let s = String(raw ?? "").replace(/[\s    ]+/g, "");
    if (s.endsWith("%")) s = s.slice(0, -1);
    s = s.replace(/−/g, "-");
    if (s.includes(",") && s.includes(".")) s = s.replace(/,/g, ""); // 1,234.5
    else s = s.replace(",", ".");
    if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  };

  // Тоог илүү тэггүйгээр, d хүртэлх орноор (56.3, 70, 0.25).
  const fmtNum = (n, d = 2) => {
    if (n == null || !Number.isFinite(+n)) return "";
    const p = Math.pow(10, d), x = Math.round((+n + Number.EPSILON * Math.sign(+n)) * p) / p;
    return String(Object.is(x, -0) ? 0 : x);
  };

  // Томьёо болж ажиллахаас сэргийлнэ: = + - @ | таб, CR (ба бүтэн өргөний ＝ ＋ － ＠)-ээр эхэлсэн текстийн өмнө ' залгана
  // (тоонд хамаарахгүй).
  const FORMULA = /^[=+\-@\t\r|＝＋－＠]/;
  const guard = (v) => {
    if (typeof v === "number") return v;
    const s = String(v ?? "");
    return FORMULA.test(s) ? "'" + s : s;
  };

  const tsvCell = (v) => {
    if (typeof v === "number") return Number.isFinite(v) ? String(v) : "";
    const s = guard(v);
    return /["\t\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  // Мөрүүдийг (массивын массив) TSV болгоно: тоо — түүхий, текст — томьёоны хамгаалалттай, шаардлагатай бол хашилттай.
  const toTSV = (rows) => rows.map((r) => r.map(tsvCell).join("\t")).join("\n");

  // TSV (Excel, Sheets-ээс хуулсан) → мөрүүд. Хашилт ("" — хашилт), нүдэн доторх мөр шилжилт, CRLF, төгсгөлийн шинэ мөр.
  const parseTSV = (text) => {
    const s = String(text ?? ""), rows = [];
    let row = [], cell = "", i = 0, q = false, any = false;
    const endCell = () => { row.push(cell); cell = ""; };
    const endRow = () => { endCell(); rows.push(row); row = []; any = false; };
    while (i < s.length) {
      const ch = s[i];
      if (q) {
        if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i += 2; continue; } q = false; i++; continue; }
        cell += ch; i++; continue;
      }
      if (ch === '"' && cell === "") { q = true; any = true; i++; continue; }
      if (ch === "\t") { endCell(); any = true; i++; continue; }
      if (ch === "\r") { if (s[i + 1] === "\n") i++; endRow(); i++; continue; }
      if (ch === "\n") { endRow(); i++; continue; }
      cell += ch; any = true; i++;
    }
    if (any || cell !== "" || row.length) endRow();
    return rows;
  };

  const escHTML = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // text/html хувилбар (Excel, Word руу буулгахад хүснэгт хэвээр).
  const toHTML = (rows) => "<table>" + rows.map((r) => "<tr>" + r.map((v) => "<td>" + escHTML(typeof v === "number" ? v : guard(v)) + "</td>").join("") + "</tr>").join("") + "</table>";

  // Тоон утгуудын статистик (null, тоо биш утгыг алгасна). med — доод медиан (сервертэй адил).
  const stats = (values) => {
    const v = [];
    for (const x of values) if (typeof x === "number" && Number.isFinite(x)) v.push(x);
    if (!v.length) return { n: 0, sum: 0, avg: null, med: null, min: null, max: null };
    v.sort((a, b) => a - b);
    const sum = v.reduce((a, b) => a + b, 0);
    return { n: v.length, sum, avg: sum / v.length, med: v[Math.ceil(v.length / 2) - 1], min: v[0], max: v[v.length - 1] };
  };

  // Хоёр булангаар (түлхүүрээр) тодорхойлсон тэгш өнцөгт: индекс ба түлхүүрүүд. Түлхүүр олдохгүй бол null.
  const rect = (a, b, rowKeys, colKeys) => {
    if (!a || !b) return null;
    const ra = rowKeys.indexOf(a.r), rb = rowKeys.indexOf(b.r), ca = colKeys.indexOf(a.c), cb = colKeys.indexOf(b.c);
    if (ra < 0 || rb < 0 || ca < 0 || cb < 0) return null;
    const r0 = Math.min(ra, rb), r1 = Math.max(ra, rb), c0 = Math.min(ca, cb), c1 = Math.max(ca, cb);
    return { r0, r1, c0, c1, rows: rowKeys.slice(r0, r1 + 1), cols: colKeys.slice(c0, c1 + 1), count: (r1 - r0 + 1) * (c1 - c0 + 1) };
  };

  // Буцаах/дахих стек: {cells:[{uid,col,before,after}]} — хамгийн ихдээ limit бичлэг.
  const createUndo = (limit = 100) => {
    let done = [], redo = [];
    return {
      push(e) { if (!e || !e.cells || !e.cells.length) return; done.push(e); if (done.length > limit) done.shift(); redo = []; },
      undo() { const e = done.pop(); if (e) redo.push(e); return e || null; },
      redo() { const e = redo.pop(); if (e) done.push(e); return e || null; },
      canUndo: () => done.length > 0,
      canRedo: () => redo.length > 0,
      size: () => done.length,
      clear() { done = []; redo = []; },
    };
  };

  /* Идэвхтэй нүд ба сонголт. opts:
       rows() → мөрийн түлхүүрүүд (uid), cols() → баганын түлхүүрүүд (дэлгэцийн дарааллаар),
       row(uid) → <tr> (нүднүүд нь cols()-ийн дарааллаар хүүхдүүд), wrap() → гүйлгэдэг контейнер,
       head(col) → толгойн <th> (загалмайн тодруулгад), filled(uid, col) → утгатай эсэх (Ctrl+сум), onChange(sel).
     Зөвхөн идэвхтэй нүд tabindex=0 (roving); сонголтыг .sel классаар будна (innerHTML-гүй). */
  const create = (opts) => {
    let act = null, p = null, q = null; // act — идэвхтэй нүд; p, q — сонголтын хоёр булан
    let painted = [], actEl = null, entryEl = null, hx = [];
    const rows = () => opts.rows(), cols = () => opts.cols();
    const cellEl = (r, c) => { const tr = opts.row ? opts.row(r) : null, i = cols().indexOf(c); return tr && i >= 0 ? tr.children[i] || null : null; };
    const sel = () => (act ? rect(p || act, q || act, rows(), cols()) : null);
    const multi = () => { const s = sel(); return !!s && s.count > 1; };

    const scrollTo = (el) => {
      const w = opts.wrap && opts.wrap(); if (!w || !el || !el.getBoundingClientRect) return;
      const wr = w.getBoundingClientRect(), er = el.getBoundingClientRect(), tr = el.parentElement;
      const hd = w.querySelector("thead"), ft = w.querySelector("tfoot");
      const top = wr.top + (hd ? hd.offsetHeight : 0), bottom = wr.top + w.clientHeight - (ft ? ft.offsetHeight : 0);
      let left = wr.left, right = wr.left + w.clientWidth;
      if (tr) for (const x of tr.children) { // наалддаг баганууд (нэр — зүүн, «Нэгдсэн» — баруун) нүдийг халхлахгүй
        if (x === el) continue;
        const pos = getComputedStyle(x).position;
        if (pos !== "sticky") continue;
        if (x.classList.contains("jr-fin")) right -= x.offsetWidth; else left += x.offsetWidth;
      }
      if (getComputedStyle(el).position !== "sticky") {
        if (er.left < left) w.scrollLeft -= left - er.left; else if (er.right > right) w.scrollLeft += er.right - right;
      }
      if (er.top < top) w.scrollTop -= top - er.top; else if (er.bottom > bottom) w.scrollTop += er.bottom - bottom;
    };

    const paint = () => {
      for (const el of painted) el.classList.remove("sel");
      for (const el of hx) el.classList.remove("jr-hx");
      painted = []; hx = [];
      if (actEl) { actEl.classList.remove("jr-act"); actEl.tabIndex = -1; actEl = null; }
      if (entryEl) { entryEl.tabIndex = -1; entryEl = null; }
      const R = rows(), C = cols();
      if (act && (R.indexOf(act.r) < 0 || C.indexOf(act.c) < 0)) act = p = q = null;
      if (!act) { // гарнаас орох цэг: эхний мөрийн эхний нүд
        const tr = R.length && opts.row ? opts.row(R[0]) : null;
        if (tr && tr.children[0]) { entryEl = tr.children[0]; entryEl.tabIndex = 0; }
        return;
      }
      const s = sel();
      if (s && s.count > 1 && opts.row) {
        for (let i = s.r0; i <= s.r1; i++) { const tr = opts.row(R[i]); if (!tr) continue; for (let j = s.c0; j <= s.c1; j++) { const el = tr.children[j]; if (el) { el.classList.add("sel"); painted.push(el); } } }
      }
      actEl = cellEl(act.r, act.c);
      if (actEl) { actEl.classList.add("jr-act"); actEl.tabIndex = 0; }
      const h = opts.head ? opts.head(act.c) : null, tr = opts.row ? opts.row(act.r) : null;
      if (h) { h.classList.add("jr-hx"); hx.push(h); }
      if (tr && tr.children[0] && tr.children[0] !== actEl) { tr.children[0].classList.add("jr-hx"); hx.push(tr.children[0]); }
    };
    const changed = (scrollEl) => { paint(); if (scrollEl) scrollTo(scrollEl); if (opts.onChange) opts.onChange(sel()); };
    const focus = () => { if (actEl && actEl.focus) actEl.focus({ preventScroll: true }); };

    const setActive = (r, c, o = {}) => {
      if (rows().indexOf(r) < 0 || cols().indexOf(c) < 0) return false;
      if (o.extend && act) { p = act; q = { r, c }; changed(o.scroll === false ? null : cellEl(r, c)); if (o.focus !== false) focus(); return true; }
      act = { r, c }; p = q = null;
      changed(o.scroll === false ? null : cellEl(r, c));
      if (o.focus !== false) focus();
      return true;
    };
    // Ctrl+сум: өгөгдлийн захад үсрэнэ (Excel шиг) — дараагийн нүд хоосон бол дараагийн утгатай нүд, эс бөгөөс үргэлжилсэн утгын төгсгөл.
    const jumpIdx = (ri, ci, dr, dc) => {
      const R = rows(), C = cols(), ok = (i, j) => i >= 0 && j >= 0 && i < R.length && j < C.length;
      const f = (i, j) => (opts.filled ? !!opts.filled(R[i], C[j]) : false);
      let i = ri + dr, j = ci + dc;
      if (!ok(i, j)) return [ri, ci];
      if (f(ri, ci) && f(i, j)) { while (ok(i + dr, j + dc) && f(i + dr, j + dc)) { i += dr; j += dc; } return [i, j]; }
      while (ok(i, j) && !f(i, j)) { i += dr; j += dc; }
      if (!ok(i, j)) { i -= dr; j -= dc; }
      return [i, j];
    };
    const go = (ri, ci, extend) => {
      const R = rows(), C = cols();
      ri = Math.max(0, Math.min(R.length - 1, ri)); ci = Math.max(0, Math.min(C.length - 1, ci));
      return setActive(R[ri], C[ci], { extend });
    };
    const from = (extend) => { const R = rows(), C = cols(), o = extend && q ? q : act; return o ? [R.indexOf(o.r), C.indexOf(o.c)] : null; };
    const move = (dr, dc, o = {}) => {
      const at = from(o.extend); if (!at || at[0] < 0 || at[1] < 0) return false;
      const R = rows(), C = cols();
      let [ri, ci] = o.jump ? jumpIdx(at[0], at[1], dr, dc) : [at[0] + dr, at[1] + dc];
      if (ri < 0 || ci < 0 || ri >= R.length || ci >= C.length) return false;
      if (ri === at[0] && ci === at[1]) return false;
      return go(ri, ci, o.extend);
    };
    const edge = (where, extend) => {
      const at = from(extend); if (!at) return false;
      const R = rows(), C = cols();
      if (where === "rowStart") return go(at[0], 0, extend);
      if (where === "rowEnd") return go(at[0], C.length - 1, extend);
      if (where === "first") return go(0, 0, extend);
      return go(R.length - 1, C.length - 1, extend);
    };
    const page = (dir, extend) => {
      const at = from(extend); if (!at) return false;
      const w = opts.wrap && opts.wrap(), el = actEl, h = el && el.offsetHeight ? el.offsetHeight : 38;
      const n = Math.max(1, Math.floor(((w ? w.clientHeight : 380) - 80) / h));
      return go(at[0] + dir * n, at[1], extend);
    };
    const span = (pp, qq) => { p = pp; q = qq; changed(null); };
    return {
      active: () => act, isActive: (r, c) => !!act && act.r === r && act.c === c,
      sel, multi, cell: cellEl, setActive, move, edge, page, paint, focus, scrollTo,
      extendTo: (r, c, o = {}) => setActive(r, c, { ...o, extend: true }),
      selectRow() { if (!act) return; const C = cols(); span({ r: act.r, c: C[0] }, { r: act.r, c: C[C.length - 1] }); },
      selectCol() { if (!act) return; const R = rows(); span({ r: R[0], c: act.c }, { r: R[R.length - 1], c: act.c }); },
      selectAll() { const R = rows(), C = cols(); if (!R.length || !C.length) return; if (!act) act = { r: R[0], c: C[0] }; span({ r: R[0], c: C[0] }, { r: R[R.length - 1], c: C[C.length - 1] }); },
      collapse() { if (!act) return false; const was = multi(); p = q = null; changed(null); return was; },
      clear() { act = p = q = null; changed(null); },
    };
  };

  /* ---- Платформын хэмжүүр (measure.go): журналын «Хэмжүүр» баганын цэвэр туслахууд ---- */
  // Өнгөний ангилал — журналын 70 / 40 босго: ok ≥ 70, part 40–69, bad < 40; утгагүй бол "".
  const band = (v) => (typeof v !== "number" || !Number.isFinite(v) ? "" : v >= 70 ? "ok" : v >= 40 ? "part" : "bad");
  const COLLAB_PARTS = ["Оролцоо", "Хувь нэмэр", "Харилцаа", "Найзуудын үнэлгээ", "Үнэлэгчийн хариуцлага"];
  const DIMS8 = ["Идэвх", "Анхаарал", "Ойлголт", "Хэрэглээ", "Үр дүн", "Өөрийн зохицуулалт", "Эргэцүүлэл", "Хамтын ажиллагаа"];
  // metrics.collab["<uid>"] = [P, C, I, R, E, confidence, raters, provisional] → «Оролцоо 71 · … · Найзуудын үнэлгээ 80 (4 үнэлэгч) · … ·
  // найдвартай байдал 86%». −1 хэсэг — «—» (тиймээс «— —» давхардахгүйн тулд «·»-аар залгана). Урьдчилсан бол төгсгөлд тайлбар.
  const collabTip = (c) => {
    if (!Array.isArray(c) || c.length < 7) return "";
    const parts = COLLAB_PARTS.map((t, i) => `${t} ${c[i] >= 0 ? c[i] : "—"}${i === 3 && c[i] >= 0 && c[6] > 0 ? ` (${c[6]} үнэлэгч)` : ""}`).join(" · ");
    return `${parts} · найдвартай байдал ${+c[5] || 0}%` + (c[7] === 1 ? " · урьдчилсан (7 хоногоос бага) — нийт дүнд тооцогдохгүй" : "");
  };
  // Суралцахуйн оноогийн задаргаа: 8 хэмжүүр (катологийн дарааллаар — vals[2..8], хамтын ажиллагаа vals[1]).
  const dimsOf = (vals) => (Array.isArray(vals) ? [2, 3, 4, 5, 6, 7, 8, 1].map((i) => (typeof vals[i] === "number" ? vals[i] : null)) : []);
  const dimsTip = (dims) => (Array.isArray(dims) && dims.length ? DIMS8.map((t, i) => `${t} ${dims[i] == null || dims[i] < 0 ? "—" : dims[i]}`).join(" · ") : "");

  return { parseNum, fmtNum, guard, toTSV, parseTSV, toHTML, stats, rect, createUndo, create, band, collabTip, dimsOf, dimsTip };
});
