/* surgalt.mn — лабораторийн хөдөлгүүр «gurx»: хотын газарзүй — хотын дэд бүтэц, орчин, тогтвортой хөгжил (5 горим, SGGeoKit). Хот бүр зохиомол (seed).
   roadacc — гудамжны сүлжээний хэлбэр (тор, органик, мухар гудамжтай хотхон, цацраг-цагираг): замын нягт, уулзварын нягт, холбогдсон зангилааны харьцаа (CNR),
             холбоос/зангилааны харьцаа, блокийн хэмжээ, гудамжаар явах зайн изохрон (pedshed), шууд байдлын индекс; мухар гудамжийг явган замаар холбох нөлөө.
   transit — нийтийн тээвэр: чиглэл, буудлын 400/800 м хамрах бүс (хүн амын %), интервал → хүлээх хугацаа, PTAL хүртээмжийн индекс, шилжин суултай хүрэх
             хугацааны изохрон, шаардлагатай автобусны тоо; хэрэглэгч шинэ чиглэл зурж үр дүнг харьцуулна.
   noise   — дуу чимээний зураглал: замын урсгал/хурд/хүнд тээвэр → LAeq (CRTN), шугаман (−3 дБ) ба цэгэн (−6 дБ / 2× зай) эх үүсвэр, барилга ба хамгаалах хананы
             хаалт (Маекава), 3D барилгын фасадын түвшин, 55/65 дБ-ээс дээш өртөх хүн ам, өдөр/шөнө.
   gplan   — ногоон бүсийн төлөвлөлт: хотыг тойрсон ногоон бүс, хамгийн бага эсэргүүцлийн ногоон коридор, экологийн холболт (PC, EC — Саура, Паскуаль-Хортал),
             талбайн ач холбогдол (dPC), нэг хүнд ногдох ногоон талбай, газрын зардал, хувилбарын харьцуулалт.
   sustain — тогтвортой хот: нягт ↔ тархмал хувилбар — газар, холимог ашиглалт (энтропи), 15 минутын хот, нийтийн тээврийн хамралт, хүний аялал (гравитацын загвар),
             тээвэр ба дулааны CO₂/хүн, дэд бүтцийн урт, ногоон талбай; үзүүлэлтийн самбар (радар) ба хувилбаруудын харьцуулалт.
   Хотын өгөгдөл (хүн ам, барилга, урсгал, зардал) — СУРГАЛТЫН утга; томьёо, лавлах босго (CRTN, Маекава, PTAL, ДЭМБ, LEED-ND, Эвинг) — эх сурвалжийнх. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, T3 = window.THREE;
const { clamp, nf, pack, seed0, rng } = KIT;
const { terrain, grid, gstats, costDist, edt, bil, legendBar, textFit, cmap, r2h } = GK;

/* ---------- нийтлэг ---------- */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const db = (e) => (e > 0 ? 10 * Math.log10(e) : NaN), en = (l) => 10 ** (l / 10);
const nfi = (v) => (Number.isFinite(+v) ? String(Math.round(+v)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") : "—");
const uniq = (a) => [...new Set(a)];
const arr = (v, n) => (Array.isArray(v) ? v.slice(-n) : []);
// хажуугийн самбарын жижиг тайлбар (overlay) — нарийн дэлгэцэнд 3D хэрэгслийн товчтой давхцахгүй өргөнтэй
const ovl = (X, K) => X.overlay({ title: "", w: K.small ? 172 : 300, h: K.small ? 76 : 58 });
function swatches(c, W, H, items, rows = 1) {
  const per = Math.ceil(items.length / rows), bw = (W - 16) / per, rh = (H - 4) / rows; c.font = FNT(11, 700); c.textAlign = "center"; c.textBaseline = "top";
  items.forEach(([t, col], q) => { const x = 8 + (q % per) * bw, y = 6 + Math.floor(q / per) * rh; c.fillStyle = col; c.fillRect(x + 2, y, bw - 4, 14);
    c.strokeStyle = "rgba(255,255,255,.35)"; c.strokeRect(x + 2.5, y + 0.5, bw - 5, 13); c.fillStyle = "#e2e8f0"; c.fillText(textFit(c, t, bw - 2), x + bw / 2, y + 18); });
}
function legendBox(ov, title, items, SM) { const c = ov.ctx; c.fillStyle = "#0b1020"; c.fillRect(0, 0, ov.W, ov.H); ov.title(title); swatches(c, ov.W, ov.H, items, SM && items.length > 4 ? 2 : 1); }
// хотын тавцан: бараг тэгш гадарга (seed) + газрын зургийн нөмрөг (канвас, x — м, y — м хойноос) — объект бүр T.g-ийн хүүхэд (локал координат)
function stage(X, K, G, o) {
  const NW = o.nw, cell = o.WM / (NW - 1), NH = Math.round(o.HM / cell) + 1, WM = o.WM, HM = (NH - 1) * cell;
  const CW = G.low ? 768 : 1280, CH = Math.round(CW * HM / WM), cv = document.createElement("canvas"); cv.width = CW; cv.height = CH;
  const S = { NW, NH, cell, WM, HM, cv, c: cv.getContext("2d"), CW, CH, k: CW / WM, T: null, g: null, ha: cell * cell / 1e4 };
  S.build = (seed) => {
    const t = terrain(seed, { n: NW, kind: o.kind || "plain", relief: o.relief, cell }), j0 = (NW - NH) >> 1, g = grid(NW, NH, 0, cell);
    g.a.set(t.a.subarray(j0 * NW, (j0 + NH) * NW)); S.g = g;
    if (!S.T) S.T = G.terrain(g, { size: 12, hx: o.hx || 3, at: o.at || [0, 0, 0.1], color: "elev", pick: o.pick && ((i, j) => o.pick(i * cell, j * cell)), tag: o.tag });
    else S.T.set(g, { rebase: true });
    return g;
  };
  S.x = (xm) => -S.T.W / 2 + S.T.W * xm / WM; S.z = (ym) => -S.T.D / 2 + S.T.D * ym / HM;
  S.y = (xm, ym) => S.T.yOf(bil(S.g, clamp(xm / cell, 0, NW - 1), clamp(ym / cell, 0, NH - 1)));
  S.w = (xm, ym, lift = 0) => S.T.c2w(clamp(xm / cell, 0, NW - 1), clamp(ym / cell, 0, NH - 1), lift);
  S.idx = (xm, ym) => clamp(Math.round(ym / cell), 0, NH - 1) * NW + clamp(Math.round(xm / cell), 0, NW - 1);
  S.flush = () => S.T.overlay(cv);
  // барилга: K.inst (суурь — газрын өндөр), list = [{x, y (төв, м), w, d, h (м), c}], hs — өндрийн масштаб (дм/м)
  S.blds = (n) => { const I = K.inst(K.boxGeo(), n, { parent: S.T.g, r: 0.78 }); let used = 0;
    return { I, put(list, hs) { const sH = S.T.sH; const m = Math.min(n, list.length);
      for (let i = 0; i < m; i++) { const b = list[i], y0 = Math.min(S.y(b.x, b.y), S.y(b.x - b.w / 2, b.y - b.d / 2), S.y(b.x + b.w / 2, b.y + b.d / 2)) - 0.01;
        I.set(i, S.x(b.x), y0, S.z(b.y), Math.max(0.01, b.w * sH), Math.max(0.01, b.h * hs), Math.max(0.01, b.d * sH), b.r || 0); I.color(i, b.c); }
      for (let i = m; i < used; i++) I.hide(i); used = m; } };
  };
  // тээврийн хэрэгсэл: K.inst хайрцаг, set(i, x, y (м), чиглэл (рад), урт, өргөн, өндөр (м), өнгө)
  S.cars = (n, hs) => { const I = K.inst(K.boxGeo(), n, { parent: S.T.g, r: 0.4 });
    return { I, set(i, x, y, a, l, w, h, c) { const sH = S.T.sH; I.set(i, S.x(x), S.y(x, y) + 0.004, S.z(y), l * sH, h * hs, w * sH, -a); if (c) I.color(i, c); }, hide: (i) => I.hide(i) };
  };
  return S;
}
// цэг ба хэрчим хоорондын зай (м)
const segD = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
// полилайныг d м тутамд дахин түүвэрлэх → [[x, y, s] …] (s — эхнээс хэмжсэн зай)
function resample(pl, d) {
  const out = []; let acc = 0, need = 0;
  for (let q = 1; q < pl.length; q++) { const [ax, ay] = pl[q - 1], [bx, by] = pl[q], L0 = Math.hypot(bx - ax, by - ay);
    while (need <= acc + L0 + 1e-6) { const t = L0 ? (need - acc) / L0 : 0; out.push([ax + (bx - ax) * t, ay + (by - ay) * t, need]); need += d; } acc += L0; }
  const last = pl[pl.length - 1]; if (!out.length || acc - out[out.length - 1][2] > d * 0.35) out.push([last[0], last[1], acc]); out.len = acc; return out;
}
// полилайны s зайн цэг ба чиглэл
function along(pl, s) {
  for (let q = 1; q < pl.length; q++) { const [ax, ay] = pl[q - 1], [bx, by] = pl[q], L0 = Math.hypot(bx - ax, by - ay); if (s <= L0 || q === pl.length - 1) { const t = L0 ? clamp(s / L0, 0, 1) : 0;
    return [ax + (bx - ax) * t, ay + (by - ay) * t, Math.atan2(by - ay, bx - ax)]; } s -= L0; }
  return [pl[0][0], pl[0][1], 0];
}
const plLen = (pl) => { let s = 0; for (let q = 1; q < pl.length; q++) s += Math.hypot(pl[q][0] - pl[q - 1][0], pl[q][1] - pl[q - 1][1]); return s; };
// шулуун (ойролцоо) регресс: [{x, y}] → {a, b} (y = a + b·x)
const fit = (P) => { const n = P.length; if (n < 2) return { a: NaN, b: NaN }; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [x, y] of P) { sx += x; sy += y; sxx += x * x; sxy += x * y; }
  const d = n * sxx - sx * sx; if (!d) return { a: NaN, b: NaN }; const b = (n * sxy - sx * sy) / d; return { a: (sy - b * sx) / n, b }; };

const M = {};

/* ======================= roadacc — гудамжны сүлжээ, холболт, хүртээмж ======================= */
M.roadacc = (X, K, B, G) => {
  const PN = { grid: "Тэгш өнцөгт тор", organic: "Органик (хуучин хот)", cul: "Мухар гудамжтай хотхон", radial: "Цацраг-цагираг" }, PK = Object.keys(PN);
  const PS = { grid: "Тор", organic: "Органик", cul: "Хотхон", radial: "Цацраг" }, BCOL = { grid: ["#b9c4d4", "#d8c3a5"], organic: ["#d9b98c", "#c79a6b"], cul: ["#f0d9b5", "#c96f4a"],
    radial: ["#c4b5fd", "#d8c3a5"] };
  const IB = [200, 400, 600, 800, 1000], IC = ["#1a9850", "#91cf60", "#fee08b", "#fc8d59", "#d73027"], BB = [1, 2, 4, 8], BKC = ["#c7e9c0", "#a1d99b", "#fdd0a2", "#fd8d3c", "#d94801"];
  const st = { seed: seed0(), probes: 0, log: [] };
  const P = X.p, SM = K.small, ov = ovl(X, K), lbl = X.label("", [0, 0, 0], { cls: "hot" });
  const S = stage(X, K, G, { WM: 1600, HM: 1000, nw: 129, relief: 8, hx: 3, tag: "Хотын хэсэг — дарж эхлэл цэг сонгоно", pick: (x, y) => {
    X.setParam("ox", clamp(Math.round(x / S.WM * 100), 2, 98)); X.setParam("oy", clamp(Math.round(y / S.HM * 100), 2, 98)); st.probes++; access(); paint(); X.step(1); } });
  const NW = S.NW, NH = S.NH, CELL = S.cell, AKM = S.WM * S.HM / 1e6;
  let net = null, E = [], MSK = null, BK = null, BKA = [], ND = null, LD = null, mk = null, bl = null, BL = [], cars = null, CS = [], adj = [], netKey = "", sm = {}, R2 = rng(7);

  // гудамжны граф (seed, хэлбэр): N = [{x, y, b (хилийн гарц)}], E = [[a, b, t (0 — гудамж, 2 — явган зам)]]
  function gen(seed, pat) {
    const R = rng((seed + PK.indexOf(pat) * 7919) >>> 0), W = S.WM, H = S.HM, N = [], E0 = [], seen = new Set();
    const nd = (x, y) => { x = clamp(x, 0, W); y = clamp(y, 0, H); N.push({ x, y, b: x <= 0.5 || y <= 0.5 || x >= W - 0.5 || y >= H - 0.5 ? 1 : 0 }); return N.length - 1; };
    const ed = (a, b, t = 0) => { if (a === b || a == null || b == null) return; const k = Math.min(a, b) + "|" + Math.max(a, b); if (seen.has(k)) return; seen.add(k); E0.push([a, b, t]); };
    const axis = (L0, s, jit) => { const v = [0]; let x = s * (0.55 + R() * 0.35); while (x < L0 - s * 0.45) { v.push(x); x += s * (1 + (R() - 0.5) * jit); } v.push(L0); return v; };
    const lattice = (xs, ys, jx, jy) => { const id = ys.map((y, r) => xs.map((x, c) => { const ix = c > 0 && c < xs.length - 1, iy = r > 0 && r < ys.length - 1;
      return nd(x + (ix ? (R() - 0.5) * jx : 0), y + (iy ? (R() - 0.5) * jy : 0)); }));
      for (let r = 0; r < ys.length; r++) for (let c = 0; c < xs.length; c++) { const br = r === 0 || r === ys.length - 1, bc = c === 0 || c === xs.length - 1;
        if (c + 1 < xs.length && !br) ed(id[r][c], id[r][c + 1]); if (r + 1 < ys.length && !bc) ed(id[r][c], id[r + 1][c]); }
      return id; };
    // гол замыг (a–b) хуваах; хоёр талын хороолол нэг цэгт холбогдоно (дахин дуудахад тэр зангилааг буцаана)
    const spl = new Map(), split = (a, b, x, y) => { const sk = Math.min(a, b) + "|" + Math.max(a, b); if (spl.has(sk)) return spl.get(sk);
      const q = E0.findIndex((e) => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a)); if (q < 0) return null; E0.splice(q, 1); seen.delete(sk);
      const m = nd(x, y); ed(a, m); ed(m, b); spl.set(sk, m); return m; };
    // холболтыг алдагдуулахгүйгээр frac хувь гудамжийг хасах (dead = мухар төгсгөл үүсгэж болно)
    const prune = (frac, dead) => {
      const conn = () => { const ad = N.map(() => []); let need = 0, s0 = -1; E0.forEach((e) => { if (e) { ad[e[0]].push(e[1]); ad[e[1]].push(e[0]); } });
        for (let n = 0; n < N.length; n++) if (ad[n].length) { need++; if (s0 < 0) s0 = n; } else if (N[n].had) return false;
        const vis = new Uint8Array(N.length), qq = [s0]; vis[s0] = 1; let got = 1; while (qq.length) { const u = qq.pop(); for (const v of ad[u]) if (!vis[v]) { vis[v] = 1; got++; qq.push(v); } } return got === need; };
      const deg = new Int16Array(N.length); E0.forEach(([a, b]) => { deg[a]++; deg[b]++; }); N.forEach((n, q) => { n.had = deg[q] > 0; });
      const ord = R.shuffle(E0.map((e, q) => q)), goal = Math.round(frac * E0.length); let rm = 0;
      for (const q of ord) { if (rm >= goal) break; const e = E0[q], [a, b] = e; if (N[a].b || N[b].b) continue; if (!dead && (deg[a] <= 2 || deg[b] <= 2)) continue; if (deg[a] <= 1 || deg[b] <= 1) continue;
        E0[q] = null; if (conn()) { rm++; deg[a]--; deg[b]--; } else E0[q] = e; }
      for (let q = E0.length - 1; q >= 0; q--) if (!E0[q]) E0.splice(q, 1);
    };
    if (pat === "grid") { lattice(axis(W, 100 + R() * 22, 0.12), axis(H, 90 + R() * 18, 0.12), 0, 0); prune(0.06, false); }
    else if (pat === "organic") { const id = lattice(axis(W, 84, 0.55), axis(H, 78, 0.55), 44, 40);
      for (let r = 1; r < id.length - 2; r++) for (let c = 1; c < id[0].length - 2; c++) if (R() < 0.1) ed(id[r][c], id[r + 1][c + 1]); prune(0.3, true); }
    else if (pat === "cul") {
      const xs = axis(W, 400 + R() * 60, 0.15), ys = axis(H, 330 + R() * 40, 0.15), id = lattice(xs, ys, 0, 0);
      for (let r = 0; r < ys.length - 1; r++) for (let c = 0; c < xs.length - 1; c++) {
        const x0 = xs[c], x1 = xs[c + 1], y0 = ys[r], y1 = ys[r + 1], left = c > 0, right = c + 1 < xs.length - 1; if (!left && !right) continue;
        const useL = left && (!right || R() < 0.5), ym = (y0 + y1) / 2 + (R() - 0.5) * 30, xe = useL ? x0 : x1, dir = useL ? 1 : -1;
        const ent = useL ? split(id[r][c], id[r + 1][c], x0, ym) : split(id[r][c + 1], id[r + 1][c + 1], x1, ym); if (ent == null) continue;
        const Ls = (x1 - x0) * (0.6 + R() * 0.2), n = Math.max(2, Math.round(Ls / 80)); let prev = ent;
        for (let q = 1; q <= n; q++) { const x = xe + dir * Ls * q / n, s = nd(x, ym + (R() - 0.5) * 8); ed(prev, s); prev = s;
          ed(s, nd(x + (R() - 0.5) * 10, ym - (ym - y0) * (0.5 + R() * 0.2))); if (R() < 0.85) ed(s, nd(x + (R() - 0.5) * 10, ym + (y1 - ym) * (0.5 + R() * 0.2))); }
        if (R() < 0.2 && (useL ? right : left)) { const ex = useL ? split(id[r][c + 1], id[r + 1][c + 1], x1, ym) : split(id[r][c], id[r + 1][c], x0, ym); ed(prev, ex); }
      }
    } else {
      const cx = W / 2 + (R() - 0.5) * 120, cy = H / 2 + (R() - 0.5) * 80, NR = 12, RR = [120, 250, 390, 540, 700], c0 = nd(cx, cy), rings = RR.map(() => []);
      for (let k = 0; k < NR; k++) { const a = k * Math.PI * 2 / NR + (R() - 0.5) * 0.14, ca = Math.cos(a), sa = Math.sin(a);
        const tx = ca > 1e-6 ? (W - cx) / ca : ca < -1e-6 ? -cx / ca : Infinity, ty = sa > 1e-6 ? (H - cy) / sa : sa < -1e-6 ? -cy / sa : Infinity, te = Math.min(tx, ty); let prev = c0;
        RR.forEach((r0, q) => { const r = r0 * (1 + (R() - 0.5) * 0.08); if (r < te - 25) { const n = nd(cx + ca * r, cy + sa * r); rings[q][k] = n; ed(prev, n); prev = n; } else rings[q][k] = null; });
        ed(prev, nd(cx + ca * te, cy + sa * te)); }
      rings.forEach((rg) => { for (let k = 0; k < NR; k++) { const a = rg[k], b = rg[(k + 1) % NR]; if (a != null && b != null) ed(a, b); } }); prune(0.05, false);
    }
    const deg = new Int16Array(N.length); E0.forEach(([a, b]) => { deg[a]++; deg[b]++; });
    const dead = R.shuffle(N.map((n, q) => q).filter((q) => !N[q].b && deg[q] === 1));
    return { N, E: E0, dead, pat };
  }
  // мухар төгсгөлийг ойрын (3-аас олон алхмын цаана) зангилаатай явган замаар холбох
  function paths(k) {
    const N = net.N, out = [], ad = N.map(() => []); net.E.forEach(([a, b]) => { ad[a].push(b); ad[b].push(a); });
    for (const d of net.dead) { if (out.length >= k) break; const near = new Set([d]); let fr = [d];
      for (let h = 0; h < 3; h++) { const nx = []; for (const u of fr) for (const v of ad[u]) if (!near.has(v)) { near.add(v); nx.push(v); } fr = nx; }
      let best = -1, bd = 175; N.forEach((q, n) => { if (q.b || near.has(n)) return; const e = Math.hypot(q.x - N[d].x, q.y - N[d].y); if (e < bd) { bd = e; best = n; } });
      if (best >= 0) out.push([d, best, 2]); }
    return out;
  }
  function metrics() {
    const N = net.N, deg = new Int16Array(N.length); E.forEach(([a, b]) => { deg[a]++; deg[b]++; }); let I = 0, I4 = 0, DE = 0, D2 = 0, Lr = 0, Lp = 0;
    N.forEach((n, q) => { if (n.b || !deg[q]) return; if (deg[q] >= 3) I++; if (deg[q] >= 4) I4++; if (deg[q] === 1) DE++; if (deg[q] === 2) D2++; });
    for (const [a, b, t] of E) { const l = Math.hypot(N[a].x - N[b].x, N[a].y - N[b].y); if (t === 2) Lp += l; else Lr += l; }
    Object.assign(sm, { deg, I, I4, DE, rd: Lr / 1000 / AKM, lp: Lp, id: I / AKM, cnr: I + DE ? I / (I + DE) : NaN, lnr: I + DE ? (E.length - D2) / (I + DE) : NaN, p4: I ? I4 / I * 100 : NaN });
  }
  function raster() {
    const m = new Uint8Array(NW * NH), N = net.N;
    for (const [a, b, t] of E) { const A = N[a], Bn = N[b], n = Math.max(1, Math.ceil(Math.hypot(Bn.x - A.x, Bn.y - A.y) / (CELL * 0.4)));
      for (let q = 0; q <= n; q++) { const k = S.idx(A.x + (Bn.x - A.x) * q / n, A.y + (Bn.y - A.y) * q / n); m[k] = m[k] === 1 || t !== 2 ? 1 : 2; } }
    MSK = m;
    // блок: гудамжгүй нүдний 4 холбоост бүрэлдэхүүн (хилд хүрсэнийг тооцохгүй)
    BK = new Int32Array(NW * NH).fill(-1); BKA = []; const qq = [];
    for (let s0 = 0; s0 < m.length; s0++) { if (m[s0] || BK[s0] >= 0) continue; const id = BKA.length; let n = 0, edge = false; BK[s0] = id; qq.push(s0);
      while (qq.length) { const u = qq.pop(), i = u % NW, j = (u / NW) | 0; n++; if (i === 0 || j === 0 || i === NW - 1 || j === NH - 1) edge = true;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= NW || jj >= NH) continue; const v = jj * NW + ii; if (!m[v] && BK[v] < 0) { BK[v] = id;
          qq.push(v); } } }
      BKA.push(edge ? NaN : n * S.ha); }
    const ins = BKA.filter((v) => v === v); sm.nblk = ins.length; sm.blk = ins.length ? ins.reduce((a, b) => a + b, 0) / ins.length : NaN;
  }
  function placeB() {
    const R = rng((st.seed ^ 0x51ed) + PK.indexOf(P.pat) * 31), D = edt(MSK, NW, NH, CELL).a, pat = P.pat, L0 = [];
    const dim = { grid: [20, 17, 12, 30], organic: [15, 13, 7, 13], cul: [12, 10, 5, 7], radial: [18, 15, 10, 26] }[pat];
    for (let j = 1; j < NH - 1; j += 2) for (let i = 1 + (j >> 1) % 2; i < NW - 1; i += 2) { const d = D[j * NW + i]; if (!(d >= 14 && d <= 40) || R() < 0.12) continue;
      L0.push({ x: i * CELL + (R() - 0.5) * 3, y: j * CELL + (R() - 0.5) * 3, w: dim[0] * (0.85 + R() * 0.3), d: dim[1] * (0.85 + R() * 0.3), h: dim[2] + R() * (dim[3] - dim[2]), c: BCOL[pat][R() < 0.5 ? 0 : 1] }); }
    BL = R.shuffle(L0).slice(0, 380); bl.put(BL, S.T.sH * 2.2);
  }
  function initCars() {
    const R = rng(st.seed ^ 0xca5), N = net.N; adj = N.map(() => []); net.E.forEach(([a, b], q) => { adj[a].push(q); adj[b].push(q); }); R2 = rng(st.seed ^ 0x77);
    CS = Array.from({ length: SM ? 10 : 18 }, () => { const e = Math.floor(R() * net.E.length);
      return { e, t: R(), d: R() < 0.5 ? 1 : -1, v: 9 + R() * 6, c: ["#dc2626", "#2563eb", "#f8fafc", "#facc15", "#0f172a"][Math.floor(R() * 5)] }; });
    for (let i = 0; i < 18; i++) cars.hide(i);
  }
  function access() {
    const ox = +P.ox / 100 * S.WM, oy = +P.oy / 100 * S.HM, thr = +P.thr, cg = grid(NW, NH, 0, CELL), i0 = Math.round(ox / CELL), j0 = Math.round(oy / CELL); let best = -1, bd = Infinity;
    for (let k = 0; k < cg.a.length; k++) if (MSK[k]) cg.a[k] = 1;
    for (let j = Math.max(0, j0 - 14); j <= Math.min(NH - 1, j0 + 14); j++) for (let i = Math.max(0, i0 - 14); i <= Math.min(NW - 1, i0 + 14); i++) { const k = j * NW + i; if (!MSK[k]) continue;
      const d = Math.hypot(i * CELL - ox, j * CELL - oy); if (d < bd) { bd = d; best = k; } }
    LD = new Float32Array(NW * NH).fill(NaN); sm.ped = NaN; sm.rdir = NaN; sm.reach = 0; sm.acc = bd;
    if (best >= 0) {
      // kit: costDist хүрэхгүй нүдэнд NaN биш 0 өгдөг (grid(…, NaN) дүүргэдэггүй) — эх үүсвэрээс бусад 0-ийг NaN болгоно
      ND = costDist(cg, [[best % NW, (best / NW) | 0]]); const nd = ND.a; for (let k = 0; k < nd.length; k++) nd[k] = cg.a[k] > 0 && (nd[k] > 0 || k === best) ? nd[k] + bd : NaN;
      for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const v = nd[j * NW + i]; if (v !== v) continue;
        for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= NW || jj >= NH || a * a + b * b > 5) continue;
          const k2 = jj * NW + ii, w = v + Math.hypot(a, b) * CELL; if (!(LD[k2] <= w)) LD[k2] = w; } }
      let nr = 0, nc = 0; const H1 = new Float64Array(26), H2 = new Float64Array(26);
      for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const k = j * NW + i, e = Math.hypot(i * CELL - ox, j * CELL - oy), v = LD[k]; if (e <= thr) nc++; if (v <= thr) nr++;
        const bi = Math.ceil(e / 50); if (bi < 26) H2[bi]++; if (v === v) { const bv = Math.ceil(v / 50); if (bv < 26) H1[bv]++; } }
      const cu = [], ci = []; let a1 = 0, a2 = 0; for (let b = 0; b < 26; b++) { a1 += H1[b]; a2 += H2[b]; cu.push([b * 50, +(a1 * S.ha).toFixed(2)]); ci.push([b * 50, +(a2 * S.ha).toFixed(2)]); }
      X.plotSet(0, cu); X.plotSet(1, ci); sm.ped = nc ? nr / nc * 100 : NaN; sm.reach = nr * S.ha;
      let s = 0, n = 0; for (const q of net.N) { if (q.b) continue; const e = Math.hypot(q.x - ox, q.y - oy); if (e < 250 || e > 1000) continue; const v = nd[S.idx(q.x, q.y)]; if (v === v) { s += v / e; n++; } }
      sm.rdir = n ? s / n : NaN;
    }
    S.T.place(mk, ox / CELL, oy / CELL); const w = S.w(ox, oy, 0.75); lbl.pos = [w.x, w.y, w.z]; lbl.set(`${thr} м: ${nf(sm.ped, 0)} % талбай`);
  }
  function paint() {
    const c = S.c, k = S.k, v = P.view, cs = CELL * k, N = net.N, ox = +P.ox / 100 * S.WM, oy = +P.oy / 100 * S.HM; c.fillStyle = "#ece6d6"; c.fillRect(0, 0, S.CW, S.CH);
    if (v === "iso" && LD) { for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const d = LD[j * NW + i]; if (!(d <= 1000)) continue; c.fillStyle = IC[IB.findIndex((b) => d <= b)];
      c.fillRect((i - 0.5) * cs, (j - 0.5) * cs, cs + 0.7, cs + 0.7); } }
    else if (v === "block") { for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const b = BK[j * NW + i]; if (b < 0) continue; const a = BKA[b];
      c.fillStyle = a === a ? BKC[BB.filter((t) => a > t).length] : "#e5e7eb"; c.fillRect((i - 0.5) * cs, (j - 0.5) * cs, cs + 0.7, cs + 0.7); } }
    c.fillStyle = "rgba(71,85,105,.5)"; for (const b of BL) c.fillRect((b.x - b.w / 2) * k, (b.y - b.d / 2) * k, b.w * k, b.d * k);
    c.lineCap = "round"; c.strokeStyle = "#4b5563"; c.lineWidth = Math.max(3, 11 * k); c.beginPath();
    for (const [a, b, t] of E) if (t !== 2) { c.moveTo(N[a].x * k, N[a].y * k); c.lineTo(N[b].x * k, N[b].y * k); } c.stroke();
    c.strokeStyle = "rgba(248,250,252,.7)"; c.lineWidth = 1; c.stroke();
    c.setLineDash([7, 5]); c.strokeStyle = "#15803d"; c.lineWidth = Math.max(2.5, 5 * k); c.beginPath();
    for (const [a, b, t] of E) if (t === 2) { c.moveTo(N[a].x * k, N[a].y * k); c.lineTo(N[b].x * k, N[b].y * k); } c.stroke(); c.setLineDash([]);
    if (v === "node") N.forEach((n, q) => { const d = sm.deg[q]; if (!d || (d === 2 && !n.b)) return; c.fillStyle = n.b ? "#94a3b8" : d >= 4 ? "#2563eb" : d === 3 ? "#f59e0b" : "#dc2626";
      c.beginPath(); c.arc(n.x * k, n.y * k, n.b ? 5 : 8, 0, Math.PI * 2); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.stroke(); });
    c.setLineDash([12, 9]); c.strokeStyle = "#1e3a8a"; c.lineWidth = 3; c.beginPath(); c.arc(ox * k, oy * k, +P.thr * k, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    c.fillStyle = "#1d4ed8"; c.beginPath(); c.arc(ox * k, oy * k, 9, 0, Math.PI * 2); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.stroke();
    S.flush(); legend();
  }
  function legend() {
    const v = P.view;
    if (v === "iso") legendBox(ov, SM ? "Гудамжаар, м" : "Гудамжаар явах зай, м (тасархай тойрог — шулуун зай)", IB.map((b, q) => [`≤ ${b}`, IC[q]]), SM);
    else if (v === "node") legendBox(ov, SM ? "Зангилаа" : `Зангилаа: 4 салаа ${nf(sm.p4, 0)} %`, [["4+ салаа", "#2563eb"], ["3 салаа", "#f59e0b"], ["Мухар", "#dc2626"], ["Хилийн гарц", "#94a3b8"]], SM);
    else legendBox(ov, SM ? "Блок, га" : "Блокийн талбай, га (хилд хүрсэн — саарал)", [["< 1", BKC[0]], ["1–2", BKC[1]], ["2–4", BKC[2]], ["4–8", BKC[3]], ["> 8", BKC[4]]], SM);
  }
  function build(regen) {
    if (regen || !S.g) S.build(st.seed);
    if (!mk) { mk = S.T.mark(0, 0, "#2563eb", 1.1); bl = S.blds(380); cars = S.cars(18, S.T.vS); }
    const key = st.seed + "|" + P.pat; if (netKey !== key) { netKey = key; net = gen(st.seed, P.pat); E = net.E.slice(); raster(); placeB(); initCars(); }
    E = net.E.concat(paths(+P.link)); metrics(); raster(); access(); paint();
  }
  function score() {
    const Lg = st.log, pats = uniq(Lg.map((r) => r[0])), thr = uniq(Lg.map((r) => r[2])), walk = (r) => r[4] >= 54 && r[5] >= 0.7 && r[6] >= 1.4;
    let retro = null; for (const a of Lg) for (const b of Lg) if (a[0] === b[0] && a[2] === b[2] && a[1] === 0 && b[1] >= 2 && (!retro || b[8] - a[8] > retro[1][8] - retro[0][8])) retro = [a, b];
    const c1 = pats.length >= 3, c2 = !!retro && retro[1][5] > retro[0][5], c3 = thr.length >= 2, c4 = st.probes >= 2, c5 = Lg.some(walk) && Lg.some((r) => !walk(r)), c6 = Lg.length >= 5;
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 10 : 0) + (c4 ? 10 : 0) + (c5 ? 20 : 0) + (c6 ? 15 : 0);
    const by = PK.map((p, q) => { const rs = Lg.filter((r) => r[0] === q && r[1] === 0); return rs.length ? `${PS[p]}: уулзвар ${nf(rs[0][4], 0)}/км², CNR ${nf(rs[0][5], 2)}, ` +
      `pedshed ${nf(rs[0][8], 0)} % (${rs[0][2]} м)` : null; }).filter(Boolean).join("; ");
    const t2 = retro ? ` — ${PS[PK[retro[0][0]]]}: ${retro[1][1]} явган зам → CNR ${nf(retro[0][5], 2)} → ${nf(retro[1][5], 2)}, pedshed ${nf(retro[0][8], 0)} → ${nf(retro[1][8], 0)} %` : "";
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${pats.length} хэлбэрийн сүлжээг хэмжсэн (≥ 3, 25)${by ? " — " + by : ""}<br>` +
      `${ok(c2)} Мухар гудамжийг холбосон өмнө/дараах хэмжилт (20)${t2}<br>${ok(c3)} 400 ба 800 м-ийн хүрээгээр хоёуланг нь бүртгэсэн (10)<br>` +
      `${ok(c4)} Эхлэл цэгийг ${st.probes} удаа сольсон (≥ 2, 10)<br>${ok(c5)} Явганд ээлтэй босгыг (уулзвар ≥ 54/км², CNR ≥ 0.7, холбоос/зангилаа ≥ 1.4) хангасан ба хангаагүй хувилбар ` +
      `хоёулаа бүртгэгдсэн (20)<br>${ok(c6)} ${Lg.length} хэмжилт (≥ 5, 15)<br>Лавлах: pedshed ≥ 50–60 % (Порта, Ренне), шууд байдал ≤ 1.3–1.5; одоогийн: ${nf(sm.ped, 0)} %, ${nf(sm.rdir, 2)}.`);
    X.step(4);
  }
  return {
    title: "Авто замын хүртээмж: гудамжны сүлжээний нягт, холболт, явган хүрээ",
    goal: "Хотын хэсгийн <b>гудамжны сүлжээний хэлбэр</b> (тор, органик, мухар гудамжтай хотхон, цацраг-цагираг)-ийг харьцуулж <b>замын нягт</b>, <b>уулзварын нягт</b>, " +
      "<b>холболтын индекс</b> (CNR, холбоос/зангилаа), блокийн хэмжээг тооцох; эхлэл цэгээс <b>гудамжаар явах зай</b>-ны изохрон (pedshed)-ийг шулуун тойрогтой харьцуулах; " +
      "мухар гудамжийг явган замаар холбоход хүртээмж хэрхэн өөрчлөгдөхийг хэмжих.",
    kit: ["Хотын хэсэг 1.6 × 1.0 км (зохиомол, seed)", "Гудамжны граф: зангилаа, холбоос, хилийн гарц", "Растер 12.5 м — гудамжаар явах зай (Дийкстра)", "Изохрон, зангилааны төрөл, блокийн зураглал",
      "Барилга (3D), машины хөдөлгөөн", "Эхлэл цэг (дарж эсвэл гулсуураар)"],
    theory: "<b>Замын нягт</b> = Σ гудамжны урт / талбай (км/км²). <b>Уулзварын нягт</b> — 3 ба түүнээс олон салаатай уулзвар/км²; LEED-ND: ≥ 140 /ми² ≈ <b>54 /км²</b> явганд ээлтэй.<br>" +
      "<b>CNR</b> (холбогдсон зангилааны харьцаа) = уулзвар / (уулзвар + мухар төгсгөл), лавлах ≥ 0.7. <b>Холбоос/зангилаа</b> = холбоосын тоо / (уулзвар + мухар төгсгөл) — " +
      "төгс тор ≈ 2, мод хэлбэр ≈ 1; Эвинг (1996): ≥ 1.4.<br><b>Pedshed</b> = гудамжаар d м-т хүрэх талбай / шулуун d радиустай тойргийн талбай (Порта, Ренне 2005: ≥ 0.5–0.6). " +
      "<b>Шууд байдал</b> = гудамжны зай / шулуун зай (1 = шулуун; ≤ 1.5 сайн).<br>Гудамжаар явах зайг 12.5 м-ийн растер дээр 8 хөршийн Дийкстрагаар (±8 %) тооцож, гудамжнаас 25 м хүртэл " +
      "орох замыг нэмсэн. Хотын сүлжээ — зохиомол, сургалтын.",
    safety: "Компьютерийн ажил. Хээрийн судалгаанд гудамжны тооллогыг явган хүний замын хажуугаар, гэрэл дохиотой гарцаар хийнэ; өндөр хурдны зам, гүүрэн гарцын хажуугаар зогсохгүй. " +
      "Шийдвэрт зам тээврийн аюулгүй байдал, налуу, явган хүний замын өргөнийг заавал нэмж шалгана.",
    steps: ["«Гудамжны хэлбэр»-ийг сольж замын нягт, уулзварын нягт, CNR-ийг уншина («Зангилааны төрөл» зураглал).", "Гадарга дээр дарж (эсвэл X, Y гулсуураар) эхлэл цэг сонгож, " +
      "гудамжаар хүрэх изохроныг шулуун тойрогтой харьцуулна.", "Хэлбэр бүрд «Хэмжилт бүртгэх» — 400 ба 800 м-ийн хүрээгээр.", "Мухар гудамжтай хотхонд «Явган зам» гулсуураар " +
      "мухар төгсгөлүүдийг холбож, өөрчлөлтийг бүртгэнэ.", "«Дүгнэлт» — оноо, лавлах босготой харьцуулалт."],
    params: [
      { k: "pat", n: "Гудамжны хэлбэр", opts: Object.entries(PN), v: "grid" },
      { k: "link", n: "Мухар гудамжийг холбох явган зам", u: "ш", min: 0, max: 12, step: 1, v: 0 },
      { k: "thr", n: "Явган хүрээ", opts: [[400, "400 м (≈ 5 мин)"], [800, "800 м (≈ 10 мин)"]], v: 400 },
      { k: "view", n: "Зураглал", opts: [["iso", "Гудамжаар явах зай (изохрон)"], ["node", "Зангилааны төрөл"], ["block", "Блокийн хэмжээ"]], v: "iso" },
      { k: "ox", n: "Эхлэл цэг: X (баруунаас)", u: "%", min: 2, max: 98, step: 1, v: 50 },
      { k: "oy", n: "Эхлэл цэг: Y (хойноос)", u: "%", min: 2, max: 98, step: 1, v: 50 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ хот", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Гудамжаар явах зай, м", y: "Хүрэх талбай, га", type: "line", series: [{ n: "Гудамжаар", c: "#2563eb" }, { n: "Шулуунаар (тойрог)", c: "#94a3b8" }] },
    cols: ["Хэлбэр", "Явган зам", "Хүрээ, м", "Замын нягт, км/км²", "Уулзвар, /км²", "CNR", "Холбоос/зангилаа", "Блок, га", "Pedshed, %", "Шууд байдал"],
    view: K.view({ w: 13, h: 8.2, target: [0, SM ? 1.9 : 0.7, 0.3], dir: [0, 1.15, 1] }),
    reset() { st.seed = seed0(); st.probes = 0; st.log = []; netKey = ""; X.clearRows(); X.result(null); build(true); },
    onParam(k) {
      if (k === "pat") { build(false); X.step(0); }
      else if (k === "link") { build(false); X.step(3); }
      else if (k === "thr") { access(); paint(); X.step(2); }
      else if (k === "view") { paint(); if (P.view === "node") X.step(0); }
      else if (k === "ox" || k === "oy") { st.probes++; access(); paint(); X.step(1); }
    },
    onAction(k) {
      if (k === "rec") { X.row([PS[P.pat], +P.link, +P.thr, nf(sm.rd, 1), nf(sm.id, 0), nf(sm.cnr, 2), nf(sm.lnr, 2), nf(sm.blk, 2), nf(sm.ped, 0), nf(sm.rdir, 2)]);
        st.log.push([PK.indexOf(P.pat), +P.link, +P.thr, +(+sm.rd || 0).toFixed(2), +(+sm.id || 0).toFixed(1), +(+sm.cnr || 0).toFixed(3), +(+sm.lnr || 0).toFixed(3), +(+sm.blk || 0).toFixed(2),
          +(+sm.ped || 0).toFixed(1), +(+sm.rdir || 0).toFixed(3)]); if (st.log.length > 60) st.log.shift();
        X.note(`Бүртгэв: ${PS[P.pat]} — pedshed ${nf(sm.ped, 0)} %, CNR ${nf(sm.cnr, 2)}`); X.step(2); }
      else if (k === "new") { st.seed = seed0(); netKey = ""; build(true); X.note("Шинэ хот (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!net || !cars) return; const N = net.N;
      CS.forEach((q, i) => { let e = net.E[q.e]; if (!e) return; let A = N[e[0]], Bn = N[e[1]], l = Math.hypot(Bn.x - A.x, Bn.y - A.y) || 1; q.t += q.d * q.v * dt * 5 / l;
        if (q.t > 1 || q.t < 0) { const at = q.t > 1 ? e[1] : e[0], opts = adj[at].filter((x) => x !== q.e), nx = opts.length ? opts[Math.floor(R2() * opts.length)] : q.e;
          q.e = nx; e = net.E[nx]; q.d = e[0] === at ? 1 : -1; q.t = q.d > 0 ? 0 : 1; A = N[e[0]]; Bn = N[e[1]]; l = Math.hypot(Bn.x - A.x, Bn.y - A.y) || 1; }
        const ux = (Bn.x - A.x) / l * q.d, uy = (Bn.y - A.y) / l * q.d, x = A.x + (Bn.x - A.x) * q.t - uy * 3, y = A.y + (Bn.y - A.y) * q.t + ux * 3;
        cars.set(i, x, y, Math.atan2(uy, ux), 16, 7, 6, q.c); });
    },
    read: () => [["Гудамжны хэлбэр", PN[P.pat]], ["Замын нягт", nf(sm.rd, 1), "км/км²"], ["Уулзварын нягт", nf(sm.id, 0), "/км²"], ["Мухар төгсгөл", String(sm.DE ?? "—")],
      ["CNR (холбогдсон зангилаа)", nf(sm.cnr, 2)], ["Холбоос / зангилаа", nf(sm.lnr, 2)], ["Блокийн дундаж талбай", nf(sm.blk, 2), "га"],
      [`Pedshed (${P.thr} м)`, nf(sm.ped, 0), "%"], ["Шууд байдал (гудамж/шулуун)", nf(sm.rdir, 2)], ["Явган зам нэмсэн", nf(sm.lp, 0), "м"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, probes: st.probes, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.probes = Math.round(num(s.probes, 0, 1e6, st.probes));
      st.log = arr(s.log, 60).filter((r) => Array.isArray(r) && r.length >= 10).map((r) => [Math.round(num(r[0], 0, 3, 0)), Math.round(num(r[1], 0, 12, 0)), oneOf(r[2], [400, 800], 400),
        num(r[3], 0, 100, 0), num(r[4], 0, 1e3, 0), num(r[5], 0, 1, 0), num(r[6], 0, 5, 0), num(r[7], 0, 1e3, 0), num(r[8], 0, 100, 0), num(r[9], 0, 10, 0)]);
      if (sd !== st.seed) { st.seed = sd; netKey = ""; build(true); } else build(false);
    },
    dispose() {},
  };
};

/* ======================= transit — нийтийн тээврийн сүлжээ ======================= */
M.transit = (X, K, B, G) => {
  const RC = ["#e11d48", "#2563eb", "#16a34a", "#f59e0b"], RN = ["1-р чиглэл", "2-р чиглэл", "3-р чиглэл", "Шинэ чиглэл"];
  const PTB = [0.01, 2.5, 5, 10, 15, 20, 25, 40], PTL = ["0", "1a", "1b", "2", "3", "4", "5", "6a", "6b"], PTC = ["#08306b", "#2171b5", "#6baed6", "#41ab5d", "#d9ef8b", "#fee08b", "#fdae61", "#e34a33", "#99000d"];
  const TB = [10, 20, 30, 45, 60], TC = ["#1a9850", "#91cf60", "#fee08b", "#fc8d59", "#d73027"], DB = [10, 40, 80, 120], DC = ["#fff7d6", "#fde68a", "#fbbf24", "#f97316", "#c2410c"];
  const WALK = 80, DET = 1.2, VN = { cov: "Хамрах бүс + хүн амын нягт", ptal: "Хүртээмжийн индекс (PTAL)", iso: "Хүрэх хугацаа (изохрон)" };
  const st = { seed: seed0(), nr: [], probes: 0, log: [], views: ["cov"] };
  const P = X.p, SM = K.small, ov = ovl(X, K), lbl = X.label("", [0, 0, 0], { cls: "hot" });
  const S = stage(X, K, G, { WM: 4000, HM: 2500, nw: 129, relief: 30, hx: 4, tag: "Хот — дарж эхлэл цэг эсвэл шинэ чиглэлийн цэг сонгоно", pick: onPick });
  const NW = S.NW, NH = S.NH, CELL = S.cell, N = NW * NH;
  let city = null, base = [], routes = [], stops = [], ED = [], DMIN = null, AI = null, TT = null, XT = null, sm = {}, lines = [], poles = null, signs = null, buses = null, bl = null, man = null, ck = "";
  const PNT = (x, y) => [x / CELL, y / CELL];
  function genCity() {
    const R = rng(st.seed ^ 0x7a11), W = S.WM, H = S.HM, xs = [], ys = [], NZ = GK.noise(st.seed ^ 0x3131), ph = R() * 6;
    for (let x = 250 + R() * 150; x < W - 150; x += 430 + R() * 120) xs.push(x); for (let y = 200 + R() * 100; y < H - 150; y += 380 + R() * 100) ys.push(y);
    const nr = (v, a) => a.reduce((b, q) => (Math.abs(q - v) < Math.abs(b - v) ? q : b), a[0]), ix = (v, a) => a.indexOf(v);
    const C0 = [nr(W * (0.42 + R() * 0.12), xs), nr(H * (0.4 + R() * 0.12), ys)], C1 = [nr(W * (0.12 + R() * 0.12), xs), nr(H * (0.15 + R() * 0.12), ys)];
    const C2 = [W * (0.8 + R() * 0.1), H * (R() < 0.5 ? 0.15 : 0.62)], ryv = (x) => H * 0.9 + 70 * Math.sin(x / 540 + ph), pop = new Float32Array(N), cls = new Uint8Array(N);
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const x = i * CELL, y = j * CELL, k = j * NW + i, g2 = (c, s) => Math.exp(-((x - c[0]) ** 2 + (y - c[1]) ** 2) / (2 * s * s));
      let d = 165 * g2(C0, 650) + 90 * g2(C1, 420) + 120 * g2(C2, 380) + 20 * (0.5 + 0.5 * NZ.fbm(x / 700, y / 700, { oct: 3 })); const dr = Math.abs(y - ryv(x));
      if (dr < 45) { d = 0; cls[k] = 1; } else if (dr < 130 || NZ.n2(x / 520 + 9, y / 520 - 4) > 0.62) { d = 0; cls[k] = 2; } pop[k] = Math.max(0, d) * S.ha; }
    const ic = ix(C0[0], xs), jc = ix(C0[1], ys), L1 = xs.length - 1, J1 = ys.length - 1;
    base = [[[xs[0], C0[1]], [xs[L1], C0[1]]], [[C0[0], ys[0]], [C0[0], ys[J1]]],
      [C1, [xs[Math.max(0, ic - 1)], C1[1]], [xs[Math.max(0, ic - 1)], ys[Math.min(J1, jc + 1)]], [xs[Math.min(L1, ic + 2)], ys[Math.min(J1, jc + 1)]]]];
    city = { xs, ys, pop, cls, C2, ryv, tot: pop.reduce((a, b) => a + b, 0) };
    // барилга: 62.5 м тутамд, өндөр ∝ нягт
    const L0 = []; for (let j = 1; j < NH - 1; j += 2) for (let i = 1; i < NW - 1; i += 2) { const d = pop[j * NW + i] / S.ha; if (d < 18 || R() < 0.25) continue;
      const nearR = xs.some((x) => Math.abs(x - i * CELL) < 30) || ys.some((y) => Math.abs(y - j * CELL) < 30); if (nearR) continue;
      L0.push({ x: i * CELL, y: j * CELL, w: 24 + R() * 8, d: 22 + R() * 8, h: 6 + d * 0.25 * (0.7 + R() * 0.6), c: d > 90 ? "#8fa3c0" : d > 45 ? "#cdb89c" : "#e3d5bd" }); }
    bl.put(L0.slice(0, 1300), S.T.vS * 0.8);
  }
  const manh = (W0) => { const o = [W0[0]]; for (let q = 1; q < W0.length; q++) { const a = W0[q - 1], b = W0[q]; if (a[0] !== b[0] && a[1] !== b[1]) o.push([b[0], a[1]]); o.push(b); } return o; };
  function compute() {
    const sp = +P.sp, hw = +P.hw, r = +P.r, v = +P.spd * 1000 / 60, pop = city.pop;
    routes = base.map(manh); if (st.nr.length >= 2) routes.push(manh(st.nr)); stops = []; sm.len = [];
    routes.forEach((pl, ri) => { const sx = resample(pl, sp); sx.forEach((p) => stops.push({ r: ri, x: p[0], y: p[1], s: p[2] })); sm.len[ri] = sx.len; });
    ED = routes.map((pl, ri) => { const m = new Uint8Array(N); for (const s of stops) if (s.r === ri) m[S.idx(s.x, s.y)] = 1; return edt(m, NW, NH, CELL).a; });
    DMIN = new Float32Array(N); AI = new Float32Array(N); let pc = 0, pa = 0;
    for (let k = 0; k < N; k++) { let dm = Infinity, mx = 0, sum = 0; for (const e of ED) { const d = e[k] * DET; if (d < dm) dm = d; if (d <= 640) { const f = 30 / (d / WALK + 0.5 * hw + 2); sum += f;
      if (f > mx) mx = f; } }
      DMIN[k] = dm; AI[k] = mx + 0.5 * (sum - mx); if (dm <= r) pc += pop[k]; pa += pop[k] * AI[k]; }
    sm.cov = city.tot ? pc / city.tot * 100 : NaN; sm.unc = city.tot - pc; sm.ai = city.tot ? pa / city.tot : NaN; sm.wait = hw / 2; sm.nst = stops.length;
    sm.bus = routes.map((pl, ri) => Math.ceil(2 * sm.len[ri] / v * 1.1 / hw)); sm.buses = sm.bus.reduce((a, b) => a + b, 0); sm.cap = 60 / hw * 80;
    iso();
  }
  function iso() {
    const ox = +P.ox / 100 * S.WM, oy = +P.oy / 100 * S.HM, hw = +P.hw, v = +P.spd * 1000 / 60, n = stops.length, T = new Float64Array(n).fill(Infinity), XF = new Int8Array(n), done = new Uint8Array(n);
    stops.forEach((s, q) => { const d = Math.hypot(s.x - ox, s.y - oy) * DET; if (d <= 800) T[q] = d / WALK + hw / 2; });
    for (let it = 0; it < n; it++) { let u = -1, b = Infinity; for (let q = 0; q < n; q++) if (!done[q] && T[q] < b) { b = T[q]; u = q; } if (u < 0) break; done[u] = 1; const su = stops[u];
      for (const w of [u - 1, u + 1]) if (w >= 0 && w < n && stops[w].r === su.r) { const t = T[u] + Math.abs(stops[w].s - su.s) / v; if (t < T[w]) { T[w] = t; XF[w] = XF[u]; } }
      for (let w = 0; w < n; w++) { const sw = stops[w]; if (sw.r === su.r) continue; const d = Math.hypot(sw.x - su.x, sw.y - su.y); if (d > 250) continue; const t = T[u] + d * DET / WALK + hw / 2;
        if (t < T[w]) { T[w] = t; XF[w] = XF[u] + 1; } } }
    TT = new Float32Array(N); XT = new Int8Array(N); const pop = city.pop, H1 = new Float64Array(26), H2 = new Float64Array(26); let p30 = 0, p30w = 0, p0x = 0;
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const k = j * NW + i, x = i * CELL, y = j * CELL, tw = Math.hypot(x - ox, y - oy) * DET / WALK; let best = tw, xf = -1;
      for (let q = 0; q < n; q++) { if (T[q] === Infinity) continue; const s = stops[q], dx = s.x - x, dy = s.y - y; if (Math.abs(dx) > 667 || Math.abs(dy) > 667) continue;
        const d = Math.hypot(dx, dy) * DET; if (d > 800) continue; const t = T[q] + d / WALK; if (t < best) { best = t; xf = XF[q]; } }
      TT[k] = best; XT[k] = xf; const b1 = Math.ceil(best / 2.5), b2 = Math.ceil(tw / 2.5); if (b1 < 26) H1[b1] += pop[k]; if (b2 < 26) H2[b2] += pop[k];
      if (best <= 30) { p30 += pop[k]; if (xf <= 0) p0x += pop[k]; } if (tw <= 30) p30w += pop[k]; }
    const tot = city.tot || 1, c1 = [], c2 = []; let a1 = 0, a2 = 0; for (let b = 0; b < 26; b++) { a1 += H1[b]; a2 += H2[b]; c1.push([b * 2.5, +(a1 / tot * 100).toFixed(2)]);
      c2.push([b * 2.5, +(a2 / tot * 100).toFixed(2)]); }
    X.plotSet(0, c1); X.plotSet(1, c2); sm.p30 = p30 / tot * 100; sm.p30w = p30w / tot * 100; sm.p0x = p30 ? p0x / p30 * 100 : NaN;
    const k0 = S.idx(ox, oy); sm.oai = AI[k0]; sm.od = DMIN[k0];
    man.g.position.set(S.x(ox), S.y(ox, oy), S.z(oy)); const w = S.w(ox, oy, 0.8); lbl.pos = [w.x, w.y, w.z]; lbl.set(`PTAL ${PTL[ptl(sm.oai)]} · 30 мин: ${nf(sm.p30, 0)} %`);
  }
  const ptl = (a) => (a > 0 ? PTB.filter((t) => a >= t).length : 0);
  function paint() {
    const c = S.c, k = S.k, cs = CELL * k, v = P.view, pop = city.pop, cl = city.cls; c.fillStyle = "#efe9da"; c.fillRect(0, 0, S.CW, S.CH);
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const q = j * NW + i; let col;
      if (cl[q] === 1) col = "#60a5fa"; else if (v === "ptal") col = PTC[ptl(AI[q])]; else if (v === "iso") col = TT[q] <= 60 ? TC[TB.findIndex((b) => TT[q] <= b)] : "#7f1d1d";
      else col = cl[q] === 2 ? "#a7d08c" : DC[DB.filter((b) => pop[q] / S.ha > b).length];
      c.fillStyle = col; c.fillRect((i - 0.5) * cs, (j - 0.5) * cs, cs + 0.7, cs + 0.7); }
    if (v === "cov") { c.fillStyle = "rgba(37,99,235,.28)"; for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) if (DMIN[j * NW + i] <= +P.r) c.fillRect((i - 0.5) * cs, (j - 0.5) * cs, cs + 0.7, cs + 0.7); }
    c.strokeStyle = "rgba(100,116,139,.55)"; c.lineWidth = 2; c.beginPath(); for (const x of city.xs) { c.moveTo(x * k, 0); c.lineTo(x * k, S.CH); } for (const y of city.ys) { c.moveTo(0, y * k); c.lineTo(S.CW, y * k);
      } c.stroke();
    routes.forEach((pl, ri) => { c.strokeStyle = RC[Math.min(ri, 3)]; c.lineWidth = 5; c.lineJoin = "round"; c.beginPath(); pl.forEach(([x, y], q) => (q ? c.lineTo(x * k, y * k) : c.moveTo(x * k, y * k))); c.stroke();
      });
    for (const s of stops) { c.fillStyle = "#fff"; c.strokeStyle = RC[Math.min(s.r, 3)]; c.lineWidth = 2.5; c.beginPath(); c.arc(s.x * k, s.y * k, 5, 0, Math.PI * 2); c.fill(); c.stroke(); }
    st.nr.forEach(([x, y], q) => { c.fillStyle = "#f59e0b"; c.beginPath(); c.arc(x * k, y * k, 9, 0, Math.PI * 2); c.fill(); c.fillStyle = "#111827"; c.font = FNT(11, 800); c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(String(q + 1), x * k, y * k); });
    S.flush(); legend();
  }
  function legend() {
    const v = P.view;
    if (v === "ptal") legendBox(ov, SM ? "PTAL" : `PTAL (хүн амын дундаж ${nf(sm.ai, 1)})`, PTL.slice(1).map((t, q) => [t, PTC[q + 1]]), SM);
    else if (v === "iso") legendBox(ov, SM ? "Хугацаа, мин" : "Эхлэл цэгээс хүрэх хугацаа, мин", TB.map((b, q) => [`≤ ${b}`, TC[q]]).concat([["> 60", "#7f1d1d"]]), SM);
    else legendBox(ov, SM ? "Хүн/га · хамрах бүс" : `Хүн/га · цэнхэр — буудлаас ≤ ${P.r} м (хамралт ${nf(sm.cov, 0)} %)`, [["< 10", DC[0]], ["10–40", DC[1]], ["40–80", DC[2]], ["80–120", DC[3]],
      ["> 120", DC[4]]], SM);
  }
  function scene3d() {
    routes.forEach((pl, ri) => { const pts = resample(pl, 60).map((p) => PNT(p[0], p[1])); if (!lines[ri]) lines[ri] = S.T.line(pts, RC[Math.min(ri, 3)], { max: 220, r: 0.035, lift: 0.08 });
      else lines[ri].set(pts); });
    for (let ri = routes.length; ri < lines.length; ri++) lines[ri]?.set([]);
    const ps = S.T.vS; stops.slice(0, 200).forEach((s, q) => { const x = S.x(s.x), z = S.z(s.y), y = S.y(s.x, s.y); poles.seg(q, [x, y, z], [x, y + 0.32, z], 0.012);
      signs.set(q, x, y + 0.3, z, 0.07, 0.07, 0.07); signs.color(q, RC[Math.min(s.r, 3)]); });
    for (let q = stops.length; q < 200; q++) { poles.hide(q); signs.hide(q); } sm.ps = ps;
  }
  function build(regen) {
    if (regen || !S.g) S.build(st.seed);
    if (!poles) { bl = S.blds(1300); poles = K.inst(K.rodGeo(), 200, { parent: S.T.g }); for (let q = 0; q < 200; q++) poles.color(q, "#475569"); signs = K.inst(K.boxGeo(), 200, { parent: S.T.g });
      buses = S.cars(40, S.T.vS); man = K.person({ c: "#f59e0b" }); man.g.scale.setScalar(0.22); S.T.g.add(man.g); X.tag(man.g.children[0], "Зорчигч — эхлэл цэг"); }
    if (regen || ck !== String(st.seed)) { ck = String(st.seed); genCity(); }
    compute(); scene3d(); paint();
  }
  function onPick(x, y) {
    if (P.pk === "route") {
      const sx = city.xs.reduce((b, q) => (Math.abs(q - x) < Math.abs(b - x) ? q : b)), sy = city.ys.reduce((b, q) => (Math.abs(q - y) < Math.abs(b - y) ? q : b)), L0 = st.nr[st.nr.length - 1];
      if (L0 && L0[0] === sx && L0[1] === sy) return; if (st.nr.length >= 8) { X.note("Шинэ чиглэл 8-аас олон цэггүй — «Шинэ чиглэл арилгах»", true); return; }
      st.nr.push([sx, sy]); compute(); scene3d(); paint(); X.step(3); X.note(st.nr.length < 2 ? "Чиглэлийн 2 дахь цэгийг сонгоно уу" : `Шинэ чиглэл: ${st.nr.length} цэг, ${nf(sm.len[3] / 1000, 1)} км`);
    } else { X.setParam("ox", clamp(Math.round(x / S.WM * 100), 2, 98)); X.setParam("oy", clamp(Math.round(y / S.HM * 100), 2, 98)); st.probes++; iso(); paint(); X.step(2); }
  }
  function score() {
    const Lg = st.log, sps = uniq(Lg.map((r) => r[0])), hws = uniq(Lg.map((r) => r[1])), rs = uniq(Lg.map((r) => r[2])), nw = Lg.filter((r) => r[3]), no = Lg.filter((r) => !r[3]);
    const gain = nw.length && no.length ? Math.max(...nw.map((r) => r[4])) - Math.max(...no.map((r) => r[4])) : NaN;
    const c1 = sps.length >= 2, c2 = hws.length >= 2, c3 = gain > 0, c4 = rs.length >= 2, c5 = st.probes >= 2, c6 = st.views.includes("ptal") && st.views.includes("iso");
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 25 : 0) + (c4 ? 10 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    const a = Lg.filter((r) => r[0] === Math.min(...sps)), b = Lg.filter((r) => r[0] === Math.max(...sps));
    const t1 = c1 ? ` — ${Math.min(...sps)} м: хамралт ${nf(a[0][4], 0)} %, 30 мин-д ${nf(a[0][6], 0)} %; ${Math.max(...sps)} м: ${nf(b[0][4], 0)} %, ${nf(b[0][6], 0)} % (ойр буудал — хамралт ↑, хурд ↓)` : "";
    const t2 = c2 ? ` — интервал ${Math.min(...hws)}…${Math.max(...hws)} мин → дундаж хүлээх ${nf(Math.min(...hws) / 2, 1)}…${nf(Math.max(...hws) / 2, 1)} мин` : "";
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Буудал хоорондын 2+ зайг харьцуулсан (20)${t1}<br>${ok(c2)} 2+ интервалаар бүртгэсэн (15)${t2}<br>` +
      `${ok(c3)} Шинэ чиглэл хамралтыг нэмэгдүүлсэн (25)${c3 ? ` — +${nf(gain, 1)} хувийн нэгж` : ""}<br>${ok(c4)} 400 ба 800 м-ийн хүрээгээр бүртгэсэн (10)<br>` +
      `${ok(c5)} Изохроныг ${st.probes} эхлэл цэгээс тооцсон (≥ 2, 15)<br>${ok(c6)} PTAL ба изохрон зураглалыг ашигласан (15)<br>` +
      `Лавлах: хотын автобусны буудлын хамрах бүс 400 м (≈ 5 мин), өндөр давтамж — интервал ≤ 10 мин; PTAL 4+ — сайн хүртээмж. Одоогийн: хамралт ${nf(sm.cov, 0)} %, автобус ${sm.buses} ш.`);
    X.step(4);
  }
  return {
    title: "Нийтийн тээврийн сүлжээ: хамрах бүс, давтамж, хүртээмж, шинэ чиглэл",
    goal: "Автобусны <b>чиглэл ба буудлын хамрах бүс</b> (400/800 м)-д амьдардаг хүн амын хувийг тооцож, <b>интервал (давтамж)</b> → хүлээх хугацаа, <b>PTAL хүртээмжийн индекс</b>, " +
      "эхлэл цэгээс <b>шилжин суултай хүрэх хугацааны изохрон</b>-ыг байгуулах; хамрагдаагүй дүүрэгт <b>шинэ чиглэл</b> төлөвлөж үр дүнг харьцуулах.",
    kit: ["Хот 4.0 × 2.5 км (зохиомол хүн амын нягт, seed)", "3 чиглэл + хэрэглэгчийн шинэ чиглэл (≤ 8 цэг)", "Буудлын хамрах бүс (евклидийн зай × 1.2)", "PTAL (Лондонгийн арга)",
      "Шилжин суултай хугацааны изохрон", "Автобус, буудал, зорчигч (3D)"],
    theory: "<b>Хамрах бүс:</b> буудлаас явган r м (r = 400 эсвэл 800; гудамжны тойруу коэффициент 1.2) дотор амьдардаг хүн амын хувь.<br>" +
      "<b>Хүлээх хугацаа</b> ≈ интервал / 2 (жигд ирэх зорчигч). <b>Шаардлагатай автобус</b> = ⌈эргэлтийн хугацаа / интервал⌉, эргэлт = 2L / v × 1.1.<br>" +
      "<b>PTAL</b> (Лондон): нүд бүрт 640 м доторх чиглэл бүрээр TAT = явган (м / 80 м/мин) + 0.5·интервал + 2 мин; EDF = 30 / TAT; AI = EDF<sub>max</sub> + 0.5·Σ бусад; " +
      "ангилал 1a (≤ 2.5) … 6b (> 40).<br><b>Изохрон:</b> явган (80 м/мин) → буудал (хүлээх) → автобус (v) → шилжин суух (≤ 250 м алхах + хүлээх) → явган; Дийкстрагаар. " +
      "Буудлын ойр байрлал хамралтыг нэмж, автобусны хурдыг бууруулна. Хүн ам, хурд — сургалтын утга.",
    safety: "Компьютерийн ажил. Хээрийн зорчигчийн тооллогыг буудлын тавцан дээр, зам хөндлөн гарахгүйгээр хийнэ; оройн цагт тод хантааз өмсөнө. " +
      "Төлөвлөлтийн шийдвэрт бодит зорчигчийн урсгал, замын түгжрэл, хөгжлийн бэрхшээлтэй иргэдийн хүртээмжийг заавал нэмнэ.",
    steps: ["Хүн амын нягт ба 3 чиглэлийн хамрах бүсийг (400 м) харж хамралтын хувийг уншина.", "Буудал хоорондын зай, интервалыг өөрчилж «Хэмжилт бүртгэх».",
      "«Гадаргад дарахад: эхлэл цэг» — изохрон ба шилжин суултыг харна.", "«Шинэ чиглэл» горимоор хамрагдаагүй дүүргийг дайрсан чиглэл зурна (≥ 2 цэг), дахин бүртгэнэ.", "«Дүгнэлт»."],
    params: [
      { k: "sp", n: "Буудал хоорондын зай", u: "м", min: 200, max: 800, step: 50, v: 400 },
      { k: "hw", n: "Интервал (давтамж)", u: "мин", min: 4, max: 30, step: 1, v: 12 },
      { k: "r", n: "Хамрах бүсийн радиус", opts: [[400, "400 м (≈ 5 мин)"], [800, "800 м (≈ 10 мин)"]], v: 400 },
      { k: "spd", n: "Автобусны дундаж хурд (зогсолттой)", u: "км/ц", min: 12, max: 30, step: 1, v: 18 },
      { k: "view", n: "Зураглал", opts: Object.entries(VN), v: "cov" },
      { k: "pk", n: "Гадаргад дарахад", opts: [["org", "Эхлэл цэг (изохрон)"], ["route", "Шинэ чиглэлийн цэг нэмэх"]], v: "org" },
      { k: "ox", n: "Эхлэл цэг: X (баруунаас)", u: "%", min: 2, max: 98, step: 1, v: 30 },
      { k: "oy", n: "Эхлэл цэг: Y (хойноос)", u: "%", min: 2, max: 98, step: 1, v: 30 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "clr", n: "Шинэ чиглэл арилгах", icon: "x" }, { k: "new", n: "Шинэ хот", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, мин", y: "Хүрэх хүн ам, %", type: "line", yr: [0, 100], series: [{ n: "Явган + автобус", c: "#2563eb" }, { n: "Зөвхөн явган", c: "#94a3b8" }] },
    cols: ["Буудлын зай, м", "Интервал, мин", "Хүрээ, м", "Шинэ чиглэл", "Хамралт, %", "PTAL дундаж", "30 мин-д хүрэх, %", "Автобус, ш"],
    view: K.view({ w: 13, h: 8.4, target: [0, SM ? 1.9 : 0.7, 0.3], dir: [0, 1.1, 1] }),
    reset() { st.seed = seed0(); st.nr = []; st.probes = 0; st.log = []; st.views = [P.view]; X.clearRows(); X.result(null); build(true); },
    onParam(k) {
      if (k === "view") { if (!st.views.includes(P.view)) st.views.push(P.view); paint(); if (P.view === "iso") X.step(2); }
      else if (k === "pk") X.note(P.pk === "route" ? "Гудамжны уулзвар дээр дарж шинэ чиглэлийн цэгүүдийг дараалан сонгоно уу" : "Гадарга дээр дарж эхлэл цэг сонгоно уу");
      else if (k === "ox" || k === "oy") { st.probes++; iso(); paint(); X.step(2); }
      else { compute(); scene3d(); paint(); X.step(k === "sp" || k === "hw" ? 1 : 0); }
    },
    onAction(k) {
      if (k === "rec") { const nw = st.nr.length >= 2 ? 1 : 0; X.row([+P.sp, +P.hw, +P.r, nw ? `${nf(sm.len[3] / 1000, 1)} км` : "—", nf(sm.cov, 1), `${nf(sm.ai, 1)} (${PTL[ptl(sm.ai)]})`, nf(sm.p30, 0), sm.buses]);
        st.log.push([+P.sp, +P.hw, +P.r, nw, +(+sm.cov || 0).toFixed(2), +(+sm.ai || 0).toFixed(2), +(+sm.p30 || 0).toFixed(1), sm.buses]); if (st.log.length > 60) st.log.shift();
        X.note(`Бүртгэв: хамралт ${nf(sm.cov, 0)} %, PTAL ${nf(sm.ai, 1)}`); X.step(1); if (nw) X.step(3); }
      else if (k === "clr") { st.nr = []; compute(); scene3d(); paint(); X.note("Шинэ чиглэлийг арилгав"); }
      else if (k === "new") { st.seed = seed0(); st.nr = []; build(true); X.note("Шинэ хот (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt, t) {
      if (!buses || !routes.length) return; const v = +P.spd / 3.6 * 6; let n = 0;
      routes.forEach((pl, ri) => { const Lr = sm.len[ri] || 1, nb = Math.min(SM ? 4 : 8, sm.bus[ri] || 1);
        for (let b = 0; b < nb && n < 40; b++, n++) { let s = (t * v + b * 2 * Lr / nb + ri * 333) % (2 * Lr); const back = s > Lr; if (back) s = 2 * Lr - s; const [x, y, a] = along(pl, s);
          const ox = back ? -Math.sin(a) * 9 : Math.sin(a) * 9, oy = back ? Math.cos(a) * 9 : -Math.cos(a) * 9; buses.set(n, x - ox, y - oy, back ? a + Math.PI : a, 60, 22, 18, RC[Math.min(ri, 3)]); } });
      for (let q = n; q < 40; q++) buses.hide(q);
    },
    read: () => [[`Хамралт (${P.r} м)`, nf(sm.cov, 1), "%"], ["Хамрагдаагүй хүн ам", nfi(sm.unc), "хүн"], ["Дундаж хүлээх хугацаа", nf(sm.wait, 1), "мин"],
      ["PTAL (хүн амын дундаж)", `${nf(sm.ai, 1)} · ${PTL[ptl(sm.ai)]}`], ["Чиглэл / буудал", `${routes.length} / ${sm.nst}`], ["Шаардлагатай автобус", String(sm.buses ?? "—"), "ш"],
      ["30 мин-д хүрэх (автобусаар / явганаар)", `${nf(sm.p30, 0)} / ${nf(sm.p30w, 0)}`, "%"], ["Шилжилтгүй хүрсэн", nf(sm.p0x, 0), "%"], ["Эхлэл цэгийн PTAL", PTL[ptl(sm.oai)]]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, nr: st.nr, probes: st.probes, log: st.log, views: st.views }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.probes = Math.round(num(s.probes, 0, 1e6, st.probes));
      st.nr = arr(s.nr, 8).filter((p) => Array.isArray(p) && p.length >= 2).map((p) => [num(p[0], 0, S.WM, 0), num(p[1], 0, S.HM, 0)]);
      st.views = uniq(arr(s.views, 5).filter((v) => v in VN)); if (!st.views.length) st.views = [P.view];
      st.log = arr(s.log, 60).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [num(r[0], 200, 800, 400), num(r[1], 4, 30, 12), oneOf(r[2], [400, 800], 400), r[3] ? 1 : 0,
        num(r[4], 0, 100, 0), num(r[5], 0, 200, 0), num(r[6], 0, 100, 0), Math.round(num(r[7], 0, 1e4, 0))]);
      if (sd !== st.seed) { st.seed = sd; build(true); } else build(false);
    },
    dispose() {},
  };
};

/* ======================= noise — хотын дуу чимээний зураглал ======================= */
M.noise = (X, K, B, G) => {
  const NB = [40, 45, 50, 55, 60, 65, 70, 75, 80], NC = ["#b8d6a3", "#4f9d3a", "#fff38a", "#e0a03c", "#f26b2a", "#d9262b", "#a5153b", "#7b1f6e", "#3c3fa0", "#1c2a6b"];
  const NL = ["< 40", "40–45", "45–50", "50–55", "55–60", "60–65", "65–70", "70–75", "75–80", "> 80"], IB = [1, 3, 6, 10, 15], ICc = ["#f1f5f9", "#bae6fd", "#60a5fa", "#2563eb", "#1e3a8a", "#0f172a"];
  const D0 = 13.5, LAM = 0.68, VN = { map: "LAeq — дуу чимээний зураг", ins: "Хаалтын нөлөө (чөлөөт орон − бодит), дБ" };
  const st = { seed: seed0(), log: [], probes: 0 };
  const P = X.p, SM = K.small, ov = ovl(X, K), lbl = X.label("", [0, 0, 0], { cls: "hot" });
  const S = stage(X, K, G, { WM: 640, HM: 400, nw: G.low ? 65 : 97, relief: 3, hx: 2.5, tag: "Хотын хэсэг — дарж дуу хэмжигчийг байрлуулна", pick: (x, y) => {
    X.setParam("ox", clamp(Math.round(x / S.WM * 100), 2, 98)); X.setParam("oy", clamp(Math.round(y / S.HM * 100), 2, 98)); st.probes++; probe(); X.step(1); } });
  const NW = S.NW, NH = S.NH, CELL = S.cell, N = NW * NH;
  let site = null, OB = null, OWN = null, SRC = [], LM = null, LF = null, sm = {}, bl = null, cars = null, walls = [], fac = null, slm = null, brd = null, CR = [], sk = "";
  // CRTN: L10 (1 цаг) = 42.2 + 10 lg q + 33 lg(V + 40 + 500/V) + 10 lg(1 + 5p/V) − 68.8 (замаас 10 м), LAeq ≈ L10 − 3
  const crtn = (q, V, p) => 42.2 + 10 * Math.log10(Math.max(1, q)) + 33 * Math.log10(V + 40 + 500 / V) + 10 * Math.log10(1 + 5 * p / V) - 68.8 - 3;
  const night = () => P.per === "n", qf = () => (night() ? 0.12 : 1), thr = () => (night() ? [45, 55] : [55, 65]);
  function genSite() {
    const R = rng(st.seed ^ 0x501e), W = S.WM, H = S.HM, yR = H * (0.36 + R() * 0.08), xS = W * (0.55 + R() * 0.15), fc = { x: W * 0.86, y: H * 0.12, w: 66, d: 44, h: 12 }, bl0 = [];
    const row = (y0, sgn) => { for (let dy = 26 + R() * 6, r = 0; r < 6; dy += 44 + R() * 10, r++) { const d = 12 + R() * 3, cy = yR + sgn * (dy + d / 2); if (cy - d / 2 < 6 || cy + d / 2 > H - 6) break;
      for (let x = 12 + R() * 10; x < W - 34; x += 48 + R() * 10) { const w = 30 + R() * 8, cx = x + w / 2; if (Math.abs(cx - xS) < w / 2 + 14) continue;
        if (sgn < 0 && cx + w / 2 > fc.x - fc.w / 2 - 12 && cy - d / 2 < fc.y + fc.d / 2 + 14) continue; const fl = r === 0 ? 5 + Math.floor(R() * 5) : 2 + Math.floor(R() * 7), com = r === 0 && R() < 0.3;
        bl0.push({ x: cx, y: cy, w, d, h: fl * 3, fl, com, pop: com ? 0 : Math.round(fl * w * d * 0.8 / 25), L: NaN }); } } };
    row(yR, 1); row(yR, -1); site = { yR, xS, fc, bl: bl0.slice(0, 160) };
  }
  function rasterize() {
    OB = new Float32Array(N); OWN = new Int16Array(N).fill(-1); const { bl: bs, fc, yR, xS } = site;
    const rect = (x0, y0, x1, y1, h, id) => { for (let j = Math.max(0, Math.ceil(y0 / CELL)); j <= Math.min(NH - 1, Math.floor(y1 / CELL)); j++) for (let i = Math.max(0, Math.ceil(x0 / CELL)); i <= Math.min(NW - 1,
      Math.floor(x1 / CELL)); i++) { const k = j * NW + i; if (h > OB[k]) OB[k] = h; OWN[k] = id; } };
    bs.forEach((b, q) => rect(b.x - b.w / 2, b.y - b.d / 2, b.x + b.w / 2, b.y + b.d / 2, b.h, q)); rect(fc.x - fc.w / 2, fc.y - fc.d / 2, fc.x + fc.w / 2, fc.y + fc.d / 2, fc.h, -3);
    const wh = +P.wall; if (wh > 0) { const j = Math.round((yR + 9) / CELL); for (let i = 0; i < NW; i++) { if (Math.abs(i * CELL - xS) < 12) continue; const k = j * NW + i; if (wh > OB[k]) { OB[k] = wh; OWN[k] = -2;
      } } }
  }
  function sources() {
    const { yR, xS, fc } = site, f = qf(), q = +P.q * f, ds = G.low ? 14 : 10, L1 = crtn(q, +P.v, +P.hv), L2 = crtn(q * 0.3, 40, 5), c1 = en(L1) * D0 / Math.PI * ds, c2 = en(L2) * D0 / Math.PI * ds;
    SRC = []; for (let x = ds / 2; x < S.WM; x += ds) SRC.push({ x, y: yR, h: 0.5, c: c1 }); for (let y = ds / 2; y < S.HM; y += ds) if (Math.abs(y - yR) > ds / 2) SRC.push({ x: xS, y, h: 0.5, c: c2 });
    SRC.push({ x: fc.x, y: fc.y, h: fc.h + 4, c: en(+P.lw - 8 - (night() ? 6 : 0)) }); sm.L1 = L1; sm.L2 = L2;
  }
  // нэг ирмэгийн дифракц (Маекава): хамгийн их зам ялгавар δ → A = 10 lg(3 + 20N), N = 2δ/λ (500 Гц), ≤ 20 дБ
  function screen(s, xr, yr, hr, d) {
    if (d < CELL * 1.5) return 0; const n = Math.ceil(d / (CELL * 0.8)), dz = hr - s.h, Ld = Math.sqrt(d * d + dz * dz); let best = 0;
    for (let q = 1; q < n; q++) { const t = q / n, x = s.x + (xr - s.x) * t, y = s.y + (yr - s.y) * t, H = OB[Math.round(y / CELL) * NW + Math.round(x / CELL)]; if (!(H > 0)) continue;
      if (H <= s.h + dz * t) continue; const a = t * d, b = d - a, dl = Math.sqrt(a * a + (H - s.h) ** 2) + Math.sqrt(b * b + (H - hr) ** 2) - Ld; if (dl > best) best = dl; }
    return best > 0 ? Math.min(20, 10 * Math.log10(3 + 40 * best / LAM)) : 0;
  }
  function level(xr, yr, hr) {
    let e = 0, ef = 0;
    for (const s of SRC) { const dx = xr - s.x, dy = yr - s.y, d2 = dx * dx + dy * dy, dh = hr - s.h, r2 = Math.max(9, d2 + dh * dh), e0 = s.c / r2, A = screen(s, xr, yr, hr, Math.sqrt(d2));
      ef += e0; e += A > 0 ? e0 * 10 ** (-A / 10) : e0; }
    return [db(e), db(ef)];
  }
  function compute() {
    rasterize(); sources(); const hr = +P.hr; LM = new Float32Array(N).fill(NaN); LF = new Float32Array(N).fill(NaN);
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const k = j * NW + i; if (OB[k] > 0) continue; const [l, f] = level(i * CELL, j * CELL, hr); LM[k] = l; LF[k] = f; }
    const [t1, t2] = thr(), hist = new Float64Array(10); let p1 = 0, p2 = 0, pt = 0;
    site.bl.forEach((b) => { let mx = -Infinity; const i0 = Math.floor((b.x - b.w / 2) / CELL) - 1, i1 = Math.ceil((b.x + b.w / 2) / CELL) + 1, j0 = Math.floor((b.y - b.d / 2) / CELL) - 1,
      j1 = Math.ceil((b.y + b.d / 2) / CELL) + 1;
      for (let j = Math.max(0, j0); j <= Math.min(NH - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(NW - 1, i1); i++) { const v = LM[j * NW + i]; if (v > mx) mx = v; }
      b.L = mx > -Infinity ? mx : NaN; if (!b.pop) return; pt += b.pop; if (b.L >= t1) p1 += b.pop; if (b.L >= t2) p2 += b.pop; hist[NB.filter((t) => b.L >= t).length] += b.pop; });
    Object.assign(sm, { p1, p2, pt, hist, t1, t2 }); const s = gstats(LM); sm.max = s.max; sm.mean = s.mean;
    probe(); paint(); drawBoard(); place3d(); chart();
  }
  function probe() {
    let ox = +P.ox / 100 * S.WM, oy = +P.oy / 100 * S.HM; const inb = OB[S.idx(ox, oy)] > 0;
    // барилга/хана дээр дарсан бол хэмжигчийг хамгийн ойрын задгай нүдэнд (фасадын өмнө) шилжүүлнэ
    if (inb) { const i0 = Math.round(ox / CELL), j0 = Math.round(oy / CELL); let bd = Infinity;
      for (let j = Math.max(0, j0 - 8); j <= Math.min(NH - 1, j0 + 8); j++) for (let i = Math.max(0, i0 - 8); i <= Math.min(NW - 1, i0 + 8); i++) { const d = Math.hypot(i - i0, j - j0);
        if (!(OB[j * NW + i] > 0) && d < bd) { bd = d; ox = i * CELL; oy = j * CELL; } } }
    const [l, f] = level(ox, oy, +P.hr); Object.assign(sm, { pl: l, pf: f, dR: Math.abs(oy - site.yR), dF: Math.hypot(ox - site.fc.x, oy - site.fc.y), inb });
    if (slm) { slm.position.set(S.x(ox), S.y(ox, oy), S.z(oy)); const w = S.w(ox, oy, 0.75); lbl.pos = [w.x, w.y, w.z]; lbl.set(`${nf(sm.pl, 1)} дБ(A)` + (inb ? " · фасадын өмнө" : "")); }
  }
  function paint() {
    const c = S.c, k = S.k, cs = CELL * k, v = P.view, { yR, xS, fc } = site; c.fillStyle = "#e5e7eb"; c.fillRect(0, 0, S.CW, S.CH);
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const q = j * NW + i, l = LM[q]; if (l !== l) continue;
      c.fillStyle = v === "ins" ? ICc[IB.filter((t) => LF[q] - l >= t).length] : NC[NB.filter((t) => l >= t).length]; c.fillRect((i - 0.5) * cs, (j - 0.5) * cs, cs + 0.8, cs + 0.8); }
    c.fillStyle = "rgba(55,65,81,.85)"; c.fillRect(0, (yR - 8) * k, S.CW, 16 * k); c.fillRect((xS - 6) * k, 0, 12 * k, S.CH);
    c.strokeStyle = "#f8fafc"; c.setLineDash([10, 8]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, yR * k); c.lineTo(S.CW, yR * k); c.moveTo(xS * k, 0); c.lineTo(xS * k, S.CH); c.stroke(); c.setLineDash([]);
    for (const b of site.bl) { c.fillStyle = b.com ? "#94a3b8" : "#cbd5e1"; c.fillRect((b.x - b.w / 2) * k, (b.y - b.d / 2) * k, b.w * k, b.d * k); c.strokeStyle = "#334155"; c.lineWidth = 1;
      c.strokeRect((b.x - b.w / 2) * k, (b.y - b.d / 2) * k, b.w * k, b.d * k); }
    c.fillStyle = "#78716c"; c.fillRect((fc.x - fc.w / 2) * k, (fc.y - fc.d / 2) * k, fc.w * k, fc.d * k);
    if (+P.wall > 0) { c.fillStyle = "#111827"; c.fillRect(0, (yR + 8) * k, (xS - 12) * k, 2.5 * k); c.fillRect((xS + 12) * k, (yR + 8) * k, S.CW, 2.5 * k); }
    S.flush(); legend();
  }
  function legend() {
    if (P.view === "ins") legendBox(ov, SM ? "Хаалт, дБ" : "Хаалтын нөлөө: чөлөөт орон − бодит, дБ", [["< 1", ICc[0]], ["1–3", ICc[1]], ["3–6", ICc[2]], ["6–10", ICc[3]], ["10–15", ICc[4]], ["> 15", ICc[5]]], SM);
    else legendBox(ov, SM ? "LAeq, дБ(A)" : `LAeq, дБ(A) · ${night() ? "шөнө" : "өдөр"} · ${P.hr} м өндөрт`, NL.slice(1, 9).map((t, q) => [t, NC[q + 1]]), SM);
  }
  function drawBoard() {
    const c = brd.ctx, W = brd.cw, H = brd.ch, h = sm.hist, mx = Math.max(1, ...h), [t1, t2] = thr(); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#0f172a"; c.font = FNT(30, 800); c.textAlign = "left"; c.textBaseline = "top"; c.fillText(`Фасадын LAeq-д өртөх хүн ам (${night() ? "шөнө" : "өдөр"})`, 28, 18);
    const pc = (v) => nf(sm.pt ? v / sm.pt * 100 : NaN, 0); c.font = FNT(22, 600); c.fillStyle = "#475569";
    c.fillText(`≥ ${t1} дБ: ${nfi(sm.p1)} хүн (${pc(sm.p1)} %) · ≥ ${t2} дБ: ${nfi(sm.p2)} хүн (${pc(sm.p2)} %)`, 28, 58);
    const x0 = 60, y0 = H - 60, bw = (W - 100) / 10, hh = H - 170;
    for (let q = 0; q < 10; q++) { const v = h[q], bh = v / mx * hh, x = x0 + q * bw; c.fillStyle = NC[q]; c.fillRect(x + 6, y0 - bh, bw - 12, bh); c.strokeStyle = "#334155";
      c.strokeRect(x + 6.5, y0 - bh + 0.5, bw - 13, bh);
      c.fillStyle = "#0f172a"; c.font = FNT(20, 700); c.textAlign = "center"; if (v > 0) c.fillText(nfi(v), x + bw / 2, y0 - bh - 26); c.font = FNT(18, 600); c.fillText(NL[q], x + bw / 2, y0 + 10); }
    const xt = x0 + NB.indexOf(t1 === 45 ? 45 : 55) * bw + bw; c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.setLineDash([10, 6]); c.beginPath(); c.moveTo(xt, y0); c.lineTo(xt, 100); c.stroke(); c.setLineDash([]);
    c.fillStyle = "#dc2626"; c.font = FNT(18, 700); c.textAlign = "left"; c.fillText(`${t1} дБ босго`, xt + 6, 100); brd.dirty();
  }
  function place3d() {
    const hs = S.T.vS, sH = S.T.sH, { yR, xS, fc } = site, wh = +P.wall;
    bl.put(site.bl.map((b) => ({ x: b.x, y: b.y, w: b.w, d: b.d, h: b.h, c: b.L === b.L ? NC[NB.filter((t) => b.L >= t).length] : "#cbd5e1" })), hs);
    const segs = [[0, xS - 12], [xS + 12, S.WM]]; walls.forEach((m, q) => { const [a, b] = segs[q]; m.visible = wh > 0; m.position.set(S.x((a + b) / 2), S.y((a + b) / 2, yR + 9) - 0.01, S.z(yR + 9));
      m.scale.set((b - a) * sH, Math.max(0.01, wh * hs), 1.2 * sH); });
    fac.position.set(S.x(fc.x), S.y(fc.x, fc.y) - 0.01, S.z(fc.y));
    const f = qf(), n1 = clamp(Math.round(+P.q * f / 90), 1, 28), n2 = clamp(Math.round(+P.q * f * 0.3 / 90), 1, 8), R = rng(st.seed ^ 0xc4);
    CR = []; for (let q = 0; q < n1; q++) CR.push({ m: 0, s: R() * S.WM, d: q % 2 ? 1 : -1, hv: R() * 100 < +P.hv }); for (let q = 0; q < n2; q++) CR.push({ m: 1, s: R() * S.HM, d: q % 2 ? 1 : -1, hv: R() < 0.05 });
    for (let q = CR.length; q < 36; q++) cars.hide(q);
  }
  function chart() {
    const hr = +P.hr, L1 = sm.L1, lw = +P.lw - (night() ? 6 : 0), ds = [5, 10, 20, 40, 80, 160, 300], m = st.log.filter((r) => r[5] === (night() ? 1 : 0)).map((r) => [+r[7].toFixed(1), +r[9].toFixed(1)]).sort((a,
      b) => a[0] - b[0]);
    X.plotSet(0, m); X.plotSet(1, ds.map((d) => [d, +(L1 - 10 * Math.log10(Math.sqrt(d * d + (hr - 0.5) ** 2) / D0)).toFixed(2)])); X.plotSet(2, ds.map((d) => [d, +(lw - 20 * Math.log10(d) - 8).toFixed(2)]));
  }
  function build(regen) {
    if (regen || !S.g) S.build(st.seed);
    if (!bl) { bl = S.blds(160); cars = S.cars(36, S.T.vS); const sH = S.T.sH, hs = S.T.vS;
      for (let q = 0; q < 2; q++) { const m = new T3.Mesh(K.boxGeo(), K.own("#9ca3af", { r: 0.7 })); m.castShadow = true; S.T.g.add(m); walls.push(m); X.tag(m, "Дуу чимээ хамгаалах хана"); }
      fac = K.sculpt(`gurx-fac|${sH.toFixed(5)}|${hs.toFixed(5)}`, (s) => s.box(66 * sH, 12 * hs, 44 * sH, 0, 0, 0, "#a8a29e").box(30 * sH, 6 * hs, 20 * sH, -10 * sH, 12 * hs, 0, "#78716c")
        .cyl(2.5 * sH, 3.2 * sH, 34 * hs, 22 * sH, 0, 10 * sH, "#57534e").cyl(4 * sH, 4 * sH, 2 * hs, 8 * sH, 12 * hs, -12 * sH, "#334155")); S.T.g.add(fac); X.tag(fac, "Үйлдвэр — цэгэн эх үүсвэр (Lw)");
      slm = K.sculpt("gurx-slm", (s) => s.rod([0, 0, 0.05], [0, 0.32, 0], 0.008, "#1f2937").rod([0.045, 0, -0.03], [0, 0.32, 0], 0.008, "#1f2937").rod([-0.045, 0, -0.03], [0, 0.32, 0], 0.008, "#1f2937")
        .rbox(0.05, 0.13, 0.025, 0.006, 0, 0.32, 0, "#facc15").box(0.036, 0.04, 0.004, 0, 0.39, 0.013, "#0f172a").cyl(0.009, 0.013, 0.06, 0, 0.45, 0, "#334155").sph(0.016, 0, 0.52, 0, "#1f2937"));
      slm.scale.setScalar(1.4); S.T.g.add(slm); X.tag(slm, "Дуу чимээ хэмжигч (LAeq) — гадарга дээр дарж зөөнө");
      const zb = -S.T.D / 2 - 0.55; brd = G.board(1024, 512, { w: SM ? 5.2 : 6.4, at: [0, 0.75, zb], tilt: 0, title: "Өртөх хүн ам" });
      for (const x of [-2.6, 2.6]) { const r = K.rod(0.05, "#57534e"); K.seg(r, [x * (SM ? 0.8 : 1), 0, zb - 0.05], [x * (SM ? 0.8 : 1), 0.8, zb - 0.05]); S.T.g.parent.add(r); } }
    if (regen || sk !== String(st.seed)) { sk = String(st.seed); genSite(); }
    compute();
  }
  function score() {
    const Lg = st.log, rd = Lg.filter((r) => r[8] > 140 && r[3] === 0), ds = rd.map((r) => r[7]), F = fit(rd.map((r) => [Math.log2(Math.max(1, r[7])), r[9]]));
    const c1 = rd.length >= 3 && Math.max(...ds) / Math.max(1, Math.min(...ds)) >= 4, c2 = Lg.some((r) => r[8] < 120), qs = uniq(Lg.map((r) => r[0]));
    const w0 = Lg.filter((r) => r[3] === 0 && r[7] > 12 && r[7] < 80), w1 = Lg.filter((r) => r[3] >= 3 && r[7] > 12 && r[7] < 80), c3 = w0.length > 0 && w1.length > 0;
    const c4 = uniq(Lg.map((r) => r[5])).length >= 2, c5 = qs.length >= 2, c6 = Lg.some((r) => r[10] - r[9] >= 5);
    const sc = (c1 ? 25 : 0) + (c2 ? 10 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    const mean = (a, k) => a.reduce((s, r) => s + r[k], 0) / a.length, wr = c3 ? mean(w0, 9) - mean(w1, 9) : NaN;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Гол замаас 3+ зайд (хамгийн их/бага ≥ 4×), хангүй хэмжсэн (25)${c1 ? ` — налуу ${nf(F.b, 1)} дБ / 2× зай (лавлах: шугаман эх үүсвэр −3, ` +
      `хязгаартай урт, хаалтаар −3…−5)` : ""}<br>${ok(c2)} Үйлдвэрийн (цэгэн, −6 дБ / 2×) ойролцоо хэмжсэн (10)<br>${ok(c3)} Хамгаалах ханагүй ба ≥ 3 м ханатайгаар замын ойролцоо хэмжсэн (20)` +
      `${c3 ? ` — дундаж бууралт ${nf(wr, 1)} дБ` : ""}<br>${ok(c4)} Өдөр ба шөнийн горимоор бүртгэсэн (15)<br>${ok(c5)} 2+ урсгалаар бүртгэсэн (15) — урсгал 2 дахин → +3 дБ (10 lg 2)<br>` +
      `${ok(c6)} Барилгын ард (хаалт ≥ 5 дБ) хэмжсэн (15)<br>Лавлах (ДЭМБ 1999): өдөр гадна 55 дБ — ноцтой бухимдал, шөнө 45 дБ; одоогийн өртөлт ≥ ${sm.t1} дБ: ${nfi(sm.p1)} хүн, ≥ ${sm.t2} дБ: ${nfi(sm.p2)} хүн.`);
    X.step(5);
  }
  return {
    title: "Хотын дуу чимээний зураглал: эх үүсвэр, зайгаар сулрах, хаалт, өртөлт",
    goal: "Замын <b>урсгал, хурд, хүнд тээвэр</b>-ээс LAeq-ийг (CRTN) тооцож, <b>шугаман</b> (зам, −3 дБ / 2× зай) ба <b>цэгэн</b> (үйлдвэр, −6 дБ / 2× зай) эх үүсвэрийн сулралыг " +
      "хэмжилтээр шалгах; <b>барилга ба хамгаалах хана</b>-ны хаалтыг (Маекава) үнэлж, 3D фасадын дуу чимээний зураг ба <b>55/65 дБ</b>-ээс дээш өртөх хүн амыг тооцох.",
    kit: ["Хотын хэсэг 640 × 400 м (зохиомол, seed)", "Гол ба туслах зам (шугаман эх үүсвэр), үйлдвэр (цэгэн)", "Дуу чимээ хэмжигч (LAeq, 1.5 / 4 м)", "Хамгаалах хана 0–6 м",
      "Дуу чимээний зураг, хаалтын зураг, фасадын 3D өнгө", "Өртөх хүн амын самбар"],
    theory: "<b>CRTN:</b> L<sub>10</sub>(1 ц) = 42.2 + 10 lg q + 33 lg(V + 40 + 500/V) + 10 lg(1 + 5p/V) − 68.8 дБ(A) (замаас 10 м; q — авто/ц, V — км/ц, p — хүнд тээвэр %), " +
      "LAeq ≈ L<sub>10</sub> − 3.<br><b>Шугаман эх үүсвэр:</b> L(d) = L(d₀) − 10 lg(d/d₀) — зай 2 дахин → −3 дБ. <b>Цэгэн:</b> L = L<sub>W</sub> − 20 lg r − 8 → −6 дБ. " +
      "Эх үүсвэрүүдийг энергиэр нэмнэ: L = 10 lg Σ 10<sup>L<sub>i</sub>/10</sup> (урсгал 2 дахин → +3 дБ).<br><b>Хаалт (Маекава):</b> N = 2δ/λ (δ — замын ялгавар, λ = 0.68 м, 500 Гц), " +
      "A = 10 lg(3 + 20N) ≤ 20 дБ.<br><b>Норм (ДЭМБ 1999):</b> орон сууцны гадна өдөр 55 дБ (ноцтой бухимдал), 50 дБ (дунд), шөнө 45 дБ. Газрын шингээлт, агаарын сулрал, " +
      "ойлтыг тооцоогүй; урсгал, барилга — сургалтын утга.",
    safety: "Хээрийн хэмжилтэд дуу хэмжигчийг гурван хөлтэй тавиур дээр 1.5 м (эсвэл 4 м) өндөрт, фасадаас ≥ 2 м, замын хашлагын цаана байрлуулна; замын хөдөлгөөнд саад болохгүй, " +
      "тод хантааз өмсөнө. 85 дБ-ээс дээш орчинд (үйлдвэр) чихний хамгаалалт хэрэглэнэ. Хэмжилтийг салхи 5 м/с-ээс бага, бороогүй үед хийнэ.",
    steps: ["Урсгал, хурд, хүнд тээврийн хувийг өөрчилж замын ойролцоох LAeq-ийг уншина.", "Дуу хэмжигчийг гол замаас 10, 20, 40, 80 м … зайд байрлуулж «Хэмжилт бүртгэх» (−3 дБ / 2×).",
      "Үйлдвэрийн ойролцоо хэмжиж цэгэн эх үүсвэрийн −6 дБ / 2× зайтай харьцуулна.", "Барилгын ард ба хамгаалах хана (0 → 4 м)-ны нөлөөг «Хаалтын нөлөө» зураглалаар хэмжинэ.",
      "Шөнийн горимд шилжиж 55/65 (45/55) дБ-ээс дээш өртөх хүн амыг бүртгэнэ.", "«Дүгнэлт»."],
    params: [
      { k: "q", n: "Гол замын урсгал", u: "авто/ц", min: 200, max: 3000, step: 100, v: 1500 },
      { k: "v", n: "Хурд", u: "км/ц", min: 30, max: 90, step: 5, v: 60 },
      { k: "hv", n: "Хүнд тээвэр", u: "%", min: 0, max: 30, step: 1, v: 10 },
      { k: "wall", n: "Хамгаалах хана (өмнөд тал)", u: "м", min: 0, max: 6, step: 0.5, v: 0 },
      { k: "lw", n: "Үйлдвэрийн дууны чадлын түвшин Lw", u: "дБ(A)", min: 90, max: 120, step: 1, v: 105 },
      { k: "per", n: "Хугацаа", opts: [["d", "Өдөр (07–23)"], ["n", "Шөнө (23–07), урсгал ×0.12"]], v: "d" },
      { k: "hr", n: "Хүлээн авагчийн өндөр", opts: [[1.5, "1.5 м (явган хүн)"], [4, "4 м (зураглалын стандарт)"]], v: 4 },
      { k: "view", n: "Зураглал", opts: Object.entries(VN), v: "map" },
      { k: "ox", n: "Хэмжигч: X (баруунаас)", u: "%", min: 1, max: 99, step: 1, v: 40 },
      { k: "oy", n: "Хэмжигч: Y (хойноос)", u: "%", min: 1, max: 99, step: 1, v: 48 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ хороолол", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зай эх үүсвэрээс, м", y: "LAeq, дБ(A)", type: "both", series: [{ n: "Хэмжилт (гол замаас)", c: "#dc2626" }, { n: "Онол: шугаман −3 дБ / 2×", c: "#2563eb" },
      { n: "Онол: цэгэн −6 дБ / 2× (үйлдвэр)", c: "#78716c" }] },
    cols: ["Урсгал, авто/ц", "Хурд, км/ц", "Хана, м", "Хугацаа", "Замаас, м", "LAeq, дБ(A)", "Хаалтгүй, дБ(A)", "Өртөх ≥ босго, хүн"],
    view: K.view({ w: 13, h: 9.5, target: [0, SM ? 2.2 : 1.1, -0.4], dir: [0, 0.95, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.probes = 0; X.clearRows(); X.result(null); build(true); },
    onParam(k) {
      if (k === "ox" || k === "oy") { st.probes++; probe(); X.step(1); }
      else if (k === "view") { paint(); if (P.view === "ins") X.step(3); }
      else { compute(); X.step(k === "wall" ? 3 : k === "per" ? 4 : k === "lw" ? 2 : 0); }
    },
    onAction(k) {
      if (k === "rec") { const [t1] = thr(); X.row([Math.round(+P.q * qf()), +P.v, +P.wall, night() ? "шөнө" : "өдөр", nf(sm.dR, 0), nf(sm.pl, 1), nf(sm.pf, 1), `${nfi(sm.p1)} (≥ ${t1})`]);
        st.log.push([+P.q, +P.v, +P.hv, +P.wall, +P.lw, night() ? 1 : 0, +P.hr, +sm.dR.toFixed(1), +sm.dF.toFixed(1), +(+sm.pl || 0).toFixed(2), +(+sm.pf || 0).toFixed(2), sm.p1, sm.p2]);
        if (st.log.length > 60) st.log.shift(); chart(); X.note(`Бүртгэв: ${nf(sm.pl, 1)} дБ(A), замаас ${nf(sm.dR, 0)} м`); X.step(sm.dF < 120 ? 2 : 1); }
      else if (k === "new") { st.seed = seed0(); build(true); X.note("Шинэ хороолол (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!cars || !site) return; const v = +P.v / 3.6 * 2.5, { yR, xS } = site;
      CR.forEach((c, q) => { const L0 = c.m ? S.HM : S.WM; c.s = (c.s + c.d * v * dt + L0) % L0;
        const off = c.d * 3.5, l = c.hv ? 16 : 9, w = c.hv ? 5 : 4.5, h = c.hv ? 7 : 4.5, col = c.hv ? "#f59e0b" : q % 3 ? "#e2e8f0" : "#2563eb";
        if (c.m) cars.set(q, xS + off, c.s, c.d > 0 ? Math.PI / 2 : -Math.PI / 2, l, w, h, col); else cars.set(q, c.s, yR + off, c.d > 0 ? 0 : Math.PI, l, w, h, col); });
    },
    read: () => [["Хэмжигчийн LAeq", nf(sm.pl, 1), "дБ(A)"], ["Хаалтгүй бол", nf(sm.pf, 1), "дБ(A)"], ["Хаалтын нөлөө", nf(sm.pf - sm.pl, 1), "дБ"], ["Гол замаас", nf(sm.dR, 0), "м"],
      ["Гол зам: LAeq (10 м)", nf(sm.L1, 1), "дБ(A)"], ["Туслах зам: LAeq (10 м)", nf(sm.L2, 1), "дБ(A)"], [`Өртөх ≥ ${sm.t1} дБ`, `${nfi(sm.p1)} (${nf(sm.pt ? sm.p1 / sm.pt * 100 : NaN, 0)} %)`, "хүн"],
      [`Өртөх ≥ ${sm.t2} дБ`, `${nfi(sm.p2)} (${nf(sm.pt ? sm.p2 / sm.pt * 100 : NaN, 0)} %)`, "хүн"], ["Зургийн хамгийн их", nf(sm.max, 1), "дБ(A)"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, probes: st.probes }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.probes = Math.round(num(s.probes, 0, 1e6, st.probes));
      st.log = arr(s.log, 60).filter((r) => Array.isArray(r) && r.length >= 13).map((r) => [num(r[0], 200, 3000, 1500), num(r[1], 30, 90, 60), num(r[2], 0, 30, 10), num(r[3], 0, 6, 0),
        num(r[4], 90, 120, 105), r[5] ? 1 : 0, oneOf(r[6], [1.5, 4], 4), num(r[7], 0, 1e3, 0), num(r[8], 0, 1e3, 0), num(r[9], 0, 150, 0), num(r[10], 0, 150, 0), Math.round(num(r[11], 0, 1e6, 0)),
        Math.round(num(r[12], 0, 1e6, 0))]);
      if (sd !== st.seed) { st.seed = sd; build(true); } else build(false);
    },
    dispose() {},
  };
};

/* ======================= gplan — ногоон бүс, ногоон коридор, экологийн холболт ======================= */
M.gplan = (X, K, B, G) => {
  // анги: 0 хот, 1 тариалан/задгай, 2 ой (амьдрах орчин), 3 гол, голын эрэг, 4 цэцэрлэгт хүрээлэн, 5 төлөвлөсөн ногоон
  const CN = ["Хот", "Тариалан, задгай", "Ой (амьдрах орчин)", "Гол, эргийн ургамал", "Цэцэрлэгт хүрээлэн", "Төлөвлөсөн ногоон"], CC = ["#a39e95", "#d6bf78", "#2f6b34", "#5fae8f", "#7cc46a", "#13a84a"];
  const RES = [40, 6, 1, 2, 3, 1.5], QW = [0, 0, 1, 0.8, 0.5, 0.7], COST = [300, 20, 0, 0, 0, 0], PLANT = 15, DN = { 250: "250 м (жижиг хөхтөн)", 500: "500 м (шувуу, туулай)", 1000: "1 000 м (буга, үнэг)" };
  const VN = { lu: "Газар ашиглалт", res: "Эсэргүүцлийн гадарга", imp: "Талбайн ач холбогдол (dPC)" }, IMC = ["#fef3c7", "#fcd34d", "#f59e0b", "#dc2626", "#7f1d1d"], IMB = [1, 5, 15, 30];
  const st = { seed: seed0(), cor: [], pend: null, log: [], views: ["lu"] };
  const P = X.p, SM = K.small, ov = ovl(X, K), lbl = X.label("", [0, 0, 0], { cls: "hot" }); lbl.show(false);
  const S = stage(X, K, G, { WM: 6000, HM: 3750, nw: 129, kind: "valley", relief: 140, hx: 2, tag: "Газар — дарж ногоон талбай сонгоно (коридор: 2 талбай)", pick: onPick });
  const NW = S.NW, NH = S.NH, CELL = S.cell, N = NW * NH;
  let RIV = null, LU0 = null, LU = null, UD = null, pop = 0, PT = [], PID = null, sm = {}, bl = null, trF = null, trP = null, deer = null, DR = [], corL = [], sk = "";
  function genLand() {
    const g = S.g, R = rng(st.seed ^ 0x6a2), NZ = GK.noise(st.seed ^ 0x51), F = GK.fill(g), D8d = GK.d8(F), A = GK.acc(F, D8d), sl = GK.slope(g).a; LU0 = new Uint8Array(N).fill(1);
    let best = -1, bd = Infinity; for (let k = 0; k < N; k++) { if (A.a[k] >= NW * 1.2) { LU0[k] = 3; const i = k % NW, j = (k / NW) | 0, d = Math.hypot(i - NW * 0.5, j - NH * 0.5); if (d < bd) { bd = d; best = k; } } }
    const riv = (RIV = LU0.slice()); for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) if (riv[j * NW + i] === 3) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b;
      if (ii >= 0 && jj >= 0 && ii < NW && jj < NH) LU0[jj * NW + ii] = 3; }
    const ci = best >= 0 ? best % NW : NW >> 1, cj = best >= 0 ? (best / NW) | 0 : NH >> 1, sx = 1350 / CELL, sy = 820 / CELL;
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const k = j * NW + i; if (LU0[k] === 3) continue;
      const u = Math.exp(-(((i - ci) / sx) ** 2 + ((j - cj) / sy) ** 2) / 2) + 0.22 * NZ.fbm(i / 9, j / 9, { oct: 3 });
      if (u > 0.5 && sl[k] < 9) LU0[k] = NZ.n2(i / 4 + 7, j / 4) > 0.55 ? 4 : 0;
      else if (u < 0.42 && (NZ.fbm(i / 14 + 30, j / 14 - 8, { oct: 4 }) + sl[k] / 40 > 0.44 + R() * 0.04)) LU0[k] = 2; }
    UD = edt(LU0.map((v) => (v === 0 ? 1 : 0)), NW, NH, CELL).a; pop = 0; for (let k = 0; k < N; k++) if (LU0[k] === 0) pop += 60 * S.ha;
    // барилга ба мод (3D)
    const L0 = []; for (let k = 0; k < N; k++) if (LU0[k] === 0 && R() < 0.75) { const i = k % NW, j = (k / NW) | 0, d = Math.hypot(i - ci, j - cj);
      L0.push({ x: i * CELL + (R() - 0.5) * 10, y: j * CELL + (R() - 0.5) * 10, w: 28 + R() * 10, d: 26 + R() * 10, h: (d < 6 ? 40 : d < 14 ? 22 : 10) * (0.6 + R() * 0.8), c: d < 6 ? "#a5b4c8" : "#d6cfc4" }); }
    bl.put(L0.slice(0, 900), S.T.vS * 2.2);
  }
  function apply() {
    LU = LU0.slice(); const belt = +P.belt; sm.conv = [0, 0, 0, 0, 0, 0];
    if (belt > 0) for (let k = 0; k < N; k++) if (LU[k] === 1 && UD[k] > 60 && UD[k] <= 60 + belt) { LU[k] = 5; sm.conv[1]++; }
    patches(); corL = st.cor.map(([ia, ja, ib, jb, cw]) => corridor(ia, ja, ib, jb, cw)).filter(Boolean);
    let cost = 0; for (let k = 0; k < N; k++) if (LU[k] === 5) cost += (COST[LU0[k]] + PLANT) * S.ha; sm.cost = cost;
    patches(); paint(); trees(); X.bars(st.log.slice(-8).map((r, q) => [`Х${q + 1}`, +r[6].toFixed(1), q === st.log.slice(-8).length - 1 ? "#16a34a" : "#86c86e"]));
  }
  // хамгийн бага эсэргүүцлийн зам: costDist (A талбайгаас) → B талбайн хамгийн бага нүднээс буцах
  function corridor(ia, ja, ib, jb, cw) {
    const pa = patchAt(ia, ja), pb = patchAt(ib, jb); if (pa < 0 || pb < 0 || pa === pb) return null; const cg = grid(NW, NH, 1, CELL), src = [];
    for (let k = 0; k < N; k++) { cg.a[k] = RES[LU[k]]; if (PID[k] === pa) src.push([k % NW, (k / NW) | 0]); }
    const D = costDist(cg, src).a; let k0 = -1, b0 = Infinity; for (let k = 0; k < N; k++) if (PID[k] === pb && D[k] < b0) { b0 = D[k]; k0 = k; } if (k0 < 0) return null;
    const path = [k0], rc = Math.round((cw / CELL - 1) / 2); let k = k0;
    for (let it = 0; it < N && D[k] > 0; it++) { const i = k % NW, j = (k / NW) | 0; let nk = -1, nb = D[k]; for (const [a, b] of GK.D8) { const ii = i + a, jj = j + b;
      if (ii < 0 || jj < 0 || ii >= NW || jj >= NH) continue;
      const q = jj * NW + ii; if (D[q] < nb) { nb = D[q]; nk = q; } } if (nk < 0) break; k = nk; path.push(k); }
    let len = 0; for (let q = 1; q < path.length; q++) len += Math.hypot(path[q] % NW - path[q - 1] % NW, ((path[q] / NW) | 0) - ((path[q - 1] / NW) | 0)) * CELL;
    for (const p of path) { const i = p % NW, j = (p / NW) | 0; for (let b = -rc; b <= rc; b++) for (let a = -rc; a <= rc; a++) { const ii = i + a, jj = j + b;
      if (ii < 0 || jj < 0 || ii >= NW || jj >= NH || a * a + b * b > rc * rc + 1) continue;
      const q = jj * NW + ii; if (LU[q] === 0 || LU[q] === 1) LU[q] = 5; } }
    patches(); return { path, len, cost: b0 };
  }
  function patchAt(i, j) { if (!PID) patches(); for (let r = 0; r <= 3; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const ii = i + a, jj = j + b;
    if (ii < 0 || jj < 0 || ii >= NW || jj >= NH) continue;
    const p = PID[jj * NW + ii]; if (p >= 0) return p; } return -1; }
  // ногоон талбай (8 холбоост), холболтын индекс PC = ΣΣ aᵢaⱼp*ᵢⱼ / A²; pᵢⱼ = exp(−θdᵢⱼ), θ = ln2 / тархалтын зай; p* — хамгийн их үржвэрийн зам (Флойд)
  function patches() {
    const LUc = LU || LU0, id = new Int32Array(N).fill(-1), comps = [], qq = [];
    for (let s0 = 0; s0 < N; s0++) { if (id[s0] >= 0 || !QW[LUc[s0]]) continue; const c = { n: 0, a: 0, cells: [] }; id[s0] = comps.length; qq.push(s0);
      while (qq.length) { const u = qq.pop(), i = u % NW, j = (u / NW) | 0; c.n++; c.a += QW[LUc[u]] * S.ha; c.cells.push(u);
        for (const [a, b] of GK.D8) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= NW || jj >= NH) continue; const v = jj * NW + ii; if (id[v] < 0 && QW[LUc[v]]) { id[v] = comps.length; qq.push(v); } } }
      comps.push(c); }
    const ord = comps.map((c, q) => q).filter((q) => comps[q].n >= 3).sort((a, b) => comps[b].a - comps[a].a).slice(0, 36), map = new Int32Array(comps.length).fill(-1); ord.forEach((q, r) => (map[q] = r));
    PID = new Int32Array(N).fill(-1); for (let k = 0; k < N; k++) if (id[k] >= 0) PID[k] = map[id[k]]; PT = ord.map((q) => comps[q]);
  }
  function connect() {
    const n = PT.length, th = Math.LN2 / +P.disp, AL = S.WM * S.HM / 1e4, Dm = new Float64Array(n * n).fill(Infinity);
    for (let a = 0; a < n; a++) { const m = new Uint8Array(N); for (const k of PT[a].cells) m[k] = 1; const E2 = edt(m, NW, NH, CELL).a; Dm[a * n + a] = 0;
      for (let b = 0; b < n; b++) if (b !== a) { let mn = Infinity; for (const k of PT[b].cells) if (E2[k] < mn) mn = E2[k]; Dm[a * n + b] = Math.max(0, mn - CELL); } }
    const pcOf = (skip) => { const L0 = new Float64Array(n * n); for (let q = 0; q < n * n; q++) L0[q] = Dm[q] * th;
      for (let c = 0; c < n; c++) { if (c === skip) continue; for (let a = 0; a < n; a++) { if (a === skip) continue; const ac = L0[a * n + c]; if (ac === Infinity) continue;
        for (let b = 0; b < n; b++) { const v = ac + L0[c * n + b]; if (v < L0[a * n + b]) L0[a * n + b] = v; } } }
      let s = 0; for (let a = 0; a < n; a++) { if (a === skip) continue; for (let b = 0; b < n; b++) if (b !== skip) s += PT[a].a * PT[b].a * Math.exp(-L0[a * n + b]); } return s; };
    const s = pcOf(-1); sm.pc = s / (AL * AL); sm.ec = Math.sqrt(s); sm.np = n; sm.dm = Dm;
    if (P.view === "imp") { sm.dpc = PT.map((p, q) => (s - pcOf(q)) / s * 100); } else sm.dpc = null;
    let ga = 0, gn = 0; for (let k = 0; k < N; k++) { const c = LU[k]; if (c >= 2 && c !== 3) ga += S.ha; if ((c === 4 || c === 5) && UD[k] <= 1500) gn += S.ha; } sm.green = ga / AL * 100;
      sm.gpc = pop ? gn * 1e4 / pop : NaN;
  }
  function paint() {
    connect(); const c = S.c, k = S.k, cs = CELL * k, v = P.view; let mxR = 0;
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const q = j * NW + i, u = LU[q]; let col = u === 3 && RIV[q] === 3 ? "#2563eb" : CC[u];
      if (v === "res") { const r = RES[u]; col = r2h(cmap("heat", clamp(Math.log(r) / Math.log(40), 0, 1))); mxR = Math.max(mxR, r); }
      else if (v === "imp" && sm.dpc && PID[q] >= 0) col = IMC[IMB.filter((t) => sm.dpc[PID[q]] >= t).length]; else if (v === "imp" && QW[u]) col = "#e5e7eb";
      c.fillStyle = col; c.fillRect((i - 0.5) * cs, (j - 0.5) * cs, cs + 0.7, cs + 0.7); }
    c.lineWidth = 3; c.strokeStyle = "#065f46"; c.setLineDash([8, 5]);
    for (const co of corL) { c.beginPath(); co.path.forEach((p, q) => { const x = (p % NW) * cs, y = ((p / NW) | 0) * cs; if (q) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); } c.setLineDash([]);
    if (st.pend) { const p = patchAt(st.pend[0], st.pend[1]); if (p >= 0) { c.fillStyle = "rgba(250,204,21,.55)";
      for (const q of PT[p].cells) c.fillRect((q % NW - 0.5) * cs, (((q / NW) | 0) - 0.5) * cs, cs + 0.7, cs + 0.7); } }
    S.flush(); legend();
  }
  function legend() {
    const v = P.view;
    if (v === "res") legendBox(ov, SM ? "Эсэргүүцэл" : "Амьтны шилжилтийн эсэргүүцэл (сургалтын жин)", [["Ой 1", r2h(cmap("heat", 0))], ["Ногоон 1.5", r2h(cmap("heat", 0.11))], ["Гол 2", r2h(cmap("heat", 0.19))],
      ["Тариалан 6", r2h(cmap("heat", 0.49))], ["Хот 40", r2h(cmap("heat", 1))]], SM);
    else if (v === "imp") legendBox(ov, SM ? "dPC, %" : "Талбайн ач холбогдол dPC, % (алдвал PC буурах)", [["< 1", IMC[0]], ["1–5", IMC[1]], ["5–15", IMC[2]], ["15–30", IMC[3]], ["> 30", IMC[4]]], SM);
    else legendBox(ov, SM ? "Газар ашиглалт" : "Газар ашиглалт · тасархай — коридор", [0, 1, 2, 3, 4, 5].map((q) => [CN[q].split(" (")[0].split(",")[0], CC[q]]), SM);
  }
  function trees() {
    const R = rng(st.seed ^ 0x7ee), sH = S.T.sH; let nf0 = 0, np = 0; const capF = G.low ? 260 : 480, capP = G.low ? 220 : 420;
    for (let k = 0; k < N; k++) { const u = LU[k]; if (u !== 2 && u !== 4 && u !== 5) continue; const h = (Math.imul(k, 2654435761) >>> 0) / 4294967296, i = k % NW, j = (k / NW) | 0;
      const x = i * CELL + (R() - 0.5) * CELL * 0.8, y = j * CELL + (R() - 0.5) * CELL * 0.8, lx = S.x(x), lz = S.z(y), ly = S.y(x, y);
      if (u === 2 && h < 0.42 && nf0 < capF) trF.set(nf0++, lx, ly, lz, 0.12 + R() * 0.06, 0);
      else if (u !== 2 && h < (u === 5 ? 0.7 : 0.5) && np < capP) trP.set(np++, lx, ly, lz, (u === 5 ? 0.08 : 0.11) + R() * 0.04, u === 5 ? 0.6 : 0); }
    for (let q = nf0; q < capF; q++) trF.hide(q); for (let q = np; q < capP; q++) trP.hide(q);
  }
  function onPick(x, y) {
    const i = Math.round(x / CELL), j = Math.round(y / CELL), p = patchAt(i, j);
    if (P.pk === "info") { if (p < 0) { X.note("Энд ногоон талбай алга", true); return; } const t = PT[p];
      X.note(`Талбай: ${nf(t.n * S.ha, 0)} га, чанарын жинтэй ${nf(t.a, 0)} га` + (sm.dpc ? `, dPC ${nf(sm.dpc[p], 1)} %` : ""));
      const w = S.w(x, y, 0.6); lbl.pos = [w.x, w.y, w.z]; lbl.show(true); lbl.set(`${nf(t.a, 0)} га` + (sm.dpc ? ` · dPC ${nf(sm.dpc[p], 1)} %` : "")); return; }
    if (p < 0) { X.note("Ногоон талбай (ой, гол, цэцэрлэг) дээр дарна уу", true); return; }
    if (!st.pend) { st.pend = [i, j]; paint(); X.note("Эхний талбай сонгогдлоо — холбох 2 дахь талбай дээр дарна уу"); return; }
    if (patchAt(st.pend[0], st.pend[1]) === p) { X.note("Өөр талбай сонгоно уу", true); return; }
    if (st.cor.length >= 8) { X.note("Коридор 8-аас олон байж болохгүй — «Сүүлийн коридор арилгах»", true); st.pend = null; paint(); return; }
    st.cor.push([st.pend[0], st.pend[1], i, j, +P.cw]); st.pend = null; apply(); const co = corL[corL.length - 1];
    X.note(co ? `Коридор: ${nf(co.len, 0)} м, EC ${nf(sm.ec, 0)} га` : "Коридор үүсгэж чадсангүй"); X.step(2);
  }
  // хамгийн үр ашигтай коридор: aᵢ·aⱼ·(1 − p*ᵢⱼ) / (dᵢⱼ + нүд) хамгийн их хос
  function suggest() {
    const n = PT.length, th = Math.LN2 / +P.disp, Dm = sm.dm; let best = null, bv = 0;
    for (let a = 0; a < Math.min(n, 12); a++) for (let b = a + 1; b < Math.min(n, 12); b++) { const d = Dm[a * n + b]; if (!(d > 0) || d > 3000) continue;
      const v = PT[a].a * PT[b].a * (1 - Math.exp(-th * d)) / (d + CELL);
      if (v > bv) { bv = v; best = [a, b]; } }
    if (!best) { X.note("Холбох тохиромжтой хос олдсонгүй", true); return; } if (st.cor.length >= 8) { X.note("Коридор 8-аас олон байж болохгүй", true); return; }
    const ca = PT[best[0]].cells[0], cb = PT[best[1]].cells[0]; st.cor.push([ca % NW, (ca / NW) | 0, cb % NW, (cb / NW) | 0, +P.cw]); apply(); X.note(`Санал болгосон коридор нэмэв — EC ${nf(sm.ec, 0)} га`); X.step(2);
  }
  function build(regen) {
    if (regen || !S.g) S.build(st.seed);
    if (!bl) { bl = S.blds(900); trF = G.trees(G.low ? 260 : 480, { kind: "larch", parent: S.T.g }); trP = G.trees(G.low ? 220 : 420, { kind: "broad", parent: S.T.g });
      deer = G.parts(40, { size: 0.16, color: "#92400e", parent: S.T.g }); }
    if (regen || sk !== String(st.seed)) { sk = String(st.seed); LU = null; PID = null; genLand(); patches(); initDeer(); }
    apply();
  }
  function initDeer() { const R = rng(st.seed ^ 0xdee), G2 = []; for (let k = 0; k < N; k++) if (LU0[k] === 2) G2.push(k);
    DR = Array.from({ length: 40 }, () => { const k = G2.length ? G2[Math.floor(R() * G2.length)] : 0;
    return { k, n: k, t: 1, r: rng((k * 7 + 1) >>> 0) }; }); }
  function score() {
    const Lg = st.log, belts = uniq(Lg.map((r) => r[0])), disps = uniq(Lg.map((r) => r[2])); let gain = NaN;
    for (const a of Lg) for (const b of Lg) if (a[3] === 0 && b[3] > 0 && a[2] === b[2] && a[0] === b[0]) { const g = (b[6] - a[6]) / a[6] * 100; if (!(g <= gain)) gain = g; }
    const c1 = belts.length >= 2, c2 = gain > 0, c3 = disps.length >= 2, c4 = Lg.length >= 3, c5 = Lg.some((r) => r[8] >= 9), c6 = st.views.includes("imp");
    const sc = (c1 ? 20 : 0) + (c2 ? 25 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 10 : 0) + (c6 ? 15 : 0), bst = Lg.slice().sort((a, b) => b[6] / Math.max(1, b[9]) - a[6] / Math.max(1, a[9]))[0];
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Ногоон бүсийн 2+ өргөнийг харьцуулсан (20)<br>${ok(c2)} Коридор нэмэхэд холболт (EC) өссөн (25)${c2 ? ` — +${nf(gain, 0)} % (ижил бүс, ижил зүйл)` : ""}<br>` +
      `${ok(c3)} 2+ тархалтын зайгаар (зүйлээр) үнэлсэн (15) — зай богино зүйлд холболт бага<br>${ok(c4)} ${Lg.length} хувилбар бүртгэсэн (≥ 3, 15)<br>` +
      `${ok(c5)} Нэг хүнд ногдох ногоон ≥ 9 м² (ДЭМБ-ийн доод түвшин) хувилбар бий (10)<br>${ok(c6)} Талбайн ач холбогдлыг (dPC) шинжилсэн (15)<br>` +
      (bst ? `Зардлын үр ашигтай хувилбар: бүс ${bst[0]} м, ${bst[3]} коридор — EC ${nf(bst[6], 0)} га, зардал ${nf(bst[9] / 1000, 1)} тэрбум ₮ (сургалтын).` : ""));
    X.step(4);
  }
  return {
    title: "Хотын ногоон бүсийн төлөвлөлт: ногоон бүс, коридор, экологийн холболт",
    goal: "Хотыг тойрсон <b>ногоон бүс</b>, ойн талбайг холбох <b>ногоон коридор</b>-ыг төлөвлөж, <b>экологийн холболт</b>-ыг (PC, EC индекс) амьтны тархалтын зайгаар тооцох; " +
      "талбай бүрийн <b>ач холбогдол (dPC)</b>-ыг тодорхойлж, нэг хүнд ногдох ногоон талбай ба газрын зардлаар <b>хувилбаруудыг харьцуулах</b>.",
    kit: ["Хөндий дэх хот 6.0 × 3.75 км (зохиомол, seed)", "Газар ашиглалт: хот, тариалан, ой, гол, цэцэрлэг", "Ногоон бүс 0–1 500 м, коридорын өргөн 50–300 м",
      "Хамгийн бага эсэргүүцлийн зам (Дийкстра)", "PC, EC, dPC индекс (Флойдын алгоритм)", "Мод, амьтны шилжилт (3D)"],
    theory: "<b>Холболтын магадлалын индекс</b> (Саура, Паскуаль-Хортал 2007): PC = ΣᵢΣⱼ aᵢ·aⱼ·p*ᵢⱼ / A<sub>L</sub>², aᵢ — талбайн (чанарын жинтэй) талбай, A<sub>L</sub> — нийт газар; " +
      "pᵢⱼ = e<sup>−θdᵢⱼ</sup> (dᵢⱼ — захаас зах хүртэлх зай, θ = ln2 / тархалтын зай), p*ᵢⱼ — дамжин өнгөрөх хамгийн их магадлал. <b>EC</b> = √(ΣΣ aᵢaⱼp*ᵢⱼ) — " +
      "«эквивалент холбогдсон талбай» (га). <b>dPC</b> = (PC − PC<sub>талбайгүй</sub>) / PC × 100 %.<br><b>Коридор:</b> эсэргүүцлийн гадарга (ой 1 … хот 40 — сургалтын жин) дээр " +
      "хамгийн бага хуримтлагдсан эсэргүүцлийн зам. <b>Ногоон бүс</b> — хотын захаас 60 м-ийн цаана тариаланг ногоон болгоно (хотын тэлэлтийг хязгаарлана).<br>" +
      "Лавлах: ДЭМБ — нэг хүнд ≥ 9 м² хотын ногоон талбай. Газар, мод тарих зардал (сая ₮/га), хүн ам (60 хүн/га) — сургалтын утга.",
    safety: "Компьютерийн ажил. Хээрийн судалгаанд ой, голын эрэг дагуу 2+ хүнтэй явж, зэрлэг амьтны мөр, үүрэнд хүрэхгүй; голын эрэг нурах, үерийн үед ойртохгүй. " +
      "Бодит төлөвлөлтөд зүйлийн судалгаа, газар өмчлөгчийн эрх, усны хамгаалалтын бүсийн хуулийг заавал тусгана.",
    steps: ["Газар ашиглалт ба ногоон талбайнуудыг харж, одоогийн EC, нэг хүнд ногдох ногоон талбайг уншина.", "Ногоон бүсийн өргөнийг (0 → 500 → 1 000 м) сольж «Хувилбар бүртгэх».",
      "«Коридор» горимоор 2 ойн талбай дээр дарж (эсвэл «Санал болгох коридор») коридор нэмнэ.", "Тархалтын зайг (зүйл) сольж, «Талбайн ач холбогдол» зураглалаар чухал талбайг тодорхойлно.",
      "«Дүгнэлт» — хувилбарын харьцуулалт."],
    params: [
      { k: "belt", n: "Ногоон бүсийн өргөн", u: "м", min: 0, max: 1500, step: 100, v: 0 },
      { k: "cw", n: "Шинэ коридорын өргөн", u: "м", min: 50, max: 300, step: 50, v: 150 },
      { k: "disp", n: "Тархалтын зай (зүйл)", opts: Object.entries(DN).map(([k, v]) => [+k, v]), v: 500 },
      { k: "view", n: "Зураглал", opts: Object.entries(VN), v: "lu" },
      { k: "pk", n: "Гадаргад дарахад", opts: [["cor", "Коридор: 2 талбай сонгох"], ["info", "Талбайн мэдээлэл"]], v: "cor" },
    ],
    actions: [{ k: "rec", n: "Хувилбар бүртгэх", icon: "rec", pri: true }, { k: "sug", n: "Санал болгох коридор", icon: "plus" }, { k: "undo", n: "Сүүлийн коридор арилгах", icon: "x" },
      { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хувилбар", y: "EC, га", type: "line", series: [] },
    cols: ["Ногоон бүс, м", "Коридор", "Тархалт, м", "Талбай", "Ногоон, %", "EC, га", "PC × 10⁻³", "м²/хүн", "Зардал, тэрбум ₮"],
    view: K.view({ w: 13, h: 8.4, target: [0, SM ? 1.9 : 0.75, 0.3], dir: [0.1, 1.05, 1] }),
    reset() { st.seed = seed0(); st.cor = []; st.pend = null; st.log = []; st.views = [P.view]; X.clearRows(); X.result(null); X.bars([]); build(true); },
    onParam(k) {
      if (k === "pk") { st.pend = null; paint(); X.note(P.pk === "cor" ? "Холбох 2 ногоон талбай дээр дараалан дарна уу" : "Талбай дээр дарж мэдээллийг уншина"); return; }
      if (k === "view") { if (!st.views.includes(P.view)) st.views.push(P.view); paint(); if (P.view === "imp") X.step(3); return; }
      if (k === "disp") { paint(); X.step(3); return; }
      if (k === "cw") return; apply(); X.step(1);
    },
    onAction(k) {
      if (k === "rec") { const gp = sm.gpc; X.row([+P.belt, st.cor.length, +P.disp, sm.np, nf(sm.green, 1), nf(sm.ec, 0), nf(sm.pc * 1e3, 3), nf(gp, 1), nf(sm.cost / 1000, 2)]);
        st.log.push([+P.belt, +P.cw, +P.disp, st.cor.length, sm.np, +(+sm.green || 0).toFixed(2), +(+sm.ec || 0).toFixed(1), +(+sm.pc || 0).toFixed(6), +(+gp || 0).toFixed(2), +(+sm.cost || 0).toFixed(0)]);
        if (st.log.length > 40) st.log.shift(); X.bars(st.log.slice(-8).map((r, q, a) => [`Х${q + 1}`, +r[6].toFixed(1), q === a.length - 1 ? "#16a34a" : "#86c86e"]));
        X.note(`Хувилбар бүртгэв: EC ${nf(sm.ec, 0)} га, ногоон ${nf(gp, 1)} м²/хүн`); X.step(1); }
      else if (k === "sug") suggest();
      else if (k === "undo") { if (st.cor.length) { st.cor.pop(); apply(); X.note("Сүүлийн коридорыг арилгав"); } else X.note("Коридор алга", true); }
      else if (k === "new") { st.seed = seed0(); st.cor = []; st.pend = null; build(true); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!deer || !LU) return; 
      DR.forEach((d, q) => { d.t += dt * 1.6; if (d.t >= 1) { d.k = d.n; d.t = 0; const i = d.k % NW, j = (d.k / NW) | 0, opt = [], out = [];
        for (const [a, b] of GK.D8) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= NW || jj >= NH) continue; const v = jj * NW + ii; (QW[LU[v]] ? opt : out).push(v); }
        d.n = opt.length ? opt[Math.floor(d.r() * opt.length)] : out.length && d.r() < 0.05 ? out[Math.floor(d.r() * out.length)] : d.k; }
        const x0 = (d.k % NW) * CELL, y0 = ((d.k / NW) | 0) * CELL, x1 = (d.n % NW) * CELL, y1 = ((d.n / NW) | 0) * CELL, x = x0 + (x1 - x0) * d.t, y = y0 + (y1 - y0) * d.t;
        deer.set(q, S.x(x), S.y(x, y) + 0.08, S.z(y)); });
      deer.flush();
    },
    read: () => [["Ногоон талбай (ой, цэцэрлэг, төлөвлөсөн)", nf(sm.green, 1), "%"], ["Ногоон талбайн тоо", String(sm.np ?? "—")], ["Холболт EC", nf(sm.ec, 0), "га"],
      ["PC × 10⁻³", nf(sm.pc * 1e3, 3)], ["Нэг хүнд ногдох ногоон (хотоос ≤ 1.5 км)", nf(sm.gpc, 1), "м²"], ["Коридор", `${st.cor.length} (${nf(corL.reduce((s, c) => s + c.len, 0) / 1000, 1)} км)`],
      ["Газар, мод тарих зардал", nf(sm.cost / 1000, 2), "тэрбум ₮"], ["Хотын хүн ам", nfi(pop), "хүн"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, cor: st.cor, log: st.log, views: st.views }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.pend = null;
      st.cor = arr(s.cor, 8).filter((c) => Array.isArray(c) && c.length >= 5).map((c) => [Math.round(num(c[0], 0, NW - 1, 0)), Math.round(num(c[1], 0, NH - 1, 0)), Math.round(num(c[2], 0, NW - 1, 0)),
        Math.round(num(c[3], 0, NH - 1, 0)), num(c[4], 50, 300, 150)]);
      st.views = uniq(arr(s.views, 5).filter((v) => v in VN)); if (!st.views.length) st.views = [P.view];
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 10).map((r) => [num(r[0], 0, 1500, 0), num(r[1], 50, 300, 150), oneOf(r[2], [250, 500, 1000], 500),
        Math.round(num(r[3], 0, 8, 0)), Math.round(num(r[4], 0, 100, 0)), num(r[5], 0, 100, 0), num(r[6], 0, 1e6, 0), num(r[7], 0, 1, 0), num(r[8], 0, 1e4, 0), num(r[9], 0, 1e9, 0)]);
      if (sd !== st.seed) { st.seed = sd; build(true); } else build(false);
    },
    dispose() {},
  };
};

/* ======================= sustain — тогтвортой хотын хувилбар ======================= */
M.sustain = (X, K, B, G) => {
  // анги: 0 хотгүй, 1 орон сууц, 2 ажлын байр (оффис, үйлдвэр), 3 үйлчилгээ (дэлгүүр, сургууль, эмнэлэг), 4 ногоон
  const UN = ["Хотгүй газар", "Орон сууц", "Ажлын байр", "Үйлчилгээ", "Ногоон"], UC = ["#e7e2cf", "#f1d9a6", "#7c8fb3", "#f97316", "#4ade80"];
  const FUEL = { coal: ["Түүхий нүүрс (зуух)", 0.6], chp: ["Дулааны цахилгаан станц (төвлөрсөн)", 0.36], ren: ["Сэргээгдэх (нар, дулааны насос)", 0.08] }, FK = Object.keys(FUEL);
  const POP = 150000, TRIPS = 2.2, OCC = 1.4, EFC = 0.19, EFB = 0.07, AX = ["Нягт", "Холимог", "15 мин", "Ногоон", "Нийтийн тээвэр", "CO₂ бага"];
  const VN = { use: "Газар ашиглалт", w15: "15 минутын хот", ent: "Холимог ашиглалт (энтропи)" }, EC5 = ["#440154", "#3b528b", "#21918c", "#5ec962", "#fde725"];
  const st = { seed: seed0(), log: [], views: ["use"] };
  const P = X.p, SM = K.small, ov = ovl(X, K);
  const S = stage(X, K, G, { WM: 12000, HM: 7500, nw: 97, relief: 40, hx: 3, tag: "Хотын загвар (тархмал ↔ нягт)" });
  const NW = S.NW, NH = S.NH, CELL = S.cell, N = NW * NH;
  let U = null, PP = null, NZ = null, CX = 0, CY = 0, sm = {}, bl = null, trs = null, cars = null, lines = [], brd = null, LN = [], CRS = [], ENT = null, OK15 = null, sk = "";
  function layout() {
    const dens = +P.dens, mix = +P.mix / 100, gs = +P.green / 100, nC = Math.min(N - 10, Math.round(POP / dens / S.ha)), amp = 0.15 + 0.75 * (1 - (dens - 25) / 125), sc = new Float32Array(N);
    for (let k = 0; k < N; k++) { const i = k % NW, j = (k / NW) | 0, dx = (i * CELL - CX) / 1.6, dy = j * CELL - CY; sc[k] = -Math.hypot(dx, dy) / 4000 + amp * NZ.fbm(i / 7, j / 7, { oct: 3 }); }
    const ord = Array.from(sc.keys()).sort((a, b) => sc[b] - sc[a]); U = new Uint8Array(N); const urb = ord.slice(0, nC); for (const k of urb) U[k] = 1;
    const cen = (k) => { const i = k % NW, j = (k / NW) | 0; return 1 - Math.hypot((i * CELL - CX) / 1.6, j * CELL - CY) / 6000; };
    const pick = (share, salt, w) => { const s = urb.filter((k) => U[k] === 1).map((k) => [k, (1 - w) * cen(k) + w * (0.5 + 0.5 * NZ.n2((k % NW) / 3 + salt, ((k / NW) | 0) / 3 - salt))]).sort((a, b) => b[1] - a[1]);
      return s.slice(0, Math.round(share * nC)).map((q) => q[0]); };
    for (const k of pick(gs, 41, 0.85)) U[k] = 4; for (const k of pick(0.16, 7, mix)) U[k] = 2; for (const k of pick(0.05, 19, 0.25 + 0.75 * mix)) U[k] = 3;
    const nRes = urb.filter((k) => U[k] === 1).length; PP = new Float32Array(N); for (const k of urb) if (U[k] === 1) PP[k] = POP / Math.max(1, nRes);
    sm.nC = nC; sm.nRes = nRes; sm.area = nC * S.ha; sm.rx = Math.sqrt(nC * CELL * CELL / (1.6 * Math.PI)) * 0.95;
  }
  function indicators() {
    const dens = +P.dens, area = sm.area, pt = +P.pt, fuel = FUEL[P.fuel][1];
    sm.lpc = area * 1e4 / POP; sm.netd = POP / Math.max(1, sm.nRes * S.ha); sm.gpc = +P.green / 100 * area * 1e4 / POP; sm.road = area / 100 * 14 * 1000 / POP;
    // 15 минутын хот: үйлчилгээ ба ногоон хүртэлх шулуун зай × 1.25 ≤ 1 200 м (80 м/мин × 15)
    const mk = (c) => edt(U.map((v) => (v === c ? 1 : 0)), NW, NH, CELL).a, ds = mk(3), dg = mk(4), dj = mk(2); OK15 = new Uint8Array(N); let p15 = 0, pj = 0;
    for (let k = 0; k < N; k++) if (U[k] === 1) { const okk = ds[k] * 1.25 <= 1200 && dg[k] * 1.25 <= 1200; OK15[k] = okk ? 1 : 2; if (okk) p15 += PP[k]; if (dj[k] * 1.25 <= 1200) pj += PP[k]; }
    sm.p15 = p15 / POP * 100; sm.pj = pj / POP * 100;
    // нийтийн тээвэр: төвөөс цацрагаар pt шугам → 400 м доторх хүн ам
    LN = []; for (let q = 0; q < pt; q++) { const a = q * Math.PI * 2 / Math.max(1, pt) + 0.35, pl = [[CX, CY]]; for (let r = 300; r < 9000; r += 300) { const x = CX + Math.cos(a) * r * 1.6, y = CY + Math.sin(a) * r;
      if (x < 0 || y < 0 || x > S.WM || y > S.HM || r > sm.rx) break; pl.push([x, y]); } if (pl.length > 2) LN.push(pl); }
    const tm = new Uint8Array(N); for (const pl of LN) for (const p of resample(pl, 100)) tm[S.idx(p[0], p[1])] = 1; const dt = LN.length ? edt(tm, NW, NH, CELL).a : null; let pc = 0;
    if (dt) for (let k = 0; k < N; k++) if (U[k] === 1 && dt[k] * 1.2 <= 400) pc += PP[k]; sm.ptc = pc / POP * 100;
    // энтропи: 4 × 4 нүд (500 м) хөрш бүрт 4 ангийн хувь → H / ln 4, хүн амаар жинлэнэ
    ENT = new Float32Array(N).fill(NaN); let es = 0, ew = 0;
    for (let tj = 0; tj < NH; tj += 4) for (let ti = 0; ti < NW; ti += 4) { const c = [0, 0, 0, 0, 0]; let n = 0, pp = 0;
      for (let j = tj; j < Math.min(NH, tj + 4); j++) for (let i = ti; i < Math.min(NW, ti + 4); i++) { const k = j * NW + i; if (U[k]) { c[U[k]]++; n++; pp += PP[k]; } } if (!n) continue;
      let h = 0; for (let q = 1; q < 5; q++) if (c[q]) { const p = c[q] / n; h -= p * Math.log(p); } h /= Math.log(4);
      for (let j = tj; j < Math.min(NH, tj + 4); j++) for (let i = ti; i < Math.min(NW, ti + 4); i++) if (U[j * NW + i]) ENT[j * NW + i] = h; es += h * pp; ew += pp; }
    sm.ent = ew ? es / ew : NaN;
    // аялал: 500 м-ийн бүсүүдээр гравитацын хуваарилалт Pᵢⱼ ∝ Jⱼ·e^(−βd), β = 0.35 /км
    const Z = []; for (let tj = 0; tj < NH; tj += 4) for (let ti = 0; ti < NW; ti += 4) { let p = 0, jb = 0, cov = 0; for (let j = tj; j < Math.min(NH, tj + 4); j++) for (let i = ti; i < Math.min(NW, ti + 4); i++) {
      const k = j * NW + i; p += PP[k]; if (U[k] === 2) jb++; if (U[k] === 3) jb += 0.5; if (dt && U[k] === 1 && dt[k] * 1.2 <= 400) cov += PP[k];
        } if (p || jb) Z.push({ x: (ti + 1.5) * CELL, y: (tj + 1.5) * CELL, p, jb, cov: p ? cov / p : 0 }); }
    let car = 0, bus = 0, wlk = 0, tl = 0;
    for (const a of Z) { if (!a.p) continue; let sw = 0; const W0 = Z.map((b) => { const d = Math.max(0.35, Math.hypot(a.x - b.x, a.y - b.y) / 1000 * 1.3); const w = b.jb * Math.exp(-0.35 * d); sw += w; return [w, d];
      });
      if (!sw) continue; for (const [w, d] of W0) { if (!w) continue; const f = w / sw * a.p, sh = d <= 1.5 ? [0.7, 0, 0.3] : [0, a.cov * 0.45 + 0.06, 0], c = d <= 1.5 ? sh[2] : 1 - sh[1] - 0.04;
        wlk += f * sh[0]; bus += f * sh[1] * d; car += f * c * d; tl += f * d; } }
    sm.trip = tl / POP; sm.vkt = TRIPS * car / POP / OCC; sm.walk = wlk / POP * 100; sm.bpk = TRIPS * bus / POP;
    sm.co2t = (sm.vkt * EFC + sm.bpk * EFB) * 365 / 1000;
    const apt = clamp((dens - 25) / 90, 0, 1), dem = 300 * (1 - apt) + 170 * apt, loss = P.fuel === "chp" ? clamp(0.08 + 0.02 * sm.road, 0.08, 0.3) : 0;
    sm.heat = dem; sm.loss = loss * 100; sm.co2h = 22 * dem * fuel * (1 + loss) / 1000; sm.co2 = sm.co2t + sm.co2h;
    const n = [clamp((dens - 25) / 100, 0, 1), clamp(sm.ent / 0.8, 0, 1), sm.p15 / 100, clamp(sm.gpc / 20, 0, 1), sm.ptc / 100, clamp(1 - (sm.co2 - 1) / 6, 0, 1)];
    sm.ax = n; sm.idx = n.reduce((a, b) => a + b, 0) / n.length * 100;
  }
  function paint() {
    const c = S.c, k = S.k, cs = CELL * k, v = P.view; c.fillStyle = UC[0]; c.fillRect(0, 0, S.CW, S.CH);
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const q = j * NW + i, u = U[q]; if (!u) continue; let col = UC[u];
      if (v === "w15" && u === 1) col = OK15[q] === 1 ? "#22c55e" : "#ef4444"; else if (v === "w15" && u !== 3) col = u === 4 ? "#a7f3d0" : "#cbd5e1";
      else if (v === "ent") { const e = ENT[q]; col = e === e ? EC5[Math.min(4, Math.floor(e * 5))] : "#cbd5e1"; }
      c.fillStyle = col; c.fillRect((i - 0.5) * cs, (j - 0.5) * cs, cs + 0.7, cs + 0.7); }
    c.strokeStyle = "#dc2626"; c.lineWidth = 4; for (const pl of LN) { c.beginPath(); pl.forEach(([x, y], q) => (q ? c.lineTo(x * k, y * k) : c.moveTo(x * k, y * k))); c.stroke(); }
    S.flush(); legend();
  }
  function legend() {
    const v = P.view;
    if (v === "w15") legendBox(ov, SM ? "15 минутын хот" : `15 минутын хот: үйлчилгээ + ногоон ≤ 1.2 км (${nf(sm.p15, 0)} %)`, [["Хангасан", "#22c55e"], ["Хангаагүй", "#ef4444"], ["Үйлчилгээ", UC[3]], ["Ногоон",
      "#a7f3d0"]], SM);
    else if (v === "ent") legendBox(ov, SM ? "Энтропи" : `Холимог ашиглалт H/ln4 (дундаж ${nf(sm.ent, 2)})`, ["0–0.2", "0.2–0.4", "0.4–0.6", "0.6–0.8", "0.8–1"].map((t, q) => [t, EC5[q]]), SM);
    else legendBox(ov, SM ? "Газар ашиглалт" : "Газар ашиглалт · улаан — нийтийн тээврийн шугам", UN.slice(1).map((t, q) => [t, UC[q + 1]]), SM);
  }
  function board() {
    const c = brd.ctx, W = brd.cw, H = brd.ch, cx = W * 0.3, cy = H * 0.56, R = H * 0.34; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#0f172a"; c.font = FNT(30, 800); c.textAlign = "left"; c.textBaseline = "top"; c.fillText("Тогтвортой хотын үзүүлэлтийн самбар", 24, 16);
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 1.5; for (let r = 1; r <= 4; r++) { c.beginPath(); for (let q = 0; q <= 6;
      q++) { const a = -Math.PI / 2 + q * Math.PI / 3, x = cx + Math.cos(a) * R * r / 4, y = cy + Math.sin(a) * R * r / 4;
      if (q) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
    c.font = FNT(19, 700); c.fillStyle = "#334155"; AX.forEach((t, q) => { const a = -Math.PI / 2 + q * Math.PI / 3; c.textAlign = Math.cos(a) > 0.3 ? "left" : Math.cos(a) < -0.3 ? "right" : "center";
      c.textBaseline = Math.sin(a) > 0.3 ? "top" : Math.sin(a) < -0.3 ? "bottom" : "middle"; c.fillText(t, cx + Math.cos(a) * (R + 10), cy + Math.sin(a) * (R + 10)); });
    const poly = (n, col, fill) => { c.beginPath(); n.forEach((v, q) => { const a = -Math.PI / 2 + q * Math.PI / 3, x = cx + Math.cos(a) * R * v, y = cy + Math.sin(a) * R * v; if (q) c.lineTo(x, y); else c.moveTo(x, y);
      });
      c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } c.strokeStyle = col; c.lineWidth = 3; c.stroke(); };
    const old = st.log.slice(-3); old.forEach((r, q) => poly(r.slice(12, 18), ["#94a3b8", "#a78bfa", "#f59e0b"][q], null)); poly(sm.ax, "#16a34a", "rgba(34,197,94,.25)");
    const rows = [["Нягт (бохир)", `${P.dens} хүн/га`], ["Газар / хүн", `${nf(sm.lpc, 0)} м²`], ["15 минутын хот", `${nf(sm.p15, 0)} %`], ["Холимог (энтропи)", nf(sm.ent, 2)],
      ["Ногоон / хүн", `${nf(sm.gpc, 1)} м²`], ["Нийтийн тээврийн хамралт", `${nf(sm.ptc, 0)} %`], ["Авто км / хүн / өдөр", nf(sm.vkt, 1)], ["CO₂ тээвэр + дулаан", `${nf(sm.co2, 2)} т/хүн/жил`],
      ["Зам, шугам / хүн", `${nf(sm.road, 1)} м`], ["Нэгдсэн индекс", `${nf(sm.idx, 0)} / 100`]];
    c.textBaseline = "middle"; rows.forEach(([a, b], q) => { const y = 90 + q * 40; c.fillStyle = q % 2 ? "#f1f5f9" : "#e2e8f0"; c.fillRect(W * 0.58, y - 18, W * 0.4, 36); c.fillStyle = "#334155"; c.font = FNT(19, 600);
      c.textAlign = "left"; c.fillText(a, W * 0.59, y); c.fillStyle = q === 9 ? "#15803d" : "#0f172a"; c.font = FNT(20, 800); c.textAlign = "right"; c.fillText(b, W * 0.97, y); });
    c.font = FNT(16, 600); c.fillStyle = "#64748b"; c.textAlign = "left"; c.textBaseline = "bottom"; c.fillText("Ногоон — одоогийн хувилбар; бусад — сүүлийн бүртгэлүүд", 24, H - 10); brd.dirty();
  }
  function place3d() {
    const L0 = [], R = rng(st.seed ^ 0xb1d), dens = +P.dens, apt = clamp((dens - 25) / 90, 0, 1); let nt = 0; const capT = G.low ? 300 : 700;
    for (let k = 0; k < N; k++) { const u = U[k]; if (!u) continue; const i = k % NW, j = (k / NW) | 0, x = i * CELL, y = j * CELL;
      if (u === 4) { if (nt < capT && R() < 0.8) trs.set(nt++, S.x(x + (R() - 0.5) * 60), S.y(x, y), S.z(y + (R() - 0.5) * 60), 0.07 + R() * 0.04, 0); continue; }
      const cn = 1 - Math.hypot((x - CX) / 1.6, y - CY) / 6000, h = u === 2 ? 12 + 50 * Math.max(0, cn) * (1 - +P.mix / 150) * (0.6 + R() * 0.8) : u === 3 ? 9 : R() < apt ? 9 + dens * 0.25 * (0.6 + R() * 0.7) : 5;
      const w = u === 1 && h <= 5 ? 50 : 80; L0.push({ x, y, w: w * (0.85 + R() * 0.25), d: w * (0.8 + R() * 0.25), h, c: u === 1 ? (h <= 5 ? "#f5e6c8" : "#e7d3b0") : UC[u] }); }
    bl.put(L0.slice(0, 3000), 0.0105); for (let q = nt; q < capT; q++) trs.hide(q);
    LN.forEach((pl, q) => { const pts = resample(pl, 150).map((p) => [p[0] / CELL, p[1] / CELL]); if (!lines[q]) lines[q] = S.T.line(pts, "#dc2626", { max: 80, r: 0.04, lift: 0.06 }); else lines[q].set(pts); });
    for (let q = LN.length; q < lines.length; q++) lines[q].set([]);
    const ncar = Math.round(clamp(sm.vkt / 14, 0.05, 1) * 30); CRS = []; for (let q = 0; q < 30; q++) { if (q < ncar) CRS.push({ a: q * 2.399, s: R(), v: 0.04 + R() * 0.04 }); else cars.hide(q); }
  }
  function compute() { layout(); indicators(); paint(); place3d(); board(); }
  function build(regen) {
    if (regen || !S.g) S.build(st.seed);
    if (!bl) { bl = S.blds(3000); trs = G.trees(G.low ? 300 : 700, { kind: "broad", parent: S.T.g }); cars = S.cars(30, 0.0105);
      brd = G.board(1024, 520, { w: SM ? 5.6 : 7, at: [0, 0, -S.T.D / 2 - 0.6], tilt: 0, title: "Үзүүлэлтийн самбар" }); }
    if (regen || sk !== String(st.seed)) { sk = String(st.seed); NZ = GK.noise(st.seed ^ 0x5a5); const R = rng(st.seed ^ 0xce); CX = S.WM * (0.46 + R() * 0.08); CY = S.HM * (0.46 + R() * 0.08); }
    compute();
  }
  function preset(d, m, p, g) { X.setParam("dens", d); X.setParam("mix", m); X.setParam("pt", p); X.setParam("green", g); compute(); }
  function score() {
    const Lg = st.log, sp = Lg.some((r) => r[0] <= 40), cp = Lg.some((r) => r[0] >= 100), mixs = Lg.map((r) => r[1]), fu = uniq(Lg.map((r) => r[4])), pts = uniq(Lg.map((r) => r[2]));
    const co = Lg.map((r) => r[9]), cmax = Math.max(...co), cmin = Math.min(...co), red = Lg.length >= 2 && cmax > 0 ? (1 - cmin / cmax) * 100 : NaN;
    const c1 = sp && cp, c2 = Lg.length >= 2 && Math.max(...mixs) - Math.min(...mixs) >= 40, c3 = fu.length >= 2, c4 = pts.length >= 2, c5 = red >= 40, c6 = Lg.some((r) => r[10] >= 70 && r[7] >= 9);
    const sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 15 : 0) + (c6 ? 20 : 0);
    const a = Lg.filter((r) => r[0] <= 40)[0], b = Lg.filter((r) => r[0] >= 100)[0];
    const t1 = c1 ? ` — тархмал ${a[0]} хүн/га: газар ${nf(a[5], 0)} м²/хүн, авто ${nf(a[8], 1)} км/хүн/өдөр, CO₂ ${nf(a[9], 2)} т; нягт ${b[0]} хүн/га: ${nf(b[5], 0)} м², ${nf(b[8], 1)} км, ${nf(b[9], 2)} т` : "";
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Тархмал (≤ 40 хүн/га) ба нягт (≥ 100 хүн/га) хувилбарыг харьцуулсан (25)${t1}<br>` +
      `${ok(c2)} Холимог ашиглалтыг ≥ 40 нэгжээр өөрчилсөн (15)<br>${ok(c3)} 2+ дулааны эх үүсвэрээр үнэлсэн (15)<br>${ok(c4)} Нийтийн тээврийн шугамын тоог өөрчилсөн (10)<br>` +
      `${ok(c5)} Хамгийн муу ба сайн хувилбарын CO₂ зөрүү ≥ 40 % (15)${red === red ? ` — ${nf(red, 0)} %` : ""}<br>${ok(c6)} Индекс ≥ 70 ба ногоон ≥ 9 м²/хүн (ДЭМБ) хувилбар (20)<br>` +
      `Лавлах: Ньюман, Кенворти (1989) — хотын нягт буурахад нэг хүний тээврийн эрчим хүч гипербол хэлбэрээр өснө; 15 минутын хот — өдөр тутмын үйлчилгээ явганаар ≤ 15 мин.`);
    X.step(4);
  }
  return {
    title: "Хотын тогтвортой хөгжлийн загвар: нягт ба тархмал хотын хувилбар",
    goal: "Ижил хүн амтай (150 мян.) хотын <b>нягт ба тархмал</b> хувилбарыг загварчилж <b>газар</b>, <b>тээвэр</b> (аяллын урт, авто км), <b>эрчим хүч ба CO₂</b>, " +
      "<b>ногоон талбай</b>, <b>холимог ашиглалт</b>, <b>15 минутын хот</b>, нийтийн тээврийн хамралтын үзүүлэлтийг тооцож, үзүүлэлтийн самбараар хувилбаруудыг харьцуулах.",
    kit: ["Хот 12 × 7.5 км, 150 000 хүн (зохиомол, seed)", "Нягт 25–150 хүн/га, холимог ашиглалт, ногоон хувь", "Нийтийн тээврийн шугам 0–6", "Дулааны эх үүсвэр 3 төрөл",
      "Гравитацын аяллын загвар, 15 минутын шинжилгээ", "3D хот ба үзүүлэлтийн самбар (радар)"],
    theory: "<b>Газар / хүн</b> = талбай / хүн ам. <b>Холимог байдал</b>: 500 м хөрш бүрт H = −Σ pᵢ ln pᵢ / ln 4 (4 анги), 1 = төгс холимог.<br>" +
      "<b>15 минутын хот:</b> орон сууцнаас үйлчилгээ ба ногоон талбай хүртэл явганаар ≤ 15 мин (80 м/мин × 15 = 1 200 м; гудамжны тойруу 1.25).<br>" +
      "<b>Аялал (гравитацын загвар):</b> Pᵢⱼ ∝ Jⱼ·e<sup>−βd</sup>, β = 0.35 /км; ≤ 1.5 км — 70 % явган/дугуй; урт аялал — нийтийн тээвэр (400 м хамралттай бол 45 %), бусад нь авто. " +
      "Авто км = 2.2 аялал × автоны хувь × зай / 1.4 хүн.<br><b>CO₂:</b> авто 0.19, автобус 0.07 кг/зорчигч·км; дулаан 22 м²/хүн × (амины сууц 300, орон сууц 170 кВт·ц/м²·жил) × эх үүсвэрийн " +
      "хүчин зүйл (нүүрсэн зуух 0.6, ДЦС 0.36 + шугамын алдагдал, сэргээгдэх 0.08 кг/кВт·ц).<br>Бүх коэффициент — сургалтын утга (Монголын хүйтэн уур амьсгалд ойролцоо).",
    safety: "Компьютерийн ажил. Загварын тоо нь харьцуулалтад зориулсан ойролцоо утга; хотын ерөнхий төлөвлөгөөний шийдэлд бодит тооллого, эрчим хүчний аудит, " +
      "тээврийн загварыг ашиглана. Нягтралыг нэмэхэд агаарын бохирдол, сүүдэр, ногоон талбайн дутагдлыг хамт үнэлнэ.",
    steps: ["«Тархмал хувилбар»-ыг ачаалж үзүүлэлтийн самбарыг уншиж, «Хувилбар бүртгэх».", "«Нягт хувилбар»-ыг ачаалж харьцуулна; нягтыг гулсуураар өөрчилнө.",
      "Холимог ашиглалт, нийтийн тээврийн шугам, ногоон хувийг өөрчилж «15 минутын хот», «Энтропи» зураглалаар шинжилнэ.", "Дулааны эх үүсвэрийг сольж CO₂-ыг харьцуулна, хамгийн сайн хувилбараа бүртгэнэ.",
      "«Дүгнэлт»."],
    params: [
      { k: "dens", n: "Хотын нягт (бохир)", u: "хүн/га", min: 25, max: 150, step: 5, v: 35 },
      { k: "mix", n: "Холимог ашиглалт", u: "%", min: 0, max: 100, step: 10, v: 20 },
      { k: "pt", n: "Нийтийн тээврийн шугам", u: "ш", min: 0, max: 6, step: 1, v: 2 },
      { k: "green", n: "Ногоон талбайн хувь", u: "%", min: 5, max: 30, step: 1, v: 10 },
      { k: "fuel", n: "Дулааны эх үүсвэр", opts: FK.map((k) => [k, FUEL[k][0]]), v: "coal" },
      { k: "view", n: "Зураглал", opts: Object.entries(VN), v: "use" },
    ],
    actions: [{ k: "rec", n: "Хувилбар бүртгэх", icon: "rec", pri: true }, { k: "spr", n: "Тархмал хувилбар", icon: "arrow" }, { k: "cmp", n: "Нягт хувилбар", icon: "target" },
      { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хувилбар", y: "CO₂, т/хүн/жил", type: "line", series: [] },
    cols: ["Нягт, хүн/га", "Холимог, %", "Шугам", "Ногоон, %", "Түлш", "Газар, м²/хүн", "15 мин, %", "Авто км/хүн", "CO₂, т/хүн", "Индекс"],
    view: K.view({ w: 13, h: 10, target: [0, SM ? 2.3 : 1.2, -0.5], dir: [0, 0.9, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.views = [P.view]; X.clearRows(); X.result(null); X.bars([]); build(true); },
    onParam(k) {
      if (k === "view") { if (!st.views.includes(P.view)) st.views.push(P.view); paint(); X.step(2); return; }
      if (k === "fuel") { indicators(); board(); X.step(3); return; }
      compute(); X.step(k === "dens" ? 1 : 2);
    },
    onAction(k) {
      if (k === "rec") { X.row([+P.dens, +P.mix, +P.pt, +P.green, FUEL[P.fuel][0].split(" (")[0], nf(sm.lpc, 0), nf(sm.p15, 0), nf(sm.vkt, 1), nf(sm.co2, 2), nf(sm.idx, 0)]);
        st.log.push([+P.dens, +P.mix, +P.pt, +P.green, FK.indexOf(P.fuel), +sm.lpc.toFixed(1), +sm.p15.toFixed(1), +(+sm.gpc).toFixed(2), +sm.vkt.toFixed(2), +sm.co2.toFixed(3), +sm.idx.toFixed(1),
          +sm.ptc.toFixed(1), ...sm.ax.map((v) => +v.toFixed(3))]); if (st.log.length > 30) st.log.shift();
        X.bars(st.log.slice(-8).map((r, q, a) => [`Х${q + 1} (${r[0]})`, +r[9].toFixed(2), q === a.length - 1 ? "#16a34a" : r[0] <= 40 ? "#f59e0b" : "#60a5fa"])); board();
        X.note(`Хувилбар бүртгэв: CO₂ ${nf(sm.co2, 2)} т/хүн, индекс ${nf(sm.idx, 0)}`); X.step(st.log.length >= 2 ? 1 : 0); }
      else if (k === "spr") { preset(30, 10, 1, 8); X.note("Тархмал хувилбар: 30 хүн/га, холимог 10 %, 1 шугам"); X.step(0); }
      else if (k === "cmp") { preset(120, 70, 4, 14); X.note("Нягт хувилбар: 120 хүн/га, холимог 70 %, 4 шугам"); X.step(1); }
      else if (k === "new") { st.seed = seed0(); build(true); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!cars || !LN) return; const n = Math.max(LN.length, 3);
      CRS.forEach((c, q) => { c.s = (c.s + c.v * dt) % 1; const pl = LN[q % n] || null; let x, y, a;
        if (pl) { const L0 = plLen(pl), back = q % 2; [x, y, a] = along(pl, (back ? 1 - c.s : c.s) * L0); if (back) a += Math.PI; }
        else { const r = c.s * 4500, an = c.a; x = CX + Math.cos(an) * r * 1.6; y = CY + Math.sin(an) * r; a = Math.atan2(Math.sin(an), Math.cos(an) * 1.6); }
        if (!U[S.idx(x, y)]) { cars.hide(q); return; } cars.set(q, x, y, a, 70, 34, 26, q % 3 ? "#e2e8f0" : "#2563eb"); });
    },
    read: () => [["Нягт (бохир / цэвэр орон сууц)", `${P.dens} / ${nf(sm.netd, 0)}`, "хүн/га"], ["Хотын талбай", nf(sm.area / 100, 1), "км²"], ["Газар / хүн", nf(sm.lpc, 0), "м²"],
      ["Холимог ашиглалт (энтропи)", nf(sm.ent, 2)], ["15 минутын хот", nf(sm.p15, 0), "% хүн ам"], ["Нийтийн тээврийн хамралт (400 м)", nf(sm.ptc, 0), "%"],
      ["Дундаж аялал / авто км / явган", `${nf(sm.trip, 1)} км / ${nf(sm.vkt, 1)} / ${nf(sm.walk, 0)} %`], ["CO₂ (тээвэр + дулаан)", `${nf(sm.co2t, 2)} + ${nf(sm.co2h, 2)}`, "т/хүн/жил"],
      ["Ногоон / хүн", nf(sm.gpc, 1), "м²"], ["Зам, шугам / хүн", nf(sm.road, 1), "м"], ["Нэгдсэн индекс", nf(sm.idx, 0), "/100"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, views: st.views }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.views = uniq(arr(s.views, 5).filter((v) => v in VN)); if (!st.views.length) st.views = [P.view];
      st.log = arr(s.log, 30).filter((r) => Array.isArray(r) && r.length >= 18).map((r) => [num(r[0], 25, 150, 35), num(r[1], 0, 100, 0), num(r[2], 0, 6, 0), num(r[3], 5, 30, 10),
        Math.round(num(r[4], 0, 2, 0)), num(r[5], 0, 1e4, 0), num(r[6], 0, 100, 0), num(r[7], 0, 1e3, 0), num(r[8], 0, 100, 0), num(r[9], 0, 50, 0), num(r[10], 0, 100, 0), num(r[11], 0, 100, 0),
        ...r.slice(12, 18).map((v) => num(v, 0, 1, 0))]);
      if (sd !== st.seed) { st.seed = sd; build(true); } else build(false);
    },
    dispose() {},
  };
};

GK.engine("gurx", M);
})();
