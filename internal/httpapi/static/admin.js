/* Хянагчийн самбар (admin.html): тойм, багш нар, суралцагчид, гүйлгээ, орлого-зарлага, татах хүсэлт, мэдүүлэг.
   Тусдаа замаар нууц үгээр (HttpOnly cookie) эсвэл ADMIN_EMAILS-ийн бүртгэлээр (Bearer) нэвтэрнэ. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = (n) => Number(n || 0).toLocaleString("en-US");
const tg = (n) => num(n) + "₮";
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const bytes = (b) => { b = +b || 0; if (b < 1024) return b + " B"; const u = ["KB", "MB", "GB", "TB"]; let i = -1; do { b /= 1024; i++; } while (b >= 1024 && i < 3); return (b >= 100 ? Math.round(b) : b.toFixed(1)) + " " + u[i]; };
const pad = (n) => String(n).padStart(2, "0");
const dt = (t) => { if (!t) return "—"; const d = new Date(t); return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const dd = (t) => { if (!t) return "—"; const d = new Date(t); return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`; };
const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const MONTHS = ["1-р сар", "2-р сар", "3-р сар", "4-р сар", "5-р сар", "6-р сар", "7-р сар", "8-р сар", "9-р сар", "10-р сар", "11-р сар", "12-р сар"];
const monthName = (k) => { const [y, m] = k.split("-"); return `${y} ${MONTHS[+m - 1]}`; };

// Дүрс (Lucide маягийн шугаман SVG)
const ICONS = {
  chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  teacher: '<circle cx="12" cy="7" r="3.5"/><path d="M5 21c0-4 3.1-6.5 7-6.5s7 2.5 7 6.5"/><path d="M15 3.5h5v3"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.7c2 .7 3.5 2.4 3.5 5.3"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  money: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M7 9v.01M17 15v.01"/>',
  bank: '<path d="M3 10h18L12 4 3 10z"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
  down: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  live: '<circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4"/>',
  db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  play: '<path d="M7 4v16l13-8z"/>',
  school: '<path d="M3 21h18"/><path d="M5 21V10l7-5 7 5v11"/><path d="M9 21v-5h6v5"/><path d="M12 5V2.5h3"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  restore: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/><path d="M12 8v4l3 2"/>',
};
const ic = (n, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ""}</svg>`;

function toast(msg, err) {
  const t = document.createElement("div");
  t.className = "toast" + (err ? " err" : ""); t.textContent = msg;
  ($("#toasts") || document.body).append(t);
  setTimeout(() => { t.style.transition = ".4s"; t.style.opacity = "0"; }, 3200);
  setTimeout(() => t.remove(), 3700);
}

async function api(path, { method = "GET", body, raw } = {}) {
  const headers = {};
  let tok = null; try { tok = JSON.parse(localStorage.getItem("sg_token")); } catch {}
  if (tok) headers.Authorization = "Bearer " + tok;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(path, { method, headers, credentials: "same-origin", body: body !== undefined ? JSON.stringify(body) : undefined });
  if (raw) return res;
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    if ((res.status === 401 || res.status === 403) && !path.startsWith("/api/admin/login")) showLogin(true);
    const e = new Error(data?.error || "Алдаа гарлаа (" + res.status + ")"); e.status = res.status; throw e;
  }
  return data;
}

// Bearer токен (ADMIN_EMAILS-ийн бүртгэлээр нэвтэрсэн бол) — XHR, шууд fetch-д
const authHdr = () => { let tok = null; try { tok = JSON.parse(localStorage.getItem("sg_token")); } catch {} return tok ? { Authorization: "Bearer " + tok } : {}; };

// Файл татах (cookie ба Bearer аль алинд ажиллана)
async function download(path, name) {
  const res = await api(path, { raw: true });
  if (!res.ok) { toast("Татаж чадсангүй (" + res.status + ")", true); return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(await res.blob()); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ---------- жижиг бүрэлдэхүүн ---------- */
const kpi = (label, value, sub = "", tone = "") => `<div class="kp ${tone}"><span>${esc(label)}</span><b>${value}</b>${sub ? `<small>${sub}</small>` : ""}</div>`;
const seg = (name, opts, cur) => `<div class="seg" data-seg="${name}">${opts.map(([v, l]) => `<button type="button" data-val="${v}" class="${String(v) === String(cur) ? "on" : ""}">${esc(l)}</button>`).join("")}</div>`;
const empty = (t) => `<p class="adm-empty">${esc(t)}</p>`;
const who = (p) => p && p.id ? `<span class="who"><b>${esc(p.name || p.username || "—")}</b>${p.username ? `<small>@${esc(p.username)}</small>` : ""}</span>` : `<span class="muted">—</span>`;
const avatar = (name, url) => url ? `<img class="av" src="${esc(url)}" alt="" loading="lazy">` : `<span class="av">${esc((name || "?").trim().slice(0, 1).toUpperCase())}</span>`;
const STATUS = { paid: ["Төлөгдсөн", "chip-teal"], pending: ["Хүлээгдэж буй", "chip-amber"], rejected: ["Татгалзсан", "chip-coral"] };
const chip = (st) => `<span class="chip ${STATUS[st]?.[1] || ""}">${esc(STATUS[st]?.[0] || st)}</span>`;

// Багана график: data[i][key]; second — ард нь цайвар багана (жишээ нь хуудас үзэлт)
function chart(data, { key, second, color = "brand", fmt = num, label = (d) => d.day, tip }) {
  if (!data.length) return empty("Өгөгдөл алга");
  const max = Math.max(1, ...data.map((d) => Math.max(+d[key] || 0, second ? +d[second] || 0 : 0)));
  const nice = (() => { const p = Math.pow(10, Math.floor(Math.log10(max))); return Math.ceil(max / p) * p; })();
  const step = Math.ceil(data.length / 10);
  const cols = data.map((d, i) => {
    const a = pct(+d[key] || 0, nice), b = second ? pct(+d[second] || 0, nice) : 0;
    const t = tip ? tip(d) : `${label(d)} · ${fmt(d[key])}`;
    return `<div class="ch-col" data-tip="${esc(t)}">${second ? `<i class="ch-b2" style="height:${b}%"></i>` : ""}<i class="ch-b ${color}" style="height:${Math.max(a, d[key] ? 1.5 : 0)}%"></i>${i % step === 0 ? `<em class="${(i / step) % 2 ? "alt" : ""}">${esc(label(d))}</em>` : ""}</div>`;
  }).join("");
  return `<div class="ch"><div class="ch-y"><span>${fmt(nice)}</span><span>${fmt(nice / 2)}</span><span>0</span></div><div class="ch-plot ${data.length > 60 ? "dense" : ""}">${cols}</div></div>`;
}
// Хоёр цуваа зэрэгцсэн (орлого / зарлага)
function chart2(data, { a, b, label, fmt = tg }) {
  if (!data.length) return empty("Өгөгдөл алга");
  const max = Math.max(1, ...data.map((d) => Math.max(+d[a] || 0, +d[b] || 0)));
  const nice = (() => { const p = Math.pow(10, Math.floor(Math.log10(max))); return Math.ceil(max / p) * p; })();
  return `<div class="ch"><div class="ch-y"><span>${fmt(nice)}</span><span>${fmt(nice / 2)}</span><span>0</span></div><div class="ch-plot pair">${data.map((d) =>
    `<div class="ch-col" data-tip="${esc(`${label(d)} · орлого ${fmt(d[a])} · зарлага ${fmt(d[b])}`)}"><i class="ch-b brand" style="height:${pct(+d[a] || 0, nice)}%"></i><i class="ch-b coral" style="height:${pct(+d[b] || 0, nice)}%"></i><em>${esc(label(d))}</em></div>`).join("")}</div></div>`;
}
// Жагсаалт + харьцангуй зурвас
const bars = (items, fmt = num) => {
  if (!items?.length) return empty("Өгөгдөл алга");
  const max = Math.max(1, ...items.map((x) => x.count));
  return `<ul class="hb">${items.map((x) => `<li><span class="hb-n" title="${esc(x.name)}">${esc(x.name || "—")}</span><span class="hb-v">${fmt(x.count)}</span><i style="width:${pct(x.count, max)}%"></i></li>`).join("")}</ul>`;
};

// Хүснэгтийн эрэмбэ: th[data-sort] дарахад
function sortable(table, rows, render, initial) {
  let key = initial?.[0], dir = initial?.[1] || -1;
  const draw = () => {
    const sorted = key ? [...rows].sort((x, y) => { const a = x[key], b = y[key]; return (typeof a === "string" || typeof b === "string" ? String(a ?? "").localeCompare(String(b ?? "")) : (+(a ?? 0) - +(b ?? 0))) * dir; }) : rows;
    $("tbody", table).innerHTML = sorted.length ? sorted.map(render).join("") : `<tr><td colspan="20" class="adm-empty-td">Илэрц алга</td></tr>`;
    $$("th[data-sort]", table).forEach((th) => th.dataset.dir = th.dataset.sort === key ? (dir > 0 ? "asc" : "desc") : "");
  };
  $("thead", table).addEventListener("click", (e) => {
    const th = e.target.closest("th[data-sort]"); if (!th) return;
    if (key === th.dataset.sort) dir = -dir; else { key = th.dataset.sort; dir = th.dataset.type === "text" ? 1 : -1; }
    draw();
  });
  draw();
  return { set(r) { rows = r; draw(); } };
}

/* ---------- самбарын бүтэц ---------- */
const state = { days: 30, months: 12, tx: { status: "paid", kind: "", from: "", to: "", q: "" }, me: null };
const VIEWS = {};
let viewSeq = 0;

function showLogin(expired, msg) {
  $("#admShell").hidden = true; $("#admLogin").hidden = false;
  if (expired) { const e = $("#admLoginErr"); e.textContent = msg || "Нэвтрэх хугацаа дууссан эсвэл эрхгүй байна. Дахин нэвтэрнэ үү."; e.hidden = false; }
  setTimeout(() => $("#admLoginForm [name=login]")?.focus(), 50);
}

async function start() {
  $("#admLogin").hidden = true; $("#admShell").hidden = false;
  $("#admWho").textContent = state.me?.login || "";
  route();
  badges();
}

async function badges() {
  try {
    const [ps, rs] = await Promise.all([api("/api/admin/payouts"), api("/api/admin/reports?status=open")]);
    const set = (el, n) => { el.hidden = !n; el.textContent = n; };
    set($("#bPay"), ps.length); set($("#bRep"), rs.length);
  } catch {}
}

function route() {
  const v = (location.hash || "#overview").slice(1);
  const view = VIEWS[v] ? v : "overview";
  $$(".adm-nav a").forEach((a) => a.classList.toggle("on", a.dataset.v === view));
  const V = VIEWS[view];
  $("#admTitle").textContent = V.title; $("#admSub").textContent = V.sub || "";
  const tools = $("#admTools"), el = $("#admView");
  tools.innerHTML = ""; tools.onclick = el.onclick = el.onsubmit = null; el.innerHTML = `<div class="adm-loading"><i></i><i></i><i></i></div>`;
  const seq = ++viewSeq;
  Promise.resolve(V.render(tools, el, () => seq === viewSeq)).catch((x) => { if (seq === viewSeq) el.innerHTML = empty(x.message); });
  $("#admMain").scrollTo?.(0, 0); window.scrollTo(0, 0);
}

/* ---------- Тойм ---------- */
VIEWS.overview = {
  title: "Тойм", sub: "Сайтын хандалт, хэрэглэгч, орлого, агуулга нэг дор",
  async render(tools, el, live) {
    tools.innerHTML = seg("days", [[7, "7 хоног"], [30, "30 хоног"], [90, "90 хоног"], [365, "1 жил"]], state.days) + `<button type="button" class="btn btn-ghost btn-sm icon-btn2" data-refresh title="Шинэчлэх">${ic("refresh", 16)}</button>`;
    tools.onclick = (e) => {
      const b = e.target.closest("[data-seg=days] button"); if (b) { state.days = +b.dataset.val; route(); }
      if (e.target.closest("[data-refresh]")) route();
    };
    const d = await api("/api/admin/overview?days=" + state.days);
    if (!live()) return;
    const T = d.traffic, U = d.users, I = d.income, C = d.content;
    const per = state.days === 365 ? "1 жилд" : state.days + " хоногт";
    const dayLbl = (x) => x.day.slice(5).replace("-", ".");
    el.innerHTML = `
    <h2 class="adm-h">Хандалт</h2>
    <section class="kp-grid">
      ${kpi("Одоо сайтад", num(T.online.unique), "сүүлийн 5 минутад", "live")}
      ${kpi("Өнөөдөр", num(T.today.unique) + " <small>хүн</small>", num(T.today.views) + " хуудас үзэлт")}
      ${kpi("Сүүлийн 7 хоног", num(T.week.unique) + " <small>хүн</small>", num(T.week.views) + " хуудас үзэлт")}
      ${kpi("Сүүлийн 30 хоног", num(T.month.unique) + " <small>хүн</small>", num(T.month.views) + " хуудас үзэлт")}
    </section>
    <section class="adm-card">
      <header><h3>Өдөр бүрийн зочин</h3><span class="lg"><i class="brand"></i>Давтагдаагүй зочин <i class="soft"></i>Хуудас үзэлт</span></header>
      ${chart(d.daily, { key: "unique", second: "views", label: dayLbl, tip: (x) => `${x.day} · ${num(x.unique)} зочин · ${num(x.views)} үзэлт · ${num(x.members)} нэвтэрсэн` })}
      <p class="muted small">${per}: ${num(T.period.unique)} давтагдаагүй зочин, ${num(T.period.views)} хуудас үзэлт. Хөтөч бүрээр тоолно (бот, хайлтын системийг тооцохгүй).</p>
    </section>
    <div class="adm-grid3">
      <section class="adm-card"><header><h3>Их үзсэн хуудас</h3></header>${bars(T.pages)}</section>
      <section class="adm-card"><header><h3>Хаанаас ирсэн</h3></header>${bars(T.referrers)}</section>
      <section class="adm-card"><header><h3>Төхөөрөмж</h3></header>${bars((T.devices || []).map((x) => ({ ...x, name: { mobile: "Утас", desktop: "Компьютер", tablet: "Таблет" }[x.name] || x.name })))}</section>
    </div>

    <h2 class="adm-h">Хэрэглэгч ба орлого</h2>
    <section class="kp-grid">
      ${kpi("Нийт хэрэглэгч", num(U.total), "")}
      ${kpi("Шинэ бүртгэл", num(U.today || 0) + " <small>өнөөдөр</small>", `7 хоногт ${num(U.week || 0)} · 30 хоногт ${num(U.month || 0)}`)}
      ${kpi("Орлого (өнөөдөр)", tg(I.today.total), `7 хоногт ${tg(I.week.total)} · 30 хоногт ${tg(I.month.total)}`, "good")}
      ${kpi("Нийт орлого", tg(I.all.total), `${num(I.all.count)} гүйлгээ · хураамж ${tg(I.fees?.total)} · хүлээгдэж буй ${num(I.pending.count)}`)}
      ${kpi("Багшид шилжүүлэх", tg(d.payouts.pending.total), `${num(d.payouts.pending.count)} хүсэлт хүлээгдэж байна`, d.payouts.pending.count ? "warn" : "")}
      ${kpi("Багшид шилжүүлсэн", tg(d.payouts.paid.total), `${num(d.payouts.paid.count)} шилжүүлэг`)}
    </section>
    <div class="adm-grid2">
      <section class="adm-card"><header><h3>Өдөр бүрийн орлого</h3><span class="muted small">${per}: ${tg(I.period.total)}</span></header>${chart(d.daily, { key: "revenue", color: "teal", fmt: tg, label: dayLbl, tip: (x) => `${x.day} · ${tg(x.revenue)} · ${x.orders} гүйлгээ` })}</section>
      <section class="adm-card"><header><h3>Өдөр бүрийн шинэ бүртгэл</h3></header>${chart(d.daily, { key: "signups", color: "amber", label: dayLbl, tip: (x) => `${x.day} · ${x.signups} бүртгэл` })}</section>
    </div>

    <h2 class="adm-h">Агуулга</h2>
    <section class="kp-grid small">
      ${kpi("Сургалт", num(C.courses || 0), `${num(C.courses_published || 0)} нийтэлсэн`)}
      ${kpi("Хичээл", num(C.lessons || 0), `${num(C.course_views || 0)} сургалтын үзэлт`)}
      ${kpi("Ном, өгүүлэл", num(C.books || 0), `${num(C.books_published || 0)} нийтэлсэн`)}
      ${kpi("Файл", num(C.files || 0), bytes(C.file_bytes))}
      ${kpi("Элсэлт", num(C.enrollments || 0), `${num(C.lesson_purchases || 0)} хичээлийг тусад нь авсан`)}
      ${kpi("Нээлттэй мэдүүлэг", num(d.open_reports), d.open_reports ? `<a href="#reports" class="link">Шийдвэрлэх →</a>` : "алга", d.open_reports ? "warn" : "")}
    </section>

    <div class="adm-grid2">
      <section class="adm-card"><header><h3>Шилдэг багш (борлуулалтаар)</h3><a class="link small" href="#teachers">Бүгд →</a></header>
        ${d.top_teachers.length ? `<ol class="rank">${d.top_teachers.map((t) => `<li data-teacher="${esc(t.id)}">${who(t)}<b>${tg(t.revenue)}</b></li>`).join("")}</ol>` : empty("Борлуулалт алга")}</section>
      <section class="adm-card"><header><h3>Сүүлийн гүйлгээ</h3><a class="link small" href="#transactions">Бүгд →</a></header>
        ${d.recent_orders.length ? `<ul class="feed">${d.recent_orders.map((o) => `<li><span><b>${esc(o.title || o.kind_label)}</b><small>${esc(o.buyer.name || "—")} → ${esc(o.teacher.name || "платформ")} · ${dt(o.paid_at || o.created_at)}</small></span><b>${tg(o.amount)}</b></li>`).join("")}</ul>` : empty("Гүйлгээ алга")}</section>
    </div>
    <section class="adm-card"><header><h3>Сүүлд бүртгүүлсэн</h3></header>
      ${d.recent_users.length ? `<ul class="feed">${d.recent_users.map((u) => `<li data-${u.role === "teacher" ? "teacher" : "student"}="${esc(u.id)}"><span><b>${esc(u.name || u.username)}</b><small>@${esc(u.username)} · ${dt(u.created_at)}</small></span><span class="chip ${u.role === "teacher" ? "chip-gold" : ""}">${u.role === "teacher" ? "Багш" : "Суралцагч"}</span></li>`).join("")}</ul>` : empty("Бүртгэл алга")}</section>`;
  },
};

/* ---------- Багш нар ---------- */
VIEWS.teachers = {
  title: "Багш нар", sub: "Агуулга, суралцагч, борлуулалт, татсан дүн, үлдэгдэл — мөр дээр дарж дэлгэрэнгүйг харна уу",
  async render(tools, el, live) {
    tools.innerHTML = `<label class="adm-search">${ic("search", 16)}<input type="search" placeholder="Нэр, имэйл, @нэр" aria-label="Багш хайх"></label>`;
    const d = await api("/api/admin/teachers");
    if (!live()) return;
    const all = d.teachers;
    const sum = (k) => all.reduce((n, t) => n + (t[k] || 0), 0);
    el.innerHTML = `
    <section class="kp-grid">
      ${kpi("Нийт багш", num(all.length), `${num(all.filter((t) => t.courses_published).length)} нь нийтэлсэн сургалттай`)}
      ${kpi("Агуулга", num(sum("courses")) + " <small>сургалт</small>", `${num(sum("lessons"))} хичээл · ${num(sum("books"))} ном · ${num(sum("files"))} файл`)}
      ${kpi("Нийт борлуулалт", tg(sum("revenue")), `${num(sum("sales"))} гүйлгээ`, "good")}
      ${kpi("Татсан (шилжүүлсэн)", tg(sum("paid_out")), `хүлээгдэж буй ${tg(sum("pending"))}`)}
      ${kpi("Багшийн үлдэгдэл", tg(sum("available")), `шимтгэл ${tg(sum("commission"))} хассан, татах боломжтой`)}
      ${kpi("Системийн эрх", num(all.filter((t) => t.plan_active && t.plan !== "trial").length) + " <small>багцтай</small>", `${num(all.filter((t) => t.plan === "trial").length)} үнэгүй хугацаанд · ${num(all.filter((t) => !t.plan_active).length)} дууссан`, all.some((t) => !t.plan_active) ? "warn" : "")}
    </section>
    <div class="adm-table-wrap"><table class="adm-table" id="tTable"><thead><tr>
      <th data-sort="name" data-type="text">Багш</th><th data-sort="plan_until" data-type="text">Багц</th><th data-sort="courses">Сургалт</th><th data-sort="lessons">Хичээл</th><th data-sort="books">Ном</th>
      <th data-sort="file_bytes">Файл</th><th data-sort="students">Суралцагч</th><th data-sort="revenue">Борлуулалт</th><th data-sort="paid_out">Татсан</th>
      <th data-sort="pending">Хүлээгдэж буй</th><th data-sort="available">Үлдэгдэл</th><th data-sort="profile_views">Үзэлт</th><th data-sort="created_at" data-type="text">Бүртгүүлсэн</th>
    </tr></thead><tbody></tbody></table></div>`;
    const row = (t) => `<tr data-teacher="${esc(t.id)}" tabindex="0">
      <td><span class="adm-person" title="${esc(t.email || "")}">${avatar(t.name, t.avatar_url)}<span><b>${esc(t.name || t.username)}</b><small>@${esc(t.username)}</small></span></span></td>
      <td>${planChip(t)}<small>${orgUntil(t)}${t.plan_active ? " · " + t.plan_pct + "%" : ""}</small></td>
      <td class="n">${num(t.courses)}${t.courses ? `<small>${num(t.courses_published)} нийтэлсэн</small>` : ""}</td><td class="n">${num(t.lessons)}</td><td class="n">${num(t.books)}</td>
      <td class="n">${num(t.files)}<small>${bytes(t.file_bytes)}</small></td><td class="n">${num(t.students)}</td>
      <td class="n"><b>${tg(t.revenue)}</b><small>${num(t.sales)} удаа</small></td><td class="n">${tg(t.paid_out)}</td>
      <td class="n ${t.pending ? "warn" : ""}">${tg(t.pending)}</td><td class="n">${tg(t.available)}</td>
      <td class="n">${num(t.profile_views)}<small>${num(t.course_views)} сургалт</small></td><td>${dd(t.created_at)}</td></tr>`;
    const tbl = sortable($("#tTable"), all, row);
    $("input", tools).addEventListener("input", (e) => {
      const q = e.target.value.trim().toLowerCase();
      tbl.set(q ? all.filter((t) => `${t.name} ${t.username} ${t.email}`.toLowerCase().includes(q)) : all);
    });
  },
};

/* ---------- Байгууллага (org.go): тусдаа профайл, удирдагч (байгаа хэрэглэгч), шимтгэл, файлын сан ---------- */
const mbLabel = (mb) => (mb >= 1024 ? +(mb / 1024).toFixed(1) + " GB" : num(mb) + " MB");
// Хэрэглэгч хайж сонгох талбар: input[data-us] бичихэд доор нь илэрц, дарахад onPick(user).
function userPicker(box, onPick) {
  const inp = $("input", box), res = $(".us-res", box);
  let t = 0, seq = 0;
  inp.addEventListener("input", () => {
    clearTimeout(t);
    const q = inp.value.trim();
    if (q.length < 2) { res.innerHTML = ""; return; }
    t = setTimeout(async () => {
      const my = ++seq;
      let list = [];
      try { list = await api("/api/admin/users?q=" + encodeURIComponent(q)); } catch (x) { toast(x.message, true); }
      if (my !== seq) return;
      res.innerHTML = list.map((u) => `<button type="button" class="us-item" data-uid="${esc(u.id)}">${avatar(u.name, u.avatar_url)}<span><b>${esc(u.name || u.username)}</b><small>@${esc(u.username)} · ${esc(u.email || "имэйлгүй")} · ${u.role === "teacher" ? "багш" : "суралцагч"}</small></span></button>`).join("") || `<p class="muted small" style="margin:6px 2px">Олдсонгүй — нэр, @нэр эсвэл имэйлээр хайна уу</p>`;
      res._list = list;
    }, 250);
  });
  res.addEventListener("click", (e) => {
    const b = e.target.closest("[data-uid]"); if (!b) return;
    const u = res._list.find((x) => x.id === b.dataset.uid);
    inp.value = ""; res.innerHTML = ""; onPick(u);
  });
}
const pickerHTML = (ph) => `<div class="us-pick"><input type="search" data-us maxlength="80" placeholder="${esc(ph)}" autocomplete="off" aria-label="Хэрэглэгч хайх"><div class="us-res"></div></div>`;
const personChip = (p, del) => `<span class="us-chip">${avatar(p.name, p.avatar_url)}<span><b>${esc(p.name || p.username)}</b><small>@${esc(p.username)}</small></span>${del ? `<button type="button" class="adm-x" data-${del}="${esc(p.id)}" aria-label="Хасах">✕</button>` : ""}</span>`;

VIEWS.orgs = {
  title: "Байгууллага", sub: "Сургууль, сургалтын төв: тусдаа профайл үүсгэж удирдах хүнийг холбоно; үнэгүй хугацааны дараа байгууллагын багц авна",
  async render(tools, el, live) {
    const d = await api("/api/admin/orgs");
    if (!live()) return;
    const all = d.orgs;
    let mgr = null;
    el.innerHTML = `
    <section class="adm-card"><header><h3>Байгууллага бүртгэх</h3><span class="muted small">Удирдах хүн өөрийн бүртгэлээр нэвтэрч, дээд цэсний байгууллагын товчоор профайл руу шилжиж удирдана.</span></header>
      <form class="exp-form org-form" id="orgF">
        <label>Байгууллагын нэр<input name="name" maxlength="80" required placeholder="Жишээ: Шинжлэх ухааны их сургууль"></label>
        <label>Профайлын нэр (surgalt.mn/t/…)<input name="username" maxlength="32" required placeholder="muis" autocapitalize="off" spellcheck="false"></label>
        <label>Гүйлгээний шимтгэл (%)<input name="commission_pct" type="number" min="0" max="100" step="0.5" value="${esc(d.default_pct)}" required></label>
        <div class="wide org-mgr-field"><span>Удирдах хүн</span><div id="orgMgr">${pickerHTML("Нэр, @нэр эсвэл имэйлээр хайх…")}<div class="us-sel"></div></div></div>
        <label>Гэрээний файлын сан (MB, 0 — багцынх)<input name="storage_mb" type="number" min="0" max="1048576" step="1" value="0" required></label>
        <details class="wide org-login"><summary>Байгууллагад тусдаа нэвтрэх имэйл, нууц үг өгөх (заавал биш)</summary>
          <div class="exp-form" style="margin-top:8px"><label>Нэвтрэх имэйл<input name="email" type="email" maxlength="120" placeholder="info@school.mn"></label>
          <label>Нууц үг<input name="password" type="text" minlength="6" maxlength="72" autocomplete="new-password" placeholder="6+ тэмдэгт"></label></div></details>
        <button class="btn btn-gold">${ic("school", 16)} Бүртгэх</button>
      </form>
      <p class="muted small">Гүйлгээний шимтгэл байгууллагын борлуулалт бүрээс хасагдаж, үлдсэн нь дансанд шилжинэ (анхдагч ${esc(d.default_pct)}%). Эхний 2 сар үнэгүй (файлын сан ${mbLabel(d.free_mb)}), дараа нь байгууллага «Данс» хэсгээс багц авна: сар ₮129,000 (2GB), хагас жил ₮500,000 (5GB), жил ₮1,000,000 (5GB). Гэрээний сан багцынхаас их бол түүнийг орлоно; гэрээгээр төлсөн бол «Засах» → «Эрх олгох». Шимтгэлийг ${esc(d.default_pct)}%-аас өөр болговол <b>гэрээт байгууллага</b> болно: багц харагдахгүй, эрх хугацаагүй.</p>
    </section>
    <div class="adm-table-wrap"><table class="adm-table" id="oTable"><thead><tr>
      <th data-sort="name" data-type="text">Байгууллага</th><th>Удирдагч</th><th data-sort="plan_until" data-type="text">Эрх</th><th data-sort="commission_pct">Шимтгэл</th><th data-sort="storage_mb">Файлын сан</th>
      <th data-sort="programs">Хөтөлбөр</th><th data-sort="courses">Сургалт</th><th data-sort="teachers">Багш</th><th data-sort="created_at" data-type="text">Бүртгэсэн</th><th></th>
    </tr></thead><tbody></tbody></table></div>`;
    const row = (o) => `<tr data-org="${esc(o.id)}">
      <td><span class="adm-person">${avatar(o.name, o.avatar_url)}<span><b>${esc(o.name || o.username)}</b><small>@${esc(o.username)}${o.login ? " · " + esc(o.email) : ""}</small></span></span></td>
      <td>${o.managers.length ? o.managers.map((m) => `<span class="who"><b>${esc(m.name || m.username)}</b><small>@${esc(m.username)}</small></span>`).join("") : `<span class="chip chip-coral">Удирдагчгүй</span>`}</td>
      <td>${planChip(o)}<small>${orgUntil(o)}</small></td>
      <td class="n"><b>${o.commission_pct}%</b></td>
      <td class="n">${o.storage_mb ? mbLabel(o.storage_mb) : "Багцынх"}<small>${bytes(o.used_bytes)} ашигласан</small></td>
      <td class="n">${num(o.programs)}</td><td class="n">${num(o.courses)}<small>${num(o.courses_published)} нийтэлсэн</small></td><td class="n">${num(o.teachers)}</td><td>${dd(o.created_at)}</td>
      <td class="org-acts"><button type="button" class="btn btn-ghost btn-sm" data-org-edit="${esc(o.id)}">Засах</button> <a class="btn btn-ghost btn-sm" href="/t/${esc(o.username)}" target="_blank" rel="noopener" title="Профайл">${ic("ext", 14)}</a></td></tr>`;
    const tbl = sortable($("#oTable"), all, row, ["created_at", -1]);
    const f = $("#orgF"), sel = $("#orgMgr .us-sel");
    const drawSel = () => { sel.innerHTML = mgr ? personChip(mgr, "mgr-clear") : ""; };
    userPicker($("#orgMgr .us-pick"), (u) => { mgr = u; drawSel(); });
    sel.addEventListener("click", (e) => { if (e.target.closest("[data-mgr-clear]")) { mgr = null; drawSel(); } });
    el.onclick = (e) => {
      const ed = e.target.closest("[data-org-edit]"); if (!ed) return;
      const o = all.find((x) => x.id === ed.dataset.orgEdit); if (o) openOrg(o, (r) => { if (r) Object.assign(o, r); else all.splice(all.indexOf(o), 1); tbl.set(all); });
    };
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = (n) => f[n].value.trim();
      const body = { name: v("name"), username: v("username").toLowerCase(), commission_pct: +f.commission_pct.value, storage_mb: Math.round(+f.storage_mb.value), manager: mgr?.id || "", email: v("email"), password: f.password.value };
      if (!body.manager && !body.email) { toast("Удирдах хүнээ хайж сонгоно уу", true); $("#orgMgr input").focus(); return; }
      const b = $("button.btn-gold", f); b.disabled = true;
      try {
        const r = await api("/api/admin/orgs", { method: "POST", body });
        all.unshift(r); tbl.set(all); f.reset(); mgr = null; drawSel();
        toast(`«${r.name}» бүртгэгдлээ${r.managers.length ? ` — ${r.managers[0].name}-д мэдэгдэл очлоо` : ""}`);
      } catch (x) { toast(x.message, true); }
      b.disabled = false;
    });
  },
};

// Байгууллага засах (баруун цонх): нэр, холбоос, шимтгэл, файлын сан, удирдагчид, устгах.
function openOrg(o, done) {
  const body = drawer(o.name, "");
  const draw = () => {
    body.innerHTML = `
    <div class="dr-head">${avatar(o.name, o.avatar_url)}<div><b>${esc(o.name)}</b><small>@${esc(o.username)} · ${num(o.courses)} сургалт · ${num(o.teachers)} багш · ${bytes(o.used_bytes)} ашигласан${o.storage_mb ? " / гэрээ " + mbLabel(o.storage_mb) : ""}</small></div>
      <a class="btn btn-ghost btn-sm" href="/t/${esc(o.username)}" target="_blank" rel="noopener">${ic("ext", 15)} Профайл</a></div>
    <section class="adm-card"><header><h3>Мэдээлэл ба гэрээ</h3></header>
      <form class="exp-form" id="orgEd">
        <label>Байгууллагын нэр<input name="name" maxlength="80" required value="${esc(o.name)}"></label>
        <label>Профайлын нэр (surgalt.mn/t/…)<input name="username" maxlength="32" required value="${esc(o.username)}" autocapitalize="off" spellcheck="false"></label>
        <label>Гүйлгээний шимтгэл (%)<input name="commission_pct" type="number" min="0" max="100" step="0.5" value="${esc(o.commission_pct)}" required></label>
        <label>Гэрээний файлын сан (MB, 0 — багцынх)<input name="storage_mb" type="number" min="0" max="1048576" step="1" value="${esc(o.storage_mb)}" required></label>
        <button class="btn btn-gold">Хадгалах</button>
      </form>
      <p class="muted small">Профайлын нэрийг солибол хуучин холбоос, хэвлэсэн QR код ажиллахгүй болно.</p></section>
    <section class="adm-card"><header><h3>Системийн эрх</h3><span class="muted small">${planChip(o)} ${orgUntil(o)}</span></header>
      ${o.plan === "contract" ? `<p class="muted small">Гэрээт байгууллага (шимтгэл анхдагчаас өөр) — багц авахгүй, эрх хугацаагүй. Шимтгэлийг анхдагч хэмжээнд буцаавал үнэгүй хугацаа, байгууллагын багцын журамд шилжинэ.</p>` : `<form class="exp-form" id="orgPlan"><label>Гэрээгээр төлсөн бол эрх олгох<select name="plan">${ORG_PLAN_OPTS}</select></label><button class="btn btn-ghost">Эрх олгох</button></form>
      <p class="muted small">Олгосон хугацаа одоогийн эрхийн хугацаан дээр нэмэгдэнэ; байгууллагад мэдэгдэл очно.</p>`}</section>
    <section class="adm-card"><header><h3>Удирдагчид</h3><span class="muted small">Өөрийн бүртгэлээр нэвтэрч байгууллага руу шилжинэ. Хассан хүний нээлттэй эрх шууд хаагдана.</span></header>
      <div class="us-sel" id="orgMgrs">${o.managers.map((m) => personChip(m, "mgr-del")).join("") || `<p class="muted small" style="margin:0">Удирдагч алга</p>`}</div>
      <div id="orgMgrAdd" style="margin-top:10px">${pickerHTML("Удирдагч нэмэх — нэр, @нэр эсвэл имэйл…")}</div></section>
    <section class="adm-card org-danger"><header><h3>Устгах</h3></header>
      <p class="muted small">Байгууллагын профайл, бүртгэл бүрмөсөн устна. Сургалт, номтой бол устгах боломжгүй — эхлээд сургалтуудыг нь устгана уу (суралцагчтай сургалтыг устгах боломжгүй).</p>
      <button type="button" class="btn btn-danger btn-sm" data-org-del>${ic("trash", 15)} Байгууллагыг устгах</button></section>`;
    $("#orgEd", body).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target, b = $("button", f); b.disabled = true;
      try {
        const r = await api(`/api/admin/orgs/${encodeURIComponent(o.id)}`, { method: "PUT", body: { name: f.name.value.trim(), username: f.username.value.trim().toLowerCase(), commission_pct: +f.commission_pct.value, storage_mb: Math.round(+f.storage_mb.value) } });
        Object.assign(o, r); done(r); toast("Хадгаллаа ✓"); $("#admDrawerTitle").textContent = o.name; draw();
      } catch (x) { toast(x.message, true); b.disabled = false; }
    });
    $("#orgPlan", body)?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const b = $("button", e.target); b.disabled = true;
      try {
        const r = await api(`/api/admin/teachers/${encodeURIComponent(o.id)}/plan`, { method: "POST", body: { plan: e.target.plan.value } });
        Object.assign(o, { plan: r.plan, plan_name: r.name, plan_until: r.until, plan_active: r.active }); done(o); toast("Эрх олголоо ✓"); draw();
      } catch (x) { toast(x.message, true); b.disabled = false; }
    });
    userPicker($("#orgMgrAdd .us-pick", body), async (u) => {
      try { const r = await api(`/api/admin/orgs/${encodeURIComponent(o.id)}/managers`, { method: "POST", body: { user_id: u.id } }); Object.assign(o, r); done(r); toast(`${u.name} удирдагч боллоо — мэдэгдэл очлоо`); draw(); }
      catch (x) { toast(x.message, true); }
    });
    body.onclick = async (e) => {
      const rm = e.target.closest("[data-mgr-del]");
      if (rm) {
        const m = o.managers.find((x) => x.id === rm.dataset.mgrDel);
        if (!confirm(`${m?.name || "Энэ хүн"}-ийг удирдагчаас хасах уу? Байгууллагын нээлттэй эрх нь шууд хаагдана.`)) return;
        try { const r = await api(`/api/admin/orgs/${encodeURIComponent(o.id)}/managers/${encodeURIComponent(rm.dataset.mgrDel)}`, { method: "DELETE" }); Object.assign(o, r); done(r); toast("Хаслаа"); draw(); }
        catch (x) { toast(x.message, true); }
        return;
      }
      if (e.target.closest("[data-org-del]")) {
        if (prompt(`«${o.name}» байгууллагыг бүрмөсөн устгах бол профайлын нэрийг (${o.username}) бичнэ үү:`) !== o.username) return;
        try { await api(`/api/admin/orgs/${encodeURIComponent(o.id)}`, { method: "DELETE" }); toast("Байгууллага устгагдлаа"); closeDrawer(); done(null); }
        catch (x) { toast(x.message, true); }
      }
    };
  };
  draw();
}

// Системийн эрх (plans.go): шошго ба олгох сонголт.
const PLAN_OPTS = [["month", "Сарын · 1 сар"], ["half", "Хагас жил · 6 сар"], ["year", "Бүтэн жил · 1 жил"], ["unlimited", "Хязгааргүй · хугацаагүй · сан хязгааргүй"]].map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
const orgUntil = (o) => (o.plan === "contract" || o.plan === "unlimited" ? "хугацаагүй" : `${dd(o.plan_until)}${o.plan_active ? " хүртэл" : "-нд дууссан"}`);
const ORG_PLAN_OPTS = [["org_month", "Сарын · 1 сар · 2GB"], ["org_half", "Хагас жил · 6 сар · 5GB"], ["org_year", "Бүтэн жил · 1 жил · 5GB"], ["unlimited", "Хязгааргүй · хугацаагүй · сан хязгааргүй"]].map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
const planChip = (t) => `<span class="chip ${!t.plan_active ? "chip-coral" : t.plan === "trial" ? "chip-amber" : "chip-teal"}">${t.plan_active ? esc(t.plan_name) : "Дууссан"}</span>`;

async function openTeacher(id) {
  const body = drawer("Багш", `<div class="adm-loading"><i></i><i></i><i></i></div>`);
  let d; try { d = await api("/api/admin/teachers/" + encodeURIComponent(id)); } catch (x) { body.innerHTML = empty(x.message); return; }
  const t = d.teacher, p = d.profile;
  $("#admDrawerTitle").textContent = t.name || t.username;
  const tabs = [
    ["courses", `Сургалт (${d.courses.length})`], ["books", `Ном (${d.books.length})`], ["files", `Файл (${d.files.length})`],
    ["sales", `Борлуулалт (${d.sales.length})`], ["payouts", `Татсан (${d.payouts.length})`], ["students", `Суралцагч (${d.students.length})`],
  ];
  const PST = { pending: "Хүлээгдэж буй", sending: "Банкаар илгээж буй", review: "Шалгах шаардлагатай", paid: "Шилжүүлсэн", rejected: "Татгалзсан" };
  const panes = {
    courses: d.courses.length ? `<div class="adm-table-wrap"><table class="adm-table mini"><thead><tr><th>Сургалт</th><th>Үнэ</th><th>Хичээл</th><th>Суралцагч</th><th>Үзэлт</th><th>Борлуулалт</th></tr></thead><tbody>${d.courses.map((c) =>
      `<tr><td><a class="link" href="/c/${esc(c.id)}" target="_blank" rel="noopener">${esc(c.title)}</a><small>${c.published ? "Нийтэлсэн" : "Ноорог"} · ${dd(c.created_at)}</small></td><td class="n">${c.price ? tg(c.price) : "Үнэгүй"}</td><td class="n">${num(c.lessons)}</td><td class="n">${num(c.students)}</td><td class="n">${num(c.views)}</td><td class="n"><b>${tg(c.revenue)}</b><small>${num(c.sales)} удаа</small></td></tr>`).join("")}</tbody></table></div>` : empty("Сургалт алга"),
    books: d.books.length ? `<div class="adm-table-wrap"><table class="adm-table mini"><thead><tr><th>Ном</th><th>Үнэ</th><th>Хуудас</th><th>Үзэлт</th><th>Уншсан</th><th>Борлуулалт</th></tr></thead><tbody>${d.books.map((b) =>
      `<tr><td><a class="link" href="/b/${esc(b.id)}" target="_blank" rel="noopener">${esc(b.title)}</a><small>${b.kind === "article" ? "Өгүүлэл" : "Ном"} · ${b.published ? "Нийтэлсэн" : "Ноорог"}</small></td><td class="n">${b.price ? tg(b.price) : "Үнэгүй"}</td><td class="n">${num(b.pages)}</td><td class="n">${num(b.views)}</td><td class="n">${num(b.reads)}</td><td class="n"><b>${tg(b.revenue)}</b><small>${num(b.sales)} удаа</small></td></tr>`).join("")}</tbody></table></div>` : empty("Ном алга"),
    files: d.files.length ? `<div class="adm-table-wrap"><table class="adm-table mini"><thead><tr><th>Файл</th><th>Хэмжээ</th><th>Төрөл</th><th>Огноо</th></tr></thead><tbody>${d.files.map((f) =>
      `<tr><td>${f.url ? `<a class="link" href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.name)}</a>` : esc(f.name)}<small>${f.visibility === "private" ? "Хаалттай" : "Нээлттэй"}${f.status && f.status !== "ready" ? " · " + esc(f.status) : ""}</small></td><td class="n">${bytes(f.size)}</td><td>${esc((f.type || "").split(";")[0])}</td><td>${dd(f.at)}</td></tr>`).join("")}</tbody></table></div>` : empty("Файл алга"),
    sales: d.sales.length ? `<div class="adm-table-wrap"><table class="adm-table mini"><thead><tr><th>Огноо</th><th>Юу</th><th>Худалдан авагч</th><th>Дүн</th></tr></thead><tbody>${d.sales.map((o) =>
      `<tr><td>${dt(o.paid_at || o.created_at)}</td><td>${esc(o.title || "—")}<small>${esc(o.kind_label)}</small></td><td>${who(o.buyer)}</td><td class="n"><b>${tg(o.amount)}</b></td></tr>`).join("")}</tbody></table></div>` : empty("Борлуулалт алга"),
    payouts: d.payouts.length ? `<div class="adm-table-wrap"><table class="adm-table mini"><thead><tr><th>Огноо</th><th>Дүн</th><th>Данс</th><th>Төлөв</th></tr></thead><tbody>${d.payouts.map((x) =>
      `<tr><td>${dt(x.created_at)}<small>${x.auto ? "Хуваариар" : "Гараар"}</small></td><td class="n"><b>${tg(x.amount)}</b></td><td>${esc(x.bank)} ${esc(x.account_no)}<small>${esc(x.account_name)}</small></td><td><span class="chip ${x.status === "paid" ? "chip-teal" : x.status === "pending" ? "chip-amber" : "chip-coral"}">${PST[x.status] || esc(x.status)}</span>${x.processed_at ? `<small>${dt(x.processed_at)}${x.note ? " · " + esc(x.note) : ""}</small>` : ""}</td></tr>`).join("")}</tbody></table></div>` : empty("Татсан түүх алга"),
    students: d.students.length ? `<div class="adm-table-wrap"><table class="adm-table mini"><thead><tr><th>Суралцагч</th><th>Сургалт</th><th>Анх элссэн</th></tr></thead><tbody>${d.students.map((s) =>
      `<tr data-student="${esc(s.id)}" tabindex="0"><td>${who(s)}</td><td class="n">${num(s.courses)}</td><td>${dd(s.since)}</td></tr>`).join("")}</tbody></table></div>` : empty("Суралцагч алга"),
  };
  body.innerHTML = `
    <div class="dr-head">${avatar(t.name, t.avatar_url)}<div><b>${esc(t.name || t.username)}</b><small>@${esc(t.username)} · ${esc(t.email || "имэйлгүй")}${p.phone ? " · " + esc(p.phone) : ""}</small><small>${p.headline ? esc(p.headline) + " · " : ""}${p.location ? esc(p.location) + " · " : ""}Бүртгүүлсэн ${dd(t.created_at)}</small></div>
      <a class="btn btn-ghost btn-sm" href="/t/${esc(t.username)}" target="_blank" rel="noopener">${ic("ext", 15)} Профайл</a></div>
    <section class="kp-grid small">
      ${kpi("Борлуулалт", tg(t.revenue), `${num(t.sales)} удаа`, "good")}
      ${kpi("Татсан", tg(t.paid_out), "данс руу шилжүүлсэн")}
      ${kpi("Хүлээгдэж буй", tg(t.pending), "татах хүсэлт", t.pending ? "warn" : "")}
      ${kpi("Системийн эрх", planChip(t), t.plan_active ? `${orgUntil(t)} · шимтгэл ${t.plan_pct}%` : orgUntil(t), t.plan_active ? "" : "warn")}
      ${kpi("Платформын шимтгэл", tg(t.commission), "борлуулалтаас")}
      ${kpi("Үлдэгдэл", tg(t.available), "шимтгэл хассан, татаж болох")}
      ${kpi("Суралцагч", num(t.students), `${num(t.profile_views)} профайл үзэлт`)}
      ${kpi("Агуулга", `${num(t.courses)} <small>сургалт</small>`, `${num(t.lessons)} хичээл · ${num(t.books)} ном · ${num(t.files)} файл (${bytes(t.file_bytes)})`)}
    </section>
    <dl class="dr-acct">${d.account ? `<div><dt>Банк</dt><dd>${esc(d.account.bank)}</dd></div><div><dt>Данс</dt><dd><code>${esc(d.account.account_no)}</code></dd></div><div><dt>Эзэмшигч</dt><dd>${esc(d.account.account_name)}</dd></div><div><dt>Татах хуваарь</dt><dd>${esc({ manual: "Гараар", instant: "Шууд", daily: "Өдөр бүр", weekly: "7 хоног бүр", monthly: "Сар бүр", quarterly: "Улирал бүр" }[d.account.schedule] || d.account.schedule)}</dd></div>` : `<div><dt>Данс</dt><dd class="muted">Холбоогүй</dd></div>`}
      ${p.storage_extra_bytes ? `<div><dt>Нэмэлт багтаамж</dt><dd>${bytes(p.storage_extra_bytes)}${p.storage_expires_at ? " · " + dd(p.storage_expires_at) + " хүртэл" : ""}</dd></div>` : ""}</dl>
    <form class="dr-plan" id="drPlan"><span>Багц олгох (үнэгүй)</span><select name="plan" aria-label="Багц">${PLAN_OPTS}</select><button class="btn btn-gold btn-sm">Олгох</button></form>
    <nav class="dr-tabs">${tabs.map(([k, l], i) => `<button type="button" data-tab="${k}" class="${i ? "" : "on"}">${esc(l)}</button>`).join("")}</nav>
    <div class="dr-pane">${panes.courses}</div>`;
  $("#drPlan", body).addEventListener("submit", async (e) => {
    e.preventDefault();
    const sel = e.target.plan, label = sel.selectedOptions[0].textContent;
    if (!confirm(`${t.name || t.username}-д «${label}» багцыг үнэгүй олгох уу?`)) return;
    try { const r = await api(`/api/admin/teachers/${encodeURIComponent(id)}/plan`, { method: "POST", body: { plan: sel.value } }); toast(r.unlimited ? "Олголоо · хугацаагүй" : `Олголоо · ${dd(r.until)} хүртэл`); openTeacher(id); }
    catch (x) { toast(x.message, true); }
  });
  $(".dr-tabs", body).addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    $$(".dr-tabs button", body).forEach((x) => x.classList.toggle("on", x === b));
    $(".dr-pane", body).innerHTML = panes[b.dataset.tab];
  });
}

/* ---------- Гүйлгээ ---------- */
VIEWS.transactions = {
  title: "Гүйлгээ", sub: "Бүх захиалга, төлбөр — шүүж харах, CSV-ээр татах",
  async render(tools, el, live) {
    const f = state.tx;
    tools.innerHTML = seg("st", [["paid", "Төлөгдсөн"], ["pending", "Хүлээгдэж буй"], ["all", "Бүгд"]], f.status) +
      `<button type="button" class="btn btn-ghost btn-sm" data-csv>${ic("down", 16)} CSV</button>`;
    el.innerHTML = `<form class="adm-filters" id="txF">
      <label>Төрөл<select name="kind"><option value="">Бүгд</option></select></label>
      <label>Эхлэх<input type="date" name="from" value="${esc(f.from)}"></label>
      <label>Дуусах<input type="date" name="to" value="${esc(f.to)}"></label>
      <label class="grow">Хайх<input type="search" name="q" value="${esc(f.q)}" placeholder="Нэр, худалдан авагч, багш, захиалгын дугаар"></label>
      <div class="adm-quick"><button type="button" data-range="0">Өнөөдөр</button><button type="button" data-range="6">7 хоног</button><button type="button" data-range="29">30 хоног</button><button type="button" data-range="month">Энэ сар</button><button type="button" data-range="">Бүх хугацаа</button></div>
    </form><div id="txOut"><div class="adm-loading"><i></i><i></i><i></i></div></div>`;
    const form = $("#txF");
    const qs = () => new URLSearchParams({ status: f.status, kind: f.kind, from: f.from, to: f.to, q: f.q }).toString();
    let kindsFilled = false, t;
    const load = async () => {
      const d = await api("/api/admin/transactions?" + qs());
      if (!live()) return;
      if (!kindsFilled) { form.kind.insertAdjacentHTML("beforeend", d.kinds.map((k) => `<option value="${esc(k.key)}">${esc(k.label)}</option>`).join("")); form.kind.value = f.kind; kindsFilled = true; }
      $("#txOut").innerHTML = `
        <section class="kp-grid">
          ${kpi("Төлөгдсөн", tg(d.totals.paid.total), `${num(d.totals.paid.count)} гүйлгээ`, "good")}
          ${kpi("Хүлээгдэж буй", tg(d.totals.pending.total), `${num(d.totals.pending.count)} төлөгдөөгүй захиалга`)}
          ${kpi("Үйлчилгээний хураамж", tg(d.totals.fees?.total), `${num(d.totals.fees?.count)} гүйлгээнээс`)}
          ${kpi("Дундаж", tg(d.totals.paid.count ? Math.round(d.totals.paid.total / d.totals.paid.count) : 0), "нэг гүйлгээнд")}
        </section>
        ${d.by_kind.length ? `<div class="kchips">${d.by_kind.map((k) => `<span><b>${esc(k.label)}</b>${tg(k.total)} · ${num(k.count)}</span>`).join("")}</div>` : ""}
        <div class="adm-table-wrap"><table class="adm-table" id="txT"><thead><tr><th data-sort="t" data-type="text">Огноо</th><th data-sort="title" data-type="text">Юу</th><th data-sort="buyerN" data-type="text">Худалдан авагч</th><th data-sort="teacherN" data-type="text">Багш</th><th data-sort="amount">Дүн</th><th data-sort="status" data-type="text">Төлөв</th></tr></thead><tbody></tbody></table></div>
        ${d.matched > d.rows.length ? `<p class="muted small">${num(d.matched)} гүйлгээнээс эхний ${num(d.rows.length)}-г харууллаа. Бүгдийг CSV-ээр татна уу.</p>` : ""}`;
      const rows = d.rows.map((o) => ({ ...o, t: o.paid_at || o.created_at, buyerN: o.buyer.name, teacherN: o.teacher.name }));
      sortable($("#txT"), rows, (o) => `<tr><td>${dt(o.t)}<small class="mono">${esc(o.id.slice(0, 12))}</small></td><td>${esc(o.title || "—")}<small>${esc(o.kind_label)}</small></td>
        <td ${o.buyer.id ? `data-student="${esc(o.buyer.id)}" class="clk"` : ""}>${who(o.buyer)}</td><td ${o.teacher.id ? `data-teacher="${esc(o.teacher.id)}" class="clk"` : ""}>${o.teacher.id ? who(o.teacher) : `<span class="muted">Платформ</span>`}</td>
        <td class="n"><b>${tg(o.amount + (o.fee || 0))}</b>${o.fee ? `<small>${tg(o.amount)} + ${tg(o.fee)}</small>` : ""}</td><td>${chip(o.status)}</td></tr>`);
    };
    const reload = () => { clearTimeout(t); t = setTimeout(() => load().catch((x) => ($("#txOut").innerHTML = empty(x.message))), 250); };
    form.addEventListener("input", (e) => { f[e.target.name] = e.target.value; reload(); });
    form.addEventListener("submit", (e) => e.preventDefault());
    form.addEventListener("click", (e) => {
      const b = e.target.closest("[data-range]"); if (!b) return;
      const now = new Date(), r = b.dataset.range;
      if (r === "") { f.from = f.to = ""; }
      else if (r === "month") { f.from = isoDay(new Date(now.getFullYear(), now.getMonth(), 1)); f.to = isoDay(now); }
      else { f.from = isoDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - +r)); f.to = isoDay(now); }
      form.from.value = f.from; form.to.value = f.to; reload();
    });
    tools.onclick = ((e) => {
      const b = e.target.closest("[data-seg=st] button");
      if (b) { f.status = b.dataset.val; $$("[data-seg=st] button", tools).forEach((x) => x.classList.toggle("on", x === b)); reload(); }
      if (e.target.closest("[data-csv]")) download("/api/admin/transactions?" + qs() + "&format=csv", `guilgee-${isoDay(new Date())}.csv`);
    });
    await load();
  },
};

/* ---------- Орлого, зарлага ---------- */
VIEWS.finance = {
  title: "Орлого, зарлага", sub: "Сар бүрийн орлого (борлуулалт, багтаамж), зарлага (багшид шилжүүлсэн, платформын зардал), цэвэр дүн",
  async render(tools, el, live) {
    tools.innerHTML = seg("months", [[6, "6 сар"], [12, "12 сар"], [24, "24 сар"]], state.months);
    tools.onclick = (e) => { const b = e.target.closest("[data-seg=months] button"); if (b) { state.months = +b.dataset.val; route(); } };
    const d = await api("/api/admin/finance?months=" + state.months);
    if (!live()) return;
    const R = d.range, A = d.all;
    el.innerHTML = `
    <section class="kp-grid">
      ${kpi("Орлого", tg(R.income), `борлуулалт ${tg(R.sales)} · багтаамж ${tg(R.storage)} · багц ${tg(R.plans)} · хураамж ${tg(R.fees)}`, "good")}
      ${kpi("Зарлага", tg(R.outgo), `багшид ${tg(R.payouts)} · зардал ${tg(R.expenses)}`, "bad")}
      ${kpi("Цэвэр", tg(R.net), `сүүлийн ${state.months} сард`, R.net < 0 ? "bad" : "")}
      ${kpi("Багшид өгөх үлдэгдэл", tg(A.owed), `шимтгэл хассан · хүсэлт гаргасан ${tg(A.pending)}`, A.pending ? "warn" : "")}
      ${kpi("Платформын ашиг", tg(A.profit), `шимтгэл ${tg(A.commission)} + хураамж ${tg(A.fees)} + багтаамж + багц − зардал`)}
      ${kpi("Данс дахь мөнгө", tg(A.cash), "нийт орлого − шилжүүлсэн − зардал")}
    </section>
    <section class="adm-card"><header><h3>Сар бүрийн орлого ба зарлага</h3><span class="lg"><i class="brand"></i>Орлого <i class="coral"></i>Зарлага</span></header>
      ${chart2(d.months, { a: "income", b: "outgo", label: (m) => MONTHS[+m.month.slice(5) - 1].replace("-р сар", "") })}</section>
    <div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Сар</th><th>Борлуулалт</th><th>Шимтгэл</th><th>Багтаамж</th><th>Багц</th><th>Хураамж</th><th>Нийт орлого</th><th>Багшид шилжүүлсэн</th><th>Зардал</th><th>Нийт зарлага</th><th>Цэвэр</th></tr></thead><tbody>
      ${[...d.months].reverse().map((m) => `<tr><td>${monthName(m.month)}<small>${num(m.orders)} гүйлгээ</small></td><td class="n">${tg(m.sales)}</td><td class="n">${tg(m.commission)}</td><td class="n">${tg(m.storage)}</td><td class="n">${tg(m.plans)}</td><td class="n">${tg(m.fees)}</td><td class="n"><b>${tg(m.income)}</b></td><td class="n">${tg(m.payouts)}</td><td class="n">${tg(m.expenses)}</td><td class="n">${tg(m.outgo)}</td><td class="n ${m.net < 0 ? "bad" : "good"}"><b>${tg(m.net)}</b></td></tr>`).join("")}
      <tr class="tot"><td>Нийт</td><td class="n">${tg(R.sales)}</td><td class="n">${tg(R.commission)}</td><td class="n">${tg(R.storage)}</td><td class="n">${tg(R.plans)}</td><td class="n">${tg(R.fees)}</td><td class="n">${tg(R.income)}</td><td class="n">${tg(R.payouts)}</td><td class="n">${tg(R.expenses)}</td><td class="n">${tg(R.outgo)}</td><td class="n">${tg(R.net)}</td></tr>
    </tbody></table></div>
    <div class="adm-grid2 fin">
      <section class="adm-card"><header><h3>Зардал бүртгэх</h3></header>
        <form class="exp-form" id="expF">
          <label>Огноо<input type="date" name="date" required value="${isoDay(new Date())}" max="${isoDay(new Date())}"></label>
          <label>Ангилал<input name="category" list="expCats" required maxlength="40" placeholder="Сервер, дэд бүтэц"><datalist id="expCats">${d.categories.map((c) => `<option value="${esc(c)}">`).join("")}</datalist></label>
          <label>Дүн (₮)<input name="amount" type="number" min="1" step="1" required inputmode="numeric"></label>
          <label class="wide">Тайлбар<input name="note" maxlength="300" placeholder="Жишээ: 10-р сарын сервер, ClickHouse"></label>
          <button class="btn btn-gold btn-sm">Бүртгэх</button>
        </form>
        ${d.by_category.length ? `<h4 class="dr-h">Ангиллаар (сүүлийн ${state.months} сар)</h4>${bars(d.by_category.map((c) => ({ name: c.category, count: c.total })), tg)}` : ""}
      </section>
      <section class="adm-card"><header><h3>Бүртгэсэн зардал</h3><span class="muted small">${num(d.expenses.length)} · ${tg(R.expenses)}</span></header>
        ${d.expenses.length ? `<ul class="feed exp">${d.expenses.map((e) => `<li><span><b>${esc(e.category)}</b><small>${dd(e.date)}${e.note ? " · " + esc(e.note) : ""} · ${esc(e.created_by)}</small></span><b>${tg(e.amount)}</b><button type="button" class="adm-x sm" data-del-exp="${esc(e.id)}" title="Устгах" aria-label="Устгах">${ic("trash", 15)}</button></li>`).join("")}</ul>` : empty("Энэ хугацаанд зардал бүртгээгүй")}
      </section>
    </div>`;
    $("#expF").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fm = e.target, b = $("button", fm); b.disabled = true;
      try { await api("/api/admin/expenses", { method: "POST", body: { date: fm.date.value, category: fm.category.value, amount: +fm.amount.value, note: fm.note.value } }); toast("Зардал бүртгэгдлээ ✓"); route(); }
      catch (x) { toast(x.message, true); b.disabled = false; }
    });
    el.onclick = (async (e) => {
      const b = e.target.closest("[data-del-exp]"); if (!b) return;
      if (!confirm("Энэ зардлыг устгах уу?")) return;
      try { await api("/api/admin/expenses/" + encodeURIComponent(b.dataset.delExp), { method: "DELETE" }); toast("Устгалаа"); route(); } catch (x) { toast(x.message, true); }
    });
  },
};

/* ---------- Татах хүсэлт ---------- */
const PST = { pending: ["Хүлээгдэж буй", "chip-amber"], sending: ["Банкаар илгээж буй", "chip-amber"], review: ["Шалгах шаардлагатай", "chip-coral"], paid: ["Шилжүүлсэн", "chip-teal"], rejected: ["Татгалзсан", "chip-coral"] };
// Хаан банк (Corporate Gateway): үлдэгдэл, шилжүүлэх данс — зөвхөн хянагчид.
let BANK = null;
const bankCard = (b) => !b?.configured
  ? `<section class="adm-card ad-bank off"><b>🏦 Хаан банк холбогдоогүй</b><small>KHAN_CGW_CONSUMER_KEY, KHAN_CGW_SECRET_KEY тохируулбал хүсэлтийг эндээс шууд шилжүүлнэ.</small></section>`
  : `<section class="adm-card ad-bank"><header><b>🏦 Хаан банк</b>${b.test ? `<span class="chip chip-amber">ТЕСТ орчин — бодит мөнгө шилжихгүй</span>` : `<span class="chip chip-teal">Бодит орчин</span>`}</header>
    <dl class="ad-acct"><div><dt>Шилжүүлэх данс</dt><dd><code>${esc(b.from_account || "—")}</code>${b.account_name ? `<small>${esc(b.account_name)}</small>` : ""}</dd></div>
      <div><dt>Боломжит үлдэгдэл</dt><dd><b>${b.available != null ? tg(b.available) : "—"}</b></dd></div>
      <div><dt>Гүйлгээний нууц үг</dt><dd>${b.tran_password ? "✓ тохируулсан" : `<span class="bad">✗ KHAN_CGW_TRAN_PASSWORD</span>`}</dd></div>
      <div><dt>Автомат шилжүүлэг</dt><dd>${b.auto ? `Асаалттай · ${tg(b.auto_max)} хүртэл` : "Унтраалттай — хянагч баталгаажуулна"}</dd></div></dl>
    ${b.error ? `<p class="ad-warn">${esc(b.error)}</p>` : ""}</section>`;
const payCard = (p) => `<article class="ad-card" data-pid="${esc(p.id)}" data-amount="${p.amount}" data-acct="${esc(p.bank_name + " " + p.account_no)}">
  <header><span class="chip ${PST[p.status]?.[1] || ""}">${PST[p.status]?.[0] || esc(p.status)}</span><small class="muted">${p.auto ? "Хуваариар" : "Гараар"}</small><time>${dt(p.created_at)}</time></header>
  <p class="ad-pay"><b>${tg(p.amount)}</b><span><a class="link" href="/t/${esc(p.teacher_username)}" target="_blank" rel="noopener">${esc(p.teacher_name || p.teacher_username)}</a> · ${esc(p.teacher_email || "")}</span></p>
  <dl class="ad-acct"><div><dt>Банк</dt><dd>${esc(p.bank_name)}</dd></div><div><dt>Данс</dt><dd><code>${esc(p.account_no)}</code> <button type="button" class="btn btn-ghost btn-sm" data-copy="${esc(p.account_no)}">Хуулах</button></dd></div><div><dt>Эзэмшигч</dt><dd>${esc(p.account_name)}${BANK?.configured && p.status !== "paid" && p.status !== "rejected" ? ` <button type="button" class="btn btn-ghost btn-sm" data-holder>ДНС-ээс шалгах</button><small class="ad-holder"></small>` : ""}</dd></div></dl>
  ${p.status === "pending" ? `${p.note ? `<p class="ad-warn">${esc(p.note)}</p>` : ""}<form class="ad-act ad-payact">${BANK?.configured ? `<button type="button" class="btn btn-gold btn-sm" data-send ${BANK.tran_password ? "" : `disabled title="Гүйлгээний нууц үг тохируулаагүй"`}>🏦 Хаанаар шилжүүлэх</button>` : ""}<input name="note" maxlength="300" placeholder="Гүйлгээний дугаар эсвэл татгалзсан шалтгаан" aria-label="Тайлбар"><button class="btn ${BANK?.configured ? "btn-ghost" : "btn-gold"} btn-sm" value="paid">✓ Гараар шилжүүлсэн</button><button class="btn btn-danger btn-sm" value="rejected">Татгалзах</button></form>`
    : p.status === "review" ? `<p class="ad-warn">${esc(p.note || "")}</p><form class="ad-act ad-payact"><input name="note" maxlength="300" placeholder="Хуулгын тэмдэглэл" aria-label="Тайлбар"><button class="btn btn-gold btn-sm" value="paid">✓ Хуулгад шилжсэн байна</button><button class="btn btn-ghost btn-sm" value="pending">Шилжээгүй — дахин илгээх</button><button class="btn btn-danger btn-sm" value="rejected">Татгалзах</button></form>`
    : p.status === "sending" ? `<p class="ad-done">⏳ Хаан банкаар илгээж байна… ${esc(p.bank_ref || "")}</p>`
    : `<p class="ad-done">${esc(p.processed_by || "")}${p.processed_at ? " · " + dt(p.processed_at) : ""}${p.note ? ` — ${esc(p.note)}` : ""}</p>`}
</article>`;
VIEWS.payouts = {
  title: "Орлого татах хүсэлт", sub: "«Хаанаар шилжүүлэх» дарахад платформын данснаас багшийн данс руу шууд шилжүүлнэ (эсвэл гараар шилжүүлж, тэмдэглэнэ). Татгалзвал дүн багшийн үлдэгдэлд буцаж орно. Аль ч тохиолдолд багшид мэдэгдэл очно.",
  st: "pending",
  async render(tools, el, live) {
    const self = VIEWS.payouts;
    tools.innerHTML = seg("pst", [["pending", "Шийдвэрлээгүй"], ["done", "Шийдвэрлэсэн"]], self.st);
    tools.onclick = (e) => { const b = e.target.closest("[data-seg=pst] button"); if (b) { self.st = b.dataset.val; route(); } };
    const [ps, bank] = await Promise.all([api("/api/admin/payouts" + (self.st === "pending" ? "" : "?status=all")), api("/api/admin/bank").catch(() => null)]);
    if (!live()) return;
    BANK = bank;
    const shown = self.st === "pending" ? ps : ps.filter((p) => p.status === "paid" || p.status === "rejected");
    const sum = shown.reduce((n, p) => n + (p.status === "rejected" ? 0 : p.amount), 0);
    el.innerHTML = bankCard(bank) + `<div class="ad-list">${shown.length ? `<p class="muted small">${shown.length} хүсэлт · нийт ${tg(sum)}</p>` + shown.map(payCard).join("") : empty(self.st === "pending" ? "Шийдвэрлээгүй хүсэлт алга 🎉" : "Шийдвэрлэсэн хүсэлт алга")}</div>`;
    el.onclick = async (e) => {
      const card = e.target.closest(".ad-card"); if (!card) return;
      const id = encodeURIComponent(card.dataset.pid);
      if (e.target.closest("[data-holder]")) {
        const out = $(".ad-holder", card), b = e.target.closest("[data-holder]"); b.disabled = true;
        try { const h = await api(`/api/admin/payouts/${id}/holder`); out.textContent = `ДНС: ${h.name}${h.iban ? " · " + h.iban : ""}`; out.className = "ad-holder ok"; }
        catch (x) { out.textContent = x.message; out.className = "ad-holder bad"; }
        b.disabled = false;
      }
      if (e.target.closest("[data-send]")) {
        if (!confirm(`${tg(+card.dataset.amount)}-ийг ${card.dataset.acct} руу Хаан банкаар шилжүүлэх үү?${BANK?.test ? "\n(ТЕСТ орчин — бодит мөнгө шилжихгүй)" : ""}`)) return;
        $$("button", card).forEach((b) => (b.disabled = true));
        try {
          const p = await api(`/api/admin/payouts/${id}/send`, { method: "POST" });
          if (p.status === "paid") toast(`✓ Шилжлээ${p.journal ? " · журнал " + p.journal : ""}`);
          else toast(p.note || "Шилжүүлэг амжилтгүй боллоо", true);
        } catch (x) { toast(x.message, true); }
        badges(); route();
      }
    };
    el.onsubmit = async (e) => {
      const pf = e.target.closest(".ad-payact"); if (!pf) return;
      e.preventDefault();
      const status = e.submitter?.value || "paid", card = pf.closest(".ad-card");
      if (status === "rejected" && !pf.note.value.trim()) { toast("Татгалзсан шалтгаанаа бичнэ үү", true); pf.note.focus(); return; }
      if (status === "paid" && !confirm("Энэ дүн багшийн данс руу шилжсэн үү?")) return;
      if (status === "pending" && !confirm("Мөнгө шилжээгүйг банкны хуулгаас шалгасан уу? Дараа нь дахин илгээж болно.")) return;
      $$("button", pf).forEach((b) => (b.disabled = true));
      try { await api(`/api/admin/payouts/${encodeURIComponent(card.dataset.pid)}`, { method: "POST", body: { status, note: pf.note.value } }); toast(status === "paid" ? "Шилжүүлсэн гэж тэмдэглэлээ ✓" : status === "pending" ? "Дахин илгээх боломжтой боллоо" : "Татгалзлаа"); badges(); route(); }
      catch (x) { toast(x.message, true); $$("button", pf).forEach((b) => (b.disabled = false)); }
    };
  },
};

/* ---------- Мэдүүлэг ---------- */
const KIND = { group: "Сургалтын бүлэг чат", team: "Суралцагчдын баг", dm: "Ангийн найзын чат", "": "Багштай чат" };
const repCard = (r) => `<article class="ad-card" data-id="${esc(r.id)}">
  <header><span class="chip ${r.status === "open" ? "chip-amber" : ""}">${esc(r.reason_label || r.reason)}</span><small class="muted">${esc(KIND[r.conv_kind] ?? "Чат")}</small><time>${dt(r.created_at)}</time></header>
  <p class="ad-who"><b>${esc(r.reporter_name || "Зочин")}</b> мэдүүлэв <span aria-hidden="true">→</span> <b>${esc(r.target_name || "Зочин")}</b></p>
  ${r.note ? `<p class="ad-note">«${esc(r.note)}»</p>` : ""}
  <ol class="ad-ctx">${(r.context || []).map((m) => `<li class="${m.reported ? "hit" : ""}"><b>${esc(m.name || "?")}</b><span>${esc(m.body)}</span><time>${dt(m.at).slice(11)}</time></li>`).join("")}</ol>
  ${r.status === "open" ? `<form class="ad-act ad-repact"><input name="resolution" maxlength="500" placeholder="Шийдвэр (жишээ нь: сануулсан, мессежийг устгасан)" aria-label="Шийдвэр"><label class="check"><input type="checkbox" name="del">Мессежийг устгах</label><button class="btn btn-gold btn-sm">Шийдвэрлэх</button></form>`
    : `<p class="ad-done">✓ ${esc(r.resolved_by || "")}${r.resolved_at ? " · " + dt(r.resolved_at) : ""}${r.resolution ? ` — ${esc(r.resolution)}` : ""}</p>`}
</article>`;
VIEWS.reports = {
  title: "Чатын мэдүүлэг", sub: "Зөвхөн мэдүүлсэн мессеж болон түүний өмнөх хэдэн мессежийг харуулна. Шийдвэрлэсний дараа бүртгэлтэй мэдүүлэгчид мэдэгдэл очно.",
  st: "open",
  async render(tools, el, live) {
    const self = VIEWS.reports;
    tools.innerHTML = seg("rst", [["open", "Нээлттэй"], ["resolved", "Шийдвэрлэсэн"]], self.st);
    tools.onclick = (e) => { const b = e.target.closest("[data-seg=rst] button"); if (b) { self.st = b.dataset.val; route(); } };
    const rs = await api("/api/admin/reports?status=" + self.st);
    if (!live()) return;
    el.innerHTML = `<div class="ad-list">${rs.length ? rs.map(repCard).join("") : empty(self.st === "open" ? "Нээлттэй мэдүүлэг алга 🎉" : "Шийдвэрлэсэн мэдүүлэг алга")}</div>`;
    el.onsubmit = async (e) => {
      const f = e.target.closest(".ad-repact"); if (!f) return;
      e.preventDefault();
      const b = $("button", f); b.disabled = true;
      try { await api(`/api/admin/reports/${encodeURIComponent(f.closest(".ad-card").dataset.id)}/resolve`, { method: "POST", body: { resolution: f.resolution.value, delete_message: f.del.checked } }); toast("Шийдвэрлэлээ ✓"); badges(); route(); }
      catch (x) { toast(x.message, true); b.disabled = false; }
    };
  },
};

/* ---------- Нөөцөөс сэргээх, ZIP хуулах ---------- */
const BK_KIND = { "pre-restore": ["Сэргээлтийн өмнөх", "chip-amber"], upload: ["Хуулсан", "chip-teal"] };
const RST = {
  validating: ["Нөөцийг шалгаж байна", "chip-amber"], backup: ["Safety backup авч байна", "chip-amber"],
  restoring: ["Сэргээж байна", "chip-amber"], rollback: ["Буцааж байна", "chip-coral"],
  done: ["Амжилттай", "chip-teal"], failed: ["Амжилтгүй", "chip-coral"],
};
const RS_RUNNING = new Set(["validating", "backup", "restoring", "rollback"]);
const rsRunning = (st) => !!st && (st.running || RS_RUNNING.has(st.state));
let rsTimer = 0;

const PAYOUT_ST = { pending: "хүлээгдэж буй", sending: "шилжиж буй", review: "шалгах", paid: "шилжүүлсэн", rejected: "татгалзсан" };
const payoutSt = (k) => (k ? PAYOUT_ST[k] || k : "алга");
// Сэргээлтийн өмнөх (safety) ба сэргээсэн өгөгдлийн төлбөрийн зөрүү
const payDiff = (d) => {
  if (!d) return "";
  const cnt = (m) => Object.entries(m || {}).map(([k, v]) => `${esc(payoutSt(k))}: ${num(v)}`).join(", ") || "—";
  return `<div class="bk-diff">
    <p class="small"><b>Шилжээгүй төлөвт буцсан татах хүсэлт:</b> ${num(d.lost_payouts)} (${tg(d.lost_payout_amount)}) · <b>алга болсон төлөгдсөн захиалга:</b> ${num(d.lost_orders)} (${tg(d.lost_order_amount)})</p>
    <small class="muted">Татах хүсэлт — сэргээлтийн өмнө: ${cnt(d.payouts_before)}; одоо: ${cnt(d.payouts_after)}. Төлөгдсөн захиалга — өмнө ${num(d.paid_orders_before)}, одоо ${num(d.paid_orders_after)}.</small>
    ${(d.lost_payout_list || []).length ? `<details><summary>Татах хүсэлтүүд (${num(d.lost_payout_list.length)})</summary><ul class="bk-loss">${d.lost_payout_list.map((p) => `<li><code>${esc(p.id)}</code> · ${tg(p.amount)} · ${esc(payoutSt(p.before))} → ${esc(payoutSt(p.after))}${p.journal ? ` · журнал ${esc(p.journal)}` : ""}</li>`).join("")}</ul></details>` : ""}
    ${(d.lost_order_list || []).length ? `<details><summary>Захиалгууд (${num(d.lost_order_list.length)})</summary><ul class="bk-loss">${d.lost_order_list.map((o) => `<li><code>${esc(o.id)}</code> · ${esc(o.kind || "")} · ${tg(o.amount)} → ${esc(o.after || "алга")}</li>`).join("")}</ul></details>` : ""}
  </div>`;
};
// Банкны шилжүүлгийн зогсолт (сэргээлтийн дараа) — хянагч тулгаад тодорхой товчоор сэргээнэ
const holdBox = (h) => !h ? "" : `<section class="adm-card bk-hold" role="alert">
  <header><h3>⚠️ Автомат татах, банкны шилжүүлэг түр зогссон</h3><span class="chip chip-coral">Төлбөр тулгах шаардлагатай</span></header>
  <p class="small">${h.since ? dt(h.since) + "-д " : ""}өгөгдлийн санг <code>${esc(h.backup || "—")}</code> нөөцөөс сэргээсэн тул давхар төлбөрөөс сэргийлж шилжүүлэг зогссон. Нөөцөөс хойш шилжүүлсэн татах хүсэлт дахин «хүлээгдэж буй» болсон байж болзошгүй — банкны хуулгатай тулгаж, «Татах хүсэлт» хэсэгт гараар засаад доорх товчийг дарна уу.</p>
  ${payDiff(h.payments)}
  <div><button type="button" class="btn btn-danger btn-sm" data-hold-release>Төлбөрийг тулгасан — шилжүүлгийг сэргээх</button></div>
</section>`;

const bkRow = (f, canRestore, busy, allowed = true) => `<div class="bk-row">
  <div class="bk-info"><code>${esc(f.name)}</code>${BK_KIND[f.kind] ? `<span class="chip ${BK_KIND[f.kind][1]}">${BK_KIND[f.kind][0]}</span>` : ""}<small class="muted">${bytes(f.size)} · ${dt(f.created_at)}</small></div>
  <div class="bk-acts">
    <button type="button" class="btn btn-ghost btn-sm" data-bk-dl="${esc(f.name)}">${ic("down", 15)} Татах</button>
    ${canRestore ? `<button type="button" class="btn btn-ghost btn-sm" data-bk-restore="${esc(f.name)}" data-size="${+f.size || 0}"${busy || !allowed ? " disabled" : ""}${allowed ? "" : ' title="Зөвхөн нууц үгээр нэвтэрсэн хянагч сэргээнэ"'}>${ic("restore", 15)} Сэргээх</button>` : ""}
    <button type="button" class="btn btn-ghost btn-sm" data-bk-del="${esc(f.name)}" aria-label="Устгах" title="Устгах"${busy ? " disabled" : ""}>${ic("trash", 15)}</button>
  </div>
</div>`;

// Сэргээлтийн төлөвийн самбар (#bkStatus)
function drawRestore(st) {
  const box = $("#bkStatus"); if (!box) return;
  if (!st || !st.state || st.state === "idle") { box.hidden = true; return; }
  const run = rsRunning(st);
  const [lbl, tone] = RST[st.state] || [st.state, ""];
  let p = st.state === "done" ? 100 : 0;
  if (st.state === "restoring" && st.rows_total) p = Math.min(100, pct(st.rows, st.rows_total));
  else if (run && st.tables_total) p = Math.min(100, pct(st.tables_done, st.tables_total));
  box.hidden = false;
  box.className = "adm-card bk-status" + (st.state === "failed" ? " bad" : st.state === "done" ? " good" : "");
  box.innerHTML = `<header><h3>${run ? "Сэргээлт явагдаж байна" : "Сүүлийн сэргээлт"}</h3><span class="chip ${tone}">${esc(lbl)}</span></header>
    ${st.maintenance ? `<p class="bk-maint">⚠️ Сайт засварын горимд байна — хэрэглэгчид «Систем засвартай байна» хуудас харж байна.</p>` : ""}
    <p class="small">Нөөц: <code>${esc(st.backup || "—")}</code>${st.safety ? ` · Сэргээлтийн өмнөх байдал: <code>${esc(st.safety)}</code>` : ""}</p>
    ${run ? `<div class="bk-bar" role="progressbar" aria-label="Сэргээлтийн явц" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><i style="width:${p}%"></i></div>
    <small class="muted">${st.table ? `Хүснэгт: <code>${esc(st.table)}</code> · ` : ""}${num(st.tables_done)}/${num(st.tables_total)} хүснэгт${st.rows_total ? ` · ${num(st.rows)}/${num(st.rows_total)} мөр` : ""}</small>` : ""}
    ${st.message ? `<p class="small">${esc(st.message)}</p>` : ""}
    ${st.error ? `<p class="bk-err" role="alert">${esc(st.error)}</p>` : ""}
    ${st.payments ? payDiff(st.payments) : ""}
    ${st.recheck ? `<p class="small">${esc(st.recheck)}</p>` : ""}
    <small class="muted">${st.admin ? esc(st.admin) + " · " : ""}Эхэлсэн ${dt(st.started_at)}${st.finished_at ? ` · Дууссан ${dt(st.finished_at)}` : ""}</small>`;
}

// Төлөвийг шууд fetch-ээр (api() 401/403-т нэвтрэх цонх гаргадаг — сэргээлтийн үеийн түр алдаанд гаргахгүй)
async function fetchRestore() {
  const r = await fetch("/api/admin/backups/restore-status", { headers: authHdr(), credentials: "same-origin", cache: "no-store" });
  if (!r.ok) { const e = new Error("status " + r.status); e.status = r.status; throw e; }
  return r.json();
}

// Ажил дуустал 2 секунд тутам асууна; дуусвал мэдэгдээд жагсаалтыг шинэчилнэ. Өөр хэсэг рүү шилжвэл зогсоно.
function pollRestore(live) {
  clearTimeout(rsTimer);
  const tick = async () => {
    if (!live()) return;
    let st = null;
    try { st = await fetchRestore(); } catch (x) {
      // Амжилттай сэргээлт бүх нэвтрэлтийг (хянагчийнхыг ч) хүчингүй болгодог — дахин нэвтэрсний дараа төлөв харагдана.
      if (x.status === 401) { showLogin(true, "Өгөгдлийн сан сэргээгдэж, бүх нэвтрэлт хүчингүй боллоо. Дахин нэвтэрч «Систем» хэсгээс сэргээлтийн дүнг харна уу."); return; }
    }
    if (!live()) return;
    if (st) {
      drawRestore(st);
      if (!rsRunning(st)) {
        if (st.state === "done") toast("Өгөгдлийн сан амжилттай сэргээгдлээ ✓");
        else if (st.state === "failed") toast("Сэргээлт амжилтгүй — дэлгэрэнгүйг «Сүүлийн сэргээлт» хэсгээс харна уу", true);
        route(); return;
      }
    }
    rsTimer = setTimeout(tick, 2000);
  };
  rsTimer = setTimeout(tick, 2000);
}

// Сэргээх баталгаажуулалт: юу болохыг тайлбарлаж, «СЭРГЭЭХ» гэж бичсэн үед л товч идэвхжинэ. Эхэлсэн бол true.
function restoreModal(name, size) {
  return new Promise((resolve) => {
    const prev = document.activeElement;
    const mins = Math.max(2, Math.ceil((+size || 0) / (15 * 1048576)) + 1);
    const m = document.createElement("div");
    m.className = "bk-modal";
    m.innerHTML = `<div class="bk-modal-scrim" data-bkm-close></div>
    <section class="bk-modal-card" role="dialog" aria-modal="true" aria-labelledby="bkmTitle">
      <header><h2 id="bkmTitle">Өгөгдлийн санг нөөцөөс сэргээх</h2><button type="button" class="adm-x" data-bkm-close aria-label="Хаах">✕</button></header>
      <div class="bk-modal-body">
        <p class="bk-warn">Одоогийн өгөгдлийн сан бүхэлдээ <code>${esc(name)}</code> (${bytes(size)}) нөөцийн агуулгаар солигдоно. Энэ нөөцөөс хойш бүртгэгдсэн бүх өгөгдөл (шинэ хэрэглэгч, төлбөр, мессеж, явц г.м.) алга болно.</p>
        <ul>
          <li>Эхлээд нөөц файлыг бүрэн шалгана — энэ үед сайт хэвийн ажиллана.</li>
          <li>Дараа нь сайт <b>засварын горимд</b> шилжинэ: хэрэглэгчид «Систем засвартай байна» гэж харна. Ойролцоогоор <b>${mins} минут</b> (нөөц, одоогийн сангийн хэмжээнээс хамаарна).</li>
          <li>Солихын өмнө одоогийн сангийн <b>safety backup</b> (<code>surgalt-pre-restore-…</code>) автоматаар үүснэ. Алдаа гарвал систем түүгээр өөрөө буцаана.</li>
          <li>Амжилттай бол бүх хэрэглэгч (та ч) <b>дахин нэвтэрнэ</b>; нөөцөөс хойш устгасан бүртгэл, сольсон нууц үг нөөцийн үеийн байдал руу буцна.</li>
          <li>Давхар төлбөрөөс сэргийлж <b>автомат татах, банкны шилжүүлэг зогсоно</b> — та төлбөрийг банкны хуулгатай тулгаад самбараас сэргээнэ.</li>
          <li><b>Файлын сан</b> (багш нарын хуулсан файл, зураг, видео) өгөгдлийн сангийн сэргээлтэд ордоггүй — өөрчлөгдөхгүй.</li>
          <li>Дууссаны дараа шинэ нөөц хувилбар үүсгэхийг зөвлөж байна.</li>
        </ul>
        <label>Үргэлжлүүлэх бол <b>СЭРГЭЭХ</b> гэж бичнэ үү<input data-bkm-input autocomplete="off" spellcheck="false" autocapitalize="characters" inputmode="text"></label>
        <p class="bk-err" role="alert" hidden></p>
      </div>
      <footer><button type="button" class="btn btn-ghost" data-bkm-close>Болих</button><button type="button" class="btn btn-danger" data-bkm-go disabled>${ic("restore", 16)} Сэргээх</button></footer>
    </section>`;
    document.body.append(m); document.documentElement.classList.add("adm-noscroll");
    const inp = $("[data-bkm-input]", m), go = $("[data-bkm-go]", m), err = $(".bk-err", m);
    const ok = () => inp.value.trim() === "СЭРГЭЭХ";
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(false); } };
    const close = (v) => {
      document.removeEventListener("keydown", onKey, true);
      m.remove(); document.documentElement.classList.remove("adm-noscroll"); prev?.focus?.(); resolve(v);
    };
    document.addEventListener("keydown", onKey, true);
    inp.addEventListener("input", () => { go.disabled = !ok(); });
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter" && ok() && !go.disabled) go.click(); });
    m.addEventListener("click", async (e) => {
      if (e.target.closest("[data-bkm-close]")) { close(false); return; }
      if (!e.target.closest("[data-bkm-go]") || go.disabled || !ok()) return;
      go.disabled = true; err.hidden = true;
      try { await api(`/api/admin/backups/${encodeURIComponent(name)}/restore`, { method: "POST", body: { confirm: inp.value.trim() } }); close(true); }
      catch (x) { err.textContent = x.message; err.hidden = false; go.disabled = !ok(); }
    });
    setTimeout(() => inp.focus(), 30);
  });
}

// ZIP хуулах (XHR — явцыг харуулна)
function uploadBackup(file, onProgress) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("POST", "/api/admin/backups/upload");
    for (const [k, v] of Object.entries(authHdr())) x.setRequestHeader(k, v);
    x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
    x.onload = () => {
      let d = null; try { d = JSON.parse(x.responseText); } catch {}
      if (x.status >= 200 && x.status < 300) { resolve(d); return; }
      if (x.status === 401) showLogin(true);
      reject(new Error(d?.error || "Алдаа гарлаа (" + x.status + ")"));
    };
    x.onerror = () => reject(new Error("Сүлжээний алдаа — дахин оролдоно уу"));
    x.onabort = () => reject(new Error("Хуулалт цуцлагдлаа"));
    const fd = new FormData(); fd.append("file", file, file.name); x.send(fd);
  });
}

/* ---------- Ачаалал ---------- */
// Серверийн ачааллын хяналт: одоогийн төлөв, хамгийн их ачаалал (оргил) хэзээ ямар байсан, сүүлийн 24 цагийн график,
// хамгийн их цаг зарцуулдаг ба хамгийн удаан замууд. 5 секунд тутам шинэчлэгдэнэ.
const msFmt = (ms) => { ms = +ms || 0; return ms >= 1000 ? (ms / 1000).toFixed(ms >= 10000 ? 0 : 1) + " сек" : ms >= 10 ? Math.round(ms) + " мс" : ms.toFixed(1) + " мс"; };
const p1 = (v) => (+v || 0).toFixed(1);
const hm = (t) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
// Шугаман график (SVG): pts = [[x(unix сек), y], …]; оргил цэгийг тэмдэглэнэ.
function lineChart(title, pts, fmt, tone = "brand", sub = "") {
  if (pts.length < 2) return `<section class="adm-card ld-chart"><header><h3>${esc(title)}</h3></header>${empty("Өгөгдөл цуглуулж байна…")}</section>`;
  const W = 600, H = 120, x0 = pts[0][0], x1 = pts[pts.length - 1][0], max = Math.max(...pts.map((p) => p[1]), 1e-9);
  const X = (x) => ((x - x0) / Math.max(1, x1 - x0)) * W, Y = (y) => H - 4 - (Math.max(0, y) / max) * (H - 12);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join("");
  const top = pts.reduce((a, b) => (b[1] > a[1] ? b : a));
  return `<section class="adm-card ld-chart ld-${tone}"><header><h3>${esc(title)}</h3><span class="muted small">оргил <b>${fmt(top[1])}</b> · ${hm(top[0] * 1000)}${sub ? " · " + sub : ""}</span></header>
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(title)}"><path class="ld-area" d="${d}L${W},${H}L0,${H}Z"/><path class="ld-line" d="${d}"/><circle class="ld-dot" cx="${X(top[0]).toFixed(1)}" cy="${Y(top[1]).toFixed(1)}" r="3.5"/></svg>
    <div class="ld-axis"><span>${hm(x0 * 1000)}</span><span>${hm(((x0 + x1) / 2) * 1000)}</span><span>${hm(x1 * 1000)}</span></div></section>`;
}
VIEWS.load = {
  title: "Ачаалал", sub: "Серверийн одоогийн ба хамгийн их ачаалал, удаан замууд — 5 секунд тутам шинэчлэгдэнэ",
  hours: 1, timer: 0,
  async render(tools, el, live) {
    const self = VIEWS.load;
    clearTimeout(self.timer);
    tools.innerHTML = seg("hours", [[1, "1 цаг"], [6, "6 цаг"], [24, "24 цаг"]], self.hours) + `<button type="button" class="btn btn-ghost btn-sm" data-ld-reset title="Бүртгэлийг цэвэрлэж шинээр эхлүүлэх (оновчлолын өмнө/дараа харьцуулахад)">${ic("refresh", 16)} Цэвэрлэх</button>`;
    tools.onclick = async (e) => {
      const b = e.target.closest("[data-seg=hours] button"); if (b) { self.hours = +b.dataset.val; route(); return; }
      if (e.target.closest("[data-ld-reset]") && confirm("Ачааллын бүртгэл (оргил, замуудын хугацаа, график)-ийг цэвэрлэх үү?")) {
        try { await api("/api/admin/load/reset", { method: "POST" }); toast("Цэвэрлэлээ ✓"); route(); } catch (x) { toast(x.message, true); }
      }
    };
    const draw = (d) => {
      const N = d.now || {}, P = d.peaks || {}, cut = Date.now() / 1000 - self.hours * 3600;
      const M = (d.minutes || []).filter((m) => m.t >= cut);
      const pk = (k, fmt, note) => { const p = P[k]; return p ? `<b>${fmt(p.value)}</b><small>${dt(p.at)}${note && p.note ? " · " + esc(p.note) : ""}</small>` : `<b>—</b><small>бүртгэгдээгүй</small>`; };
      const hot = (v, warn) => (v >= warn ? "warn" : "");
      const routes = (d.routes || []).filter((r) => r.count > 0);
      const totalUs = routes.reduce((a, r) => a + r.total_us, 0) || 1;
      const slowest = routes.filter((r) => r.avg_ms > 0 && r.count >= 3).sort((a, b) => b.avg_ms - a.avg_ms).slice(0, 12);
      const row = (r) => `<tr><td><code>${esc(r.route)}</code></td><td class="n">${num(r.count)}</td><td class="n"><b>${r.avg_ms ? msFmt(r.avg_ms) : "—"}</b></td><td class="n">${r.max_ms ? msFmt(r.max_ms) : "—"}</td><td class="n">${r.total_us ? p1((r.total_us / totalUs) * 100) + "%" : "—"}</td><td class="n">${r.err ? `<b class="ld-bad">${num(r.err)}</b>` : "0"}</td></tr>`;
      const thead = `<thead><tr><th>Зам</th><th>Хүсэлт</th><th>Дундаж</th><th>Хамгийн удаан</th><th>Нийт цагийн хувь</th><th>Алдаа (5xx)</th></tr></thead>`;
      el.innerHTML = `
      <h2 class="adm-h">Одоо</h2>
      <section class="kp-grid small">
        ${kpi("Серверийн CPU", N.sys >= 0 ? p1(N.sys) + "%" : "—", `${num(N.cores)} цөм · бүх программ нийлээд ${N.sys >= 0 ? useBar(N.sys, 100) : ""}`, hot(N.sys, 85))}
        ${kpi("Surgalt-ын CPU", p1(N.cpu) + "%", `серверийн нийт хүчин чадлаас ${useBar(N.cpu, 100)}`, hot(N.cpu, 70))}
        ${kpi("Хүсэлт / секунд", p1(N.rps), `зэрэг боловсруулж буй: ${num(N.conc)}`)}
        ${kpi("Санах ой", bytes(N.mem), `идэвхтэй ${bytes(N.heap)}`)}
        ${kpi("Шууд холболт", num(N.ws), `WebSocket · ${num(N.goroutines)} goroutine`)}
      </section>

      <h2 class="adm-h">Хамгийн их ачаалал <span class="ld-since">${dt(d.since)}-с хойш</span></h2>
      <section class="ld-peaks">
        <div class="ld-peak"><span>Серверийн CPU</span>${pk("sys", (v) => p1(v) + "%")}</div>
        <div class="ld-peak"><span>Surgalt-ын CPU</span>${pk("cpu", (v) => p1(v) + "%")}</div>
        <div class="ld-peak"><span>Нэг минутын хүсэлт</span>${pk("rpm", num)}</div>
        <div class="ld-peak"><span>Хүсэлт / секунд</span>${pk("rps", p1)}</div>
        <div class="ld-peak"><span>Зэрэг хүсэлт</span>${pk("conc", num)}</div>
        <div class="ld-peak"><span>Шууд холболт</span>${pk("ws", num)}</div>
        <div class="ld-peak"><span>Санах ой</span>${pk("mem", bytes)}</div>
        <div class="ld-peak"><span>Хамгийн удаан хүсэлт</span>${pk("slow", msFmt, true)}</div>
      </section>

      <h2 class="adm-h">Сүүлийн ${self.hours} цаг</h2>
      <div class="adm-grid2">
        ${lineChart("Хүсэлт / минут", M.map((m) => [m.t, m.req]), num)}
        ${lineChart("Дундаж хариу өгөх хугацаа", M.map((m) => [m.t, m.timed ? m.dur_us / m.timed / 1000 : 0]), msFmt, "teal")}
        ${lineChart("Серверийн CPU (%)", M.map((m) => [m.t, Math.max(0, m.sys)]), (v) => p1(v) + "%", "coral", "бүх программ")}
        ${lineChart("Surgalt-ын CPU (%)", M.map((m) => [m.t, m.cpu]), (v) => p1(v) + "%", "violet")}
      </div>

      <h2 class="adm-h">Хамгийн их цаг зарцуулдаг замууд</h2>
      <p class="muted small" style="margin:-4px 0 12px">Серверийн нийт боловсруулах цагийн хамгийн их хувийг эзэлдэг хүсэлтүүд — эдгээрийг хурдлуулбал ачаалал хамгийн их буурна. Файл, видео, зураг татах зам хугацааны тооцоонд ороогүй.</p>
      ${routes.length ? `<div class="adm-table-wrap"><table class="adm-table">${thead}<tbody>${routes.slice(0, 15).map(row).join("")}</tbody></table></div>` : empty("Хүсэлт бүртгэгдээгүй байна")}

      <h2 class="adm-h">Дунджаар хамгийн удаан замууд</h2>
      ${slowest.length ? `<div class="adm-table-wrap"><table class="adm-table">${thead}<tbody>${slowest.map(row).join("")}</tbody></table></div>` : empty("Хангалттай өгөгдөл алга (зам бүрт дор хаяж 3 хүсэлт)")}

      <h2 class="adm-h">Удаан хүсэлтүүд <span class="ld-since">${num(d.slow_ms)} мс-ээс удаан, сүүлийн ${num((d.slow || []).length)}</span></h2>
      ${(d.slow || []).length ? `<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Хэзээ</th><th>Зам</th><th>Хугацаа</th><th>Код</th></tr></thead><tbody>${d.slow.slice().reverse().map((s) => `<tr><td>${dt(s.at)}</td><td><code>${esc(s.route)}</code></td><td class="n"><b>${msFmt(s.ms)}</b></td><td class="n">${s.status}</td></tr>`).join("")}</tbody></table></div>` : empty("Удаан хүсэлт бүртгэгдээгүй ✓")}`;
    };
    const tick = async () => {
      if (!live()) return;
      try { const d = await api("/api/admin/load"); if (!live()) return; draw(d); } catch (x) { if (live() && !el.querySelector(".ld-peaks")) el.innerHTML = empty(x.message); }
      if (live()) self.timer = setTimeout(tick, document.hidden ? 15000 : 5000);
    };
    await tick();
  },
};

/* ---------- Систем ---------- */
const uptime = (sec) => { sec = +sec || 0; const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60); return d ? `${d} өдөр ${h} цаг` : h ? `${h} цаг ${m} мин` : `${m} мин`; };
const useBar = (used, total) => total ? `<span class="use" title="${pct(used, total)}% ашиглагдсан"><i style="width:${Math.min(100, pct(used, total))}%"></i></span>` : "";
const FOLDER = { teachers: "Багш нарын файл (хичээл, ном, видео)", boards: "Цагаан самбарын зураг", "(үндсэн)": "Үндсэн хавтас" };
VIEWS.system = {
  title: "Систем", sub: "Файлын сан, өгөгдлийн сангийн хэмжээ, дискний сул зай, серверийн төлөв",
  fresh: false,
  async render(tools, el, live) {
    const self = VIEWS.system;
    tools.innerHTML = `<button type="button" class="btn btn-gold btn-sm" data-backup-now>${ic("down", 16)} Одоо нөөцлөх</button><button type="button" class="btn btn-ghost btn-sm" data-fresh>${ic("refresh", 16)} Шинээр тооцох</button>`;
    tools.onclick = async (e) => {
      if (e.target.closest("[data-fresh]")) { self.fresh = true; route(); return; }
      const b = e.target.closest("[data-backup-now]");
      if (!b || b.disabled) return;
      b.disabled = true; b.innerHTML = `${ic("refresh", 16)} Бэлдэж байна…`;
      try { const r = await api("/api/admin/backups", { method: "POST" }); toast(`Нөөцлөлөө ✓ ${r?.name || ""}`); route(); }
      catch (x) { toast(x.message, true); b.disabled = false; b.innerHTML = `${ic("down", 16)} Одоо нөөцлөх`; }
    };
    const [d, bk] = await Promise.all([
      api("/api/admin/system" + (self.fresh ? "?fresh=1" : "")),
      api("/api/admin/backups").catch(() => null),
    ]); self.fresh = false;
    if (!live()) return;
    const F = d.files, D = d.db, S = d.server;
    const fUsed = F ? F.disk_total - F.disk_free : 0, low = F && F.disk_total && F.disk_free / F.disk_total < 0.1;
    const dbDisk = (D?.disks || [])[0];
    el.innerHTML = `
    <h2 class="adm-h">Файлын сан</h2>
    ${F ? `<section class="kp-grid">
      ${kpi("Файлын сангийн хэмжээ", bytes(F.bytes), `${num(F.files)} файл`)}
      ${kpi("Дискний сул зай", bytes(F.disk_free), `нийт ${bytes(F.disk_total)} · ашиглагдсан ${pct(fUsed, F.disk_total)}% ${useBar(fUsed, F.disk_total)}`, low ? "warn" : "")}
      ${kpi("Файлын сангийн эзлэх хувь", pct(F.bytes, F.disk_total) + "%", "дискний нийт багтаамжаас")}
    </section>
    <section class="adm-card"><header><h3>Хавтсаар</h3><span class="muted small">${esc(F.root)} · ${dt(d.files_at)}-д тооцсон</span></header>
      ${bars((F.folders || []).map((f) => ({ name: `${FOLDER[f.name] || f.name} · ${num(f.files)} файл`, count: f.bytes })), bytes)}
      ${d.files_err ? `<p class="muted small">⚠️ ${esc(d.files_err)}</p>` : ""}</section>` : empty("Файлын сан тохируулаагүй")}

    <h2 class="adm-h">Өгөгдлийн сан</h2>
    ${D ? `<section class="kp-grid">
      ${kpi("Өгөгдлийн сангийн хэмжээ", bytes(D.bytes), D.raw ? `шахаагүй ${bytes(D.raw)} · ${(D.raw / D.bytes).toFixed(1)}× шахалт` : "дискэн дээрх (шахсан) хэмжээ")}
      ${kpi("Нийт мөр", num(D.rows), `${num((D.tables || []).length)} хүснэгт`)}
      ${dbDisk ? kpi("Сангийн серверийн сул зай", bytes(dbDisk.free), `нийт ${bytes(dbDisk.total)} · ашиглагдсан ${pct(dbDisk.total - dbDisk.free, dbDisk.total)}% ${useBar(dbDisk.total - dbDisk.free, dbDisk.total)}`, dbDisk.total && dbDisk.free / dbDisk.total < 0.1 ? "warn" : "") : ""}
      ${kpi("Хөдөлгүүр", esc(D.engine || "—"), [D.version, D.database].filter(Boolean).map(esc).join(" · "))}
    </section>
    ${(D.tables || []).length ? `<div class="adm-table-wrap"><table class="adm-table" id="dbT"><thead><tr><th data-sort="name" data-type="text">Хүснэгт</th><th data-sort="rows">Мөр</th><th data-sort="bytes">Дискэн дээр</th><th data-sort="raw">Шахаагүй</th><th data-sort="ratio">Шахалт</th></tr></thead><tbody></tbody></table></div>` : ""}` : ""}
    ${d.db_err ? `<p class="adm-empty">⚠️ Өгөгдлийн сангийн хэмжээг уншиж чадсангүй: ${esc(d.db_err)}</p>` : ""}

    <h2 class="adm-h">Нөөц хувилбар (backup)</h2>
    <p class="muted small" style="margin:-4px 0 12px">Бүх хүснэгтийн өгөгдлийг нэг ZIP файл (хүснэгт тус бүр <code>.jsonl</code> + <code>manifest.json</code>) болгон сервер дискэн дээр үүсгэнэ. Сервер доорх хуваарьаар автоматаар нөөцлөж, хуучныг нь устгана; бэлэн файлыг жагсаалтаас татна. Файл бүрэн өгөгдөл (нууц мэдээлэл) агуулах тул зөвхөн хянагчид татагдана.</p>
    <section class="adm-card">
      <header><h3>Автомат хуваарь</h3><span class="muted small" id="bkNext"></span></header>
      ${bk ? `<div class="bk-sched" style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end">
        <label style="display:flex;flex-direction:column;gap:4px;font-size:13px">Давтамж<select id="bkInterval">
          <option value="0">Унтраах</option>
          <option value="12">12 цаг тутам</option>
          <option value="24">Өдөр бүр</option>
          <option value="168">7 хоногт нэг</option>
          <option value="720">30 хоногт нэг</option>
        </select></label>
        <label style="display:flex;flex-direction:column;gap:4px;font-size:13px">Хадгалах тоо<input type="number" id="bkKeep" min="1" max="365" step="1" style="width:90px"></label>
        <button type="button" class="btn btn-gold btn-sm" data-bk-save>Хуваарь хадгалах</button>
      </div>` : `<p class="muted small">Хуваарийн мэдээлэл ачаалж чадсангүй. Хуудсаа сэргээнэ үү.</p>`}
    </section>
    ${holdBox(bk?.payout_hold)}
    <section class="adm-card bk-status" id="bkStatus" aria-live="polite" hidden></section>
    <section class="adm-card">
      <header><h3>Нөөц файлууд</h3><div class="bk-head"><span class="muted small">${num((bk?.backups || []).length)} файл</span>${bk?.can_restore ? `<label class="btn btn-ghost btn-sm bk-up" title="Өөр серверээс татсан нөөц ZIP-ийг оруулах (дээд хэмжээ ${bytes(bk.upload_max)})">${ic("upload", 15)} ZIP оруулах<input type="file" accept=".zip,application/zip" data-bk-file hidden></label>` : ""}</div></header>
      ${bk?.can_restore ? `<p class="muted small bk-note">«Сэргээх» нь одоогийн өгөгдлийн санг тухайн нөөцөөр бүхэлд нь солино. Өмнө нь safety backup автоматаар үүсч, алдаа гарвал түүгээр буцаана.</p>` : ""}
      ${bk?.can_restore && !bk.restore_allowed ? `<p class="bk-maint">${esc(bk.restore_denied || "Сэргээлтийг зөвхөн нууц үгээр нэвтэрсэн хянагч хийнэ")}</p>` : ""}
      <div class="bk-prog" id="bkUp" hidden><div class="bk-bar"><i></i></div><small class="muted"></small></div>
      ${(bk?.backups || []).length ? `<div class="bk-list">${bk.backups.map((f) => bkRow(f, !!bk.can_restore, rsRunning(bk.restore), !!bk.restore_allowed)).join("")}</div>` : empty(bk ? "Одоохондоо нөөц хувилбар алга — «Одоо нөөцлөх» дарна уу" : "Нөөц хувилбарын мэдээлэл ачаалж чадсангүй")}
    </section>

    <h2 class="adm-h">Сервер</h2>
    <section class="kp-grid small">
      ${kpi("Ажилласан хугацаа", uptime(S.uptime_sec), `${dt(S.started_at)}-с хойш`)}
      ${kpi("Санах ой", bytes(S.mem_alloc), `процесс ${bytes(S.mem_sys)}`)}
      ${kpi("Шууд холболт", num(S.ws), "WebSocket (чат, мэдэгдэл)")}
      ${kpi("Хувилбар", esc(S.version || "—"), `${esc(S.go || "")} · ${num(S.goroutines)} goroutine`)}
    </section>`;
    if ($("#dbT")) sortable($("#dbT"), D.tables.map((t) => ({ ...t, ratio: t.bytes ? t.raw / t.bytes : 0 })), (t) => `<tr><td><code>${esc(t.name)}</code></td><td class="n">${num(t.rows)}</td><td class="n"><b>${bytes(t.bytes)}</b></td><td class="n">${t.raw ? bytes(t.raw) : "—"}</td><td class="n">${t.ratio ? t.ratio.toFixed(1) + "×" : "—"}</td></tr>`, ["bytes", -1]);
    const sc = bk?.schedule;
    const iSel = $("#bkInterval"), kIn = $("#bkKeep");
    if (sc && iSel && kIn) {
      if (![...iSel.options].some((o) => +o.value === sc.interval_hours)) iSel.add(new Option(`${sc.interval_hours} цаг тутам`, sc.interval_hours), iSel.options[1]);
      iSel.value = String(sc.interval_hours); kIn.value = sc.keep;
    }
    const nx = $("#bkNext");
    if (nx) nx.textContent = !sc ? "" : !sc.interval_hours ? "Автомат унтраалттай" : bk?.next_at ? `Дараагийнх: ${dt(bk.next_at)}` : "Эхний нөөшлөлт удахгүй";
    // Сэргээлтийн төлөв: явагдаж байвал 2 секунд тутам шинэчилнэ.
    clearTimeout(rsTimer);
    drawRestore(bk?.restore);
    if (rsRunning(bk?.restore)) pollRestore(live);
    // ZIP хуулах
    const fi = $("[data-bk-file]", el);
    if (fi) fi.addEventListener("change", async () => {
      const file = fi.files?.[0]; fi.value = "";
      if (!file) return;
      if (!/\.zip$/i.test(file.name)) { toast("Зөвхөн .zip файл оруулна", true); return; }
      if (bk.upload_max && file.size > bk.upload_max) { toast(`Файл хэт том — дээд хэмжээ ${bytes(bk.upload_max)}`, true); return; }
      const box = $("#bkUp"), bar = $(".bk-bar i", box), lbl = $("small", box), lab = fi.closest(".bk-up");
      const show = (p) => { bar.style.width = Math.round(p * 100) + "%"; lbl.textContent = p < 1 ? `Хуулж байна… ${Math.round(p * 100)}% · ${bytes(file.size * p)} / ${bytes(file.size)}` : "Сервер шалгаж байна…"; };
      box.hidden = false; lab.classList.add("busy"); fi.disabled = true; show(0);
      try {
        const r = await uploadBackup(file, show);
        toast(`Хууллаа ✓ ${r?.name || ""} · ${num(r?.tables)} хүснэгт, ${num(r?.rows)} мөр`);
        if (live()) route();
      } catch (x) {
        toast(x.message, true);
        if (live()) { box.hidden = true; lab.classList.remove("busy"); fi.disabled = false; }
      }
    });
    el.onclick = async (e) => {
      const dl = e.target.closest("[data-bk-dl]");
      if (dl) { try { await download("/api/admin/backups/" + encodeURIComponent(dl.dataset.bkDl), dl.dataset.bkDl); } catch { toast("Татаж чадсангүй — дахин оролдоно уу", true); } return; }
      const hr = e.target.closest("[data-hold-release]");
      if (hr) {
        if (hr.disabled || !confirm("Нөөцөөс хойших татах хүсэлт, төлбөрийг банкны хуулгатай тулгаж, шаардлагатай засварыг хийсэн үү? Баталгаажуулбал автомат татах ба банкны шилжүүлэг дахин ажиллана.")) return;
        hr.disabled = true;
        try { await api("/api/admin/payout-hold/release", { method: "POST", body: { confirm: true } }); toast("Шилжүүлэг сэргээгдлээ ✓"); route(); }
        catch (x) { toast(x.message, true); hr.disabled = false; }
        return;
      }
      const rs = e.target.closest("[data-bk-restore]");
      if (rs) {
        if (rs.disabled) return;
        if (!(await restoreModal(rs.dataset.bkRestore, rs.dataset.size))) return;
        toast("Сэргээлт эхэллээ — явцыг доор харна уу");
        $$("[data-bk-restore], [data-bk-del]", el).forEach((b) => (b.disabled = true));
        try { drawRestore(await fetchRestore()); } catch {}
        $("#bkStatus")?.scrollIntoView({ behavior: "smooth", block: "center" });
        pollRestore(live);
        return;
      }
      const del = e.target.closest("[data-bk-del]");
      if (del) {
        if (del.disabled) return;
        if (!confirm(`${del.dataset.bkDel}-ийг бүр мөсөн устгах уу?`)) return;
        try { await api("/api/admin/backups/" + encodeURIComponent(del.dataset.bkDel), { method: "DELETE" }); toast("Устгалаа"); route(); }
        catch (x) { toast(x.message, true); }
        return;
      }
      const sv = e.target.closest("[data-bk-save]");
      if (sv) {
        if (!iSel || !kIn) { toast("Мэдээлэл ачаалагдаагүй — хуудсаа сэргээнэ үү", true); return; }
        const iv = +iSel.value, kp = +kIn.value;
        if (iv > 0 && kp < 1) { toast("Автомат асаалттай үед хадгалах тоо дор хаяж 1 байх ёстой", true); return; }
        sv.disabled = true;
        try { await api("/api/admin/backups/schedule", { method: "PUT", body: { interval_hours: iv, keep: kp } }); toast("Хуваарь хадгалагдлаа ✓"); route(); }
        catch (x) { toast(x.message, true); sv.disabled = false; }
      }
    };
  },
};

/* ---------- дэлгэрэнгүй цонх ---------- */
/* ---------- Лабораторийн хандалт: аль лаб хэдэн удаа нээгдсэн (lab_stats.go) ---------- */
// lab.js лаб нээгдэх бүрт (хуудас, самбар, хичээл дотроос) тоолно; каталог, салбарын хуудас үзсэнийг тусад нь.
VIEWS.labs = {
  title: "Лабораторийн хандалт", sub: "Аль лаборатори, тоглоом хэдэн удаа нээгдсэн, хэдэн хүн орсон — салбар, лаб тус бүрээр",
  async render(tools, el, live) {
    tools.innerHTML = seg("days", [[1, "Өнөөдөр"], [7, "7 хоног"], [30, "30 хоног"], [90, "90 хоног"], [365, "1 жил"]], state.labDays || 30) + `<button type="button" class="btn btn-ghost btn-sm icon-btn2" data-refresh aria-label="Сэргээх">${ic("refresh", 16)}</button>`;
    tools.onclick = (e) => { const b = e.target.closest("[data-seg=days] button"); if (b) { state.labDays = +b.dataset.val; route(); } if (e.target.closest("[data-refresh]")) route(); };
    const d = await api("/api/admin/labs?days=" + (state.labDays || 30)); if (!live()) return;
    const per = d.days === 1 ? "Өнөөдөр" : d.days === 365 ? "1 жилд" : d.days + " хоногт";
    const dayLbl = (x) => x.day.slice(5).replace("-", ".");
    const DEV = { mobile: "Утас", desktop: "Компьютер", tablet: "Таблет" };
    const cats = d.cats.filter((c) => c.views || c.page);
    el.innerHTML = `
    <section class="kp-grid">
      ${kpi("Лаб нээсэн", num(d.opens), per + " · лаб, тоглоом нээгдсэн нийт тоо", "live")}
      ${kpi("Давтагдаагүй хүн", num(d.total.unique), "хөтөч бүрээр (каталог үзсэнийг оролцуулан)")}
      ${kpi("Нээгдсэн лаб", `${num(d.labs_opened)} <small>/ ${num(d.labs_total)}</small>`, pct(d.labs_opened, d.labs_total) + "% нь дор хаяж нэг удаа нээгдсэн")}
      ${kpi("Каталог үзсэн", num(d.catalog_views), "/lab, /gamelab нүүр хуудас")}
    </section>
    <section class="adm-card">
      <header><h3>Өдөр бүрийн хандалт</h3><span class="lg"><i class="brand"></i>Давтагдаагүй хүн <i class="soft"></i>Нээлт, үзэлт</span></header>
      ${d.days > 1 ? chart(d.daily, { key: "unique", second: "views", label: dayLbl, tip: (x) => `${x.day} · ${num(x.unique)} хүн · ${num(x.views)} нээлт/үзэлт · ${num(x.members)} нэвтэрсэн` }) : `<p class="muted small">Өнөөдөр: ${num(d.total.unique)} хүн, ${num(d.total.views)} нээлт/үзэлт</p>`}
    </section>
    <div class="adm-grid3">
      <section class="adm-card"><header><h3>Их нээгдсэн салбар</h3></header>${bars(cats.slice(0, 12).map((c) => ({ name: c.name, count: c.views })))}</section>
      <section class="adm-card"><header><h3>Хаанаас ирсэн</h3></header>${bars(d.source)}</section>
      <section class="adm-card"><header><h3>Төхөөрөмж</h3></header>${bars((d.device || []).map((x) => ({ ...x, name: DEV[x.name] || x.name })))}</section>
    </div>
    <h2 class="adm-h">Лаборатори тус бүрээр <span class="chip">${num(d.labs.length)}</span></h2>
    <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 12px"><input type="search" class="input" id="labFind" placeholder="Лаб, салбарын нэрээр хайх…" aria-label="Лаб хайх" style="max-width:340px">
      ${seg("kind", [["", "Бүгд"], ["lab", "Лаборатори"], ["game", "Тоглоом"]], state.labKind || "")}</div>
    <div class="adm-table-wrap"><table class="adm-table" id="labTable"><thead><tr>
      <th data-sort="name" data-type="text">Лаборатори</th><th data-sort="cat_name" data-type="text">Салбар</th><th data-sort="views">Нээсэн</th><th data-sort="unique">Хүн</th><th></th></tr></thead><tbody></tbody></table></div>
    <h2 class="adm-h">Салбар тус бүрээр <span class="chip">${num(cats.length)}</span></h2>
    <div class="adm-table-wrap"><table class="adm-table" id="labCatTable"><thead><tr>
      <th data-sort="name" data-type="text">Салбар</th><th data-sort="views">Лаб нээсэн</th><th data-sort="page">Жагсаалт үзсэн</th><th data-sort="opened">Нээгдсэн лаб</th><th data-sort="labs">Нийт лаб</th></tr></thead><tbody></tbody></table></div>
    <p class="muted small">Тоолуур 2026-12-22-ноос ажиллаж эхэлсэн — түүнээс өмнөх нээлт бүртгэгдээгүй. Хайлтын бот, автомат хөтөч тоологдохгүй.</p>`;
    const href = (r) => (r.game ? `/gamelab#${r.id}` : `/lab/${r.cat}/${r.id}`);
    const filt = () => { const q = ($("#labFind").value || "").trim().toLowerCase(), k = state.labKind || "";
      return d.labs.filter((r) => (!k || (k === "game") === r.game) && (!q || (r.name + " " + r.cat_name + " " + r.id).toLowerCase().includes(q))); };
    const t = sortable($("#labTable"), filt(), (r) => `<tr><td><b>${esc(r.name)}</b><small class="muted" style="display:block">${esc(r.id)}${r.game ? " · тоглоом" : ""}</small></td><td>${esc(r.cat_name)}</td><td><b>${num(r.views)}</b></td><td>${num(r.unique)}</td><td><a class="btn btn-ghost btn-sm" href="${esc(href(r))}" target="_blank" rel="noopener" aria-label="Лабыг нээх">${ic("ext", 15)}</a></td></tr>`, ["views", -1]);
    $("#labFind").addEventListener("input", () => t.set(filt()));
    el.onclick = (e) => { const b = e.target.closest("[data-seg=kind] button"); if (!b) return; state.labKind = b.dataset.val; $("[data-seg=kind] button", el).forEach((x) => x.classList.toggle("on", x === b)); t.set(filt()); };
    sortable($("#labCatTable"), cats, (c) => `<tr><td><b>${esc(c.name)}</b>${c.game ? `<small class="muted" style="display:block">тоглоом</small>` : ""}</td><td><b>${num(c.views)}</b></td><td>${num(c.page)}</td><td>${num(c.opened)}</td><td>${num(c.labs)}</td></tr>`, ["views", -1]);
  },
};

/* ---------- Үсгийн дуу: «Уншиж сурах» тоглоомын хүний бичлэг (abc_audio.go) ---------- */
// Үсгийг НЭРЭЭР нь биш АВИАГААР нь («м-м-м», «эм» биш) бичнэ. Бичлэгийг хөтөч дээр тайрч (чимээгүй хэсэг), түвшинг тэгшилж,
// 24 кГц моно WAV болгож хадгална. Хадгалмагц тоглоомд шууд сонсогдоно.
const ABC_G = [["letter", "Үсэг — «Энэ бол … үсэг» (авиагаар нь)"], ["word", "Түлхүүр үг"], ["prompt", "Тоглоомын хэллэг"]];
const abcRec = { stream: null, ac: null, proc: null, chunks: [], sr: 48000, key: "", blob: {}, url: {} };
function abcWav(chunks, sr) {
  let n = 0; for (const c of chunks) n += c.length;
  const x = new Float32Array(n); let o = 0; for (const c of chunks) { x.set(c, o); o += c.length; }
  let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(x[i]));
  if (pk < 0.01) return null;
  const thr = Math.max(0.015, pk * 0.06); let a = 0, b = n - 1;
  while (a < n && Math.abs(x[a]) < thr) a++; while (b > a && Math.abs(x[b]) < thr) b--;
  a = Math.max(0, a - Math.round(sr * 0.08)); b = Math.min(n - 1, b + Math.round(sr * 0.15));
  const f = sr >= 44100 ? 2 : 1, rate = Math.round(sr / f), len = Math.floor((b - a + 1) / f), g = 0.9 / pk;
  const buf = new ArrayBuffer(44 + len * 2), v = new DataView(buf), w = (p, s) => { for (let i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i)); };
  w(0, "RIFF"); v.setUint32(4, 36 + len * 2, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, len * 2, true);
  const fade = Math.round(rate * 0.01);
  for (let i = 0; i < len; i++) {
    let s = 0; for (let k = 0; k < f; k++) s += x[a + i * f + k] || 0; s = (s / f) * g;
    if (i < fade) s *= i / fade; if (len - i < fade) s *= (len - i) / fade;
    v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}
async function abcStart(key) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!navigator.mediaDevices?.getUserMedia || !AC) throw new Error("Энэ хөтөч микрофон дэмжихгүй байна");
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: false } });
  const ac = new AC(), src = ac.createMediaStreamSource(stream), proc = ac.createScriptProcessor(4096, 1, 1), sink = ac.createGain(); sink.gain.value = 0;
  src.connect(proc); proc.connect(sink); sink.connect(ac.destination);
  Object.assign(abcRec, { stream, ac, proc, chunks: [], sr: ac.sampleRate, key });
  proc.onaudioprocess = (e) => { abcRec.chunks.push(new Float32Array(e.inputBuffer.getChannelData(0))); if (abcRec.chunks.length * 4096 > abcRec.sr * 12) abcStop(); };
}
function abcStop() {
  const r = abcRec; if (!r.stream) return null;
  try { r.proc.disconnect(); } catch {} r.stream.getTracks().forEach((t) => t.stop()); r.ac.close().catch(() => {});
  const blob = abcWav(r.chunks, r.sr), key = r.key; Object.assign(r, { stream: null, ac: null, proc: null, chunks: [], key: "" });
  if (blob) { if (r.url[key]) URL.revokeObjectURL(r.url[key]); r.blob[key] = blob; r.url[key] = URL.createObjectURL(blob); }
  return blob ? key : null;
}
VIEWS.abcaudio = {
  title: "Үсгийн дуу", sub: "«Уншиж сурах» тоглоомын (6 нас) үсэг, үг, хэллэгийг хүний дуугаар бичнэ — үсгийг авиагаар нь",
  async render(tools, el, live) {
    const d = await api("/api/abc/clips"); if (!live()) return;
    const items = d.items || [], done = items.filter((c) => c.url).length;
    const row = (c) => { const k = esc(c.k), draft = abcRec.blob[c.k], rec = abcRec.key === c.k;
      return `<div class="abc-row${rec ? " rec" : ""}" data-k="${k}">
        <div class="abc-t"><b>${esc(c.text)}</b><small>${esc(c.hint)}</small></div>
        <span class="chip ${c.url ? "chip-teal" : ""}">${c.url ? "Бичсэн" : "Бичээгүй"}</span>
        <div class="abc-b">
          ${c.url ? `<button type="button" class="btn btn-ghost btn-sm" data-play="${esc(c.url)}" title="Хадгалсныг сонсох">${ic("play", 15)}</button>` : ""}
          <button type="button" class="btn ${rec ? "btn-coral" : "btn-ghost"} btn-sm" data-rec>${ic("mic", 15)} ${rec ? "Зогсоох" : c.url ? "Дахин бичих" : "Бичих"}</button>
          ${draft ? `<button type="button" class="btn btn-ghost btn-sm" data-play="${esc(abcRec.url[c.k])}" title="Шинэ бичлэгийг сонсох">${ic("play", 15)} Шинэ</button><button type="button" class="btn btn-gold btn-sm" data-save>Хадгалах</button>` : ""}
          ${c.url ? `<button type="button" class="btn btn-ghost btn-sm" data-del title="Устгах">${ic("trash", 15)}</button>` : ""}
        </div></div>`; };
    el.innerHTML = `<section class="adm-card"><p class="muted small" style="margin:0">
        Бичсэн: <b>${done} / ${items.length}</b>. «Бичих» дараад хэлж, «Зогсоох» дарна — эхэн, төгсгөлийн чимээгүй хэсгийг автоматаар тайрна. «Шинэ»-ээр сонсож шалгаад «Хадгалах».
        <br>Гийгүүлэгчийг <b>авиагаар нь</b>: «Энэ бол <b>м-м-м</b> үсэг» (сунгадаг авиа: в л м н р с ф х ш), «Энэ бол <b>б</b> үсэг» (богино, «бэ» биш).
        Чимээгүй өрөөнд, микрофоноос 15–20 см зайтай, тод, удаан хэлээрэй.</p></section>
      ${ABC_G.map(([g, name]) => `<h2 class="adm-h">${esc(name)}</h2><section class="adm-card abc-list">${items.filter((c) => c.g === g).map(row).join("")}</section>`).join("")}`;
    let player = null;
    el.onclick = async (e) => {
      const b = e.target.closest("button"); if (!b) return; const r = b.closest(".abc-row"), k = r?.dataset.k;
      if (b.dataset.play) { try { player?.pause(); player = new Audio(b.dataset.play); await player.play(); } catch { toast("Тоглуулж чадсангүй", true); } return; }
      if (!k) return;
      if (b.hasAttribute("data-rec")) {
        if (abcRec.key === k) { const got = abcStop(); if (!got) toast("Дуу бичигдсэнгүй — микрофоноо шалгаад дахин оролдоно уу", true); route(); return; }
        if (abcRec.key) abcStop();
        try { await abcStart(k); } catch (x) { toast(x.message && !/Permission|NotAllowed/i.test(x.name + x.message) ? x.message : "Микрофоны зөвшөөрөл өгнө үү", true); return; }
        route(); return;
      }
      if (b.hasAttribute("data-save")) {
        const blob = abcRec.blob[k]; if (!blob) return; b.disabled = true;
        try {
          const res = await fetch("/api/admin/abc/clips/" + encodeURIComponent(k), { method: "PUT", credentials: "same-origin", headers: { ...authHdr(), "Content-Type": "audio/wav" }, body: blob });
          if (!res.ok) { const j = await res.json().catch(() => null); throw new Error(j?.error || "Хадгалж чадсангүй (" + res.status + ")"); }
          URL.revokeObjectURL(abcRec.url[k]); delete abcRec.blob[k]; delete abcRec.url[k]; toast("Хадгаллаа"); route();
        } catch (x) { b.disabled = false; toast(x.message, true); }
        return;
      }
      if (b.hasAttribute("data-del")) {
        if (!confirm("Энэ бичлэгийг устгах уу?")) return;
        try { await api("/api/admin/abc/clips/" + encodeURIComponent(k), { method: "DELETE" }); toast("Устгалаа"); route(); } catch (x) { toast(x.message, true); }
      }
    };
  },
};
window.addEventListener("hashchange", () => { if (abcRec.key) abcStop(); });

let lastFocus = null;
function drawer(title, html) {
  const d = $("#admDrawer");
  if (d.hidden) lastFocus = document.activeElement;
  $("#admDrawerTitle").textContent = title;
  const body = $("#admDrawerBody"); body.innerHTML = html; body.scrollTop = 0;
  d.hidden = false; document.documentElement.classList.add("adm-noscroll");
  requestAnimationFrame(() => d.classList.add("on"));
  $(".adm-x", d).focus();
  return body;
}
function closeDrawer() {
  const d = $("#admDrawer"); if (d.hidden) return;
  d.classList.remove("on"); document.documentElement.classList.remove("adm-noscroll");
  setTimeout(() => { d.hidden = true; }, 220);
  lastFocus?.focus?.();
}

/* ---------- эхлэл ---------- */
function init() {
  $$(".adm-nav .ai").forEach((s) => (s.outerHTML = ic(s.dataset.i, 18)));
  window.addEventListener("hashchange", () => { if (!$("#admShell").hidden) { closeDrawer(); route(); } });
  $("#admLoginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, b = $("button", f), err = $("#admLoginErr");
    b.disabled = true; err.hidden = true;
    try { state.me = await api("/api/admin/login", { method: "POST", body: { login: f.login.value, password: f.password.value } }); f.password.value = ""; start(); }
    catch (x) { err.textContent = x.message; err.hidden = false; f.password.select(); }
    b.disabled = false;
  });
  $("#admOut").addEventListener("click", async () => {
    try { await api("/api/admin/logout", { method: "POST" }); } catch {}
    if (state.me?.via === "oauth") { location.href = "/"; return; }
    state.me = null; showLogin(false);
  });
  // Мөр / нэр дээр дарахад дэлгэрэнгүй
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) { closeDrawer(); return; }
    if (e.target.closest("a, button, input, select, label")) return;
    const t = e.target.closest("[data-teacher]"), s = e.target.closest("[data-student]");
    if (t) openTeacher(t.dataset.teacher); else if (s) openTeacher(s.dataset.student);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeDrawer();
    if (e.key === "Enter" && e.target.matches?.("tr[data-teacher], tr[data-student]")) e.target.click();
  });
  document.addEventListener("click", (e) => {
    const c = e.target.closest("[data-copy]"); if (!c) return;
    navigator.clipboard.writeText(c.dataset.copy).then(() => toast("Дансны дугаар хуулагдлаа ✓"), () => toast(c.dataset.copy));
  });
  // Графикийн тайлбар
  const tip = document.createElement("div"); tip.className = "ch-tip"; tip.hidden = true; document.body.append(tip);
  document.addEventListener("mouseover", (e) => {
    const c = e.target.closest?.(".ch-col");
    if (!c) { tip.hidden = true; return; }
    tip.textContent = c.dataset.tip; tip.hidden = false;
    const r = c.getBoundingClientRect(), w = tip.offsetWidth;
    tip.style.left = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2)) + "px";
    tip.style.top = Math.max(8, r.top - tip.offsetHeight - 8) + "px";
  });
  api("/api/admin/me").then((me) => {
    if (me.ok) { state.me = me; start(); return; }
    showLogin(false);
    if (!me.password) {
      const err = $("#admLoginErr");
      err.textContent = "Нууц үгээр нэвтрэх боломжийг тохируулаагүй байна (ADMIN_LOGIN, ADMIN_PASSWORD_HASH). ADMIN_EMAILS-д бүртгэлтэй Google бүртгэлээрээ нэвтэрнэ үү.";
      err.hidden = false; $$("#admLoginForm input, #admLoginForm button").forEach((x) => (x.disabled = true));
    }
  }).catch(() => showLogin(false));
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
