/* surgalt.mn — багшийн удирдлагын хэсгүүд (тойм, сургалт, файл, шууд хичээл, тохиргоо, чат).
   Багшийн өөрийн нээлттэй профайл дээр ачаалагдаж, window.Studio.mount-аар таб дотор рендерлэнэ. */
(async () => {
"use strict";
const isStudio = false; // тусдаа студи хуудас байхгүй; бүх зүйл профайл дээр
const { $, $$, esc, api, apiList, Auth, toast, money, fmtDate, fmtTime, Live, mediaHTML, book3dHTML, hydrateBooks, msgHTML, celebrate, ringHTML, hueOfName, fmtDay, WEEKDAYS, WEEKDAYS_SHORT } = window.SG;
if (!Auth.token) return;
let me;
try { me = await api("/api/me"); Auth.set(Auth.token, me); } catch { return; }
let main = null;
const teacher = me.role === "teacher";
// Байгууллага (org.go): me.org — гэрээ, мэргэжлийн хөтөлбөрүүд. filesCourse — сургалтын засварт файл сургалтын
// эзэмшигчийн санд хуулагдана (байгууллагын сургалтад холбосон багш байгууллагын санд хуулна).
let filesCourse = "";
const filesQ = () => (filesCourse ? "&course=" + encodeURIComponent(filesCourse) : "");
const fmtSize = (b) => b >= 1 << 30 ? (b / (1 << 30)).toFixed(2) + " GB" : b >= 1 << 20 ? (b / (1 << 20)).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";
const initialsOf = (name) => (name || "?").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
const avatar = (u, cls = "avatar-md") => `<div class="avatar ${cls}" style="--h:${hueOfName(u.username)}">${u.avatar_url ? `<img src="${esc(u.avatar_url)}" alt="">` : esc(initialsOf(u.display_name))}</div>`;
const countUp = (el, end, fmt = (n) => n.toLocaleString("en-US")) => {
  if (!el) return;
  const t0 = performance.now();
  const f = (t) => { const p = Math.min(1, (t - t0) / 900); el.textContent = fmt(Math.round(end * (1 - Math.pow(1 - p, 4)))); if (p < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
};
const panel = (html, d = 0, cls = "") => `<section class="panel ${cls}" style="--d:${d}">${html}</section>`;

/* Нэг хэв маягийн шугаман дүрсүүд (emoji биш — бүх дэлгэцэд ижил, хурц харагдана). */
const ICON = {
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9"/>',
  courses: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11.5V16c0 1.2 2.7 3 6 3s6-1.8 6-3v-4.5"/>',
  files: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  live: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3z"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  ext: '<path d="M14 4h6v6"/><path d="m20 4-9 9"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
  out: '<path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4"/><path d="m16 8 4 4-4 4"/><path d="M20 12H9"/>',
  money: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M7 9v.01M17 15v.01"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.7c2 .7 3.5 2.4 3.5 5.3"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M9 7h7"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.500 2.500 3.800 5.500 3.800 9s-1.300 6.500-3.800 9c-2.500-2.500-3.800-5.500-3.800-9S9.500 5.500 12 3Z"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.500 6.500 4 4"/>',
  clip: '<path d="m20 11-8.500 8.500a5 5 0 0 1-7-7L13 4a3.300 3.300 0 0 1 4.700 4.700l-8.400 8.400a1.700 1.700 0 0 1-2.400-2.400L14.500 7"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1"/><path d="M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M5.600 18.400l1.800-1.800M16.600 7.400l1.800-1.800"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6M14 11v6"/>',
  school: '<path d="M3 21h18"/><path d="M5 21V10l7-5 7 5v11"/><path d="M9 21v-5h6v5"/><path d="M12 5V2.5h3"/>',
  grip: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.500 2.300c-.900.400-1 1-1 1.700M12 17h.01"/>',
  heading: '<path d="M6 4v16M18 4v16M6 12h12"/>',
  text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
};
Object.assign(ICON, {
  cloud: '<path d="M7 18.5a4.5 4.5 0 0 1-.7-8.95A6 6 0 0 1 17.8 8a4.75 4.75 0 0 1-.55 10.5Z"/>',
  board: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M7 20l2-4M17 20l-2-4M12 16v4"/><path d="m7 12 3-3 2 2 4-4"/>',
  flask: '<path d="M9 3h6"/><path d="M10 3v6.5L4.6 18.2A2 2 0 0 0 6.3 21h11.4a2 2 0 0 0 1.7-2.8L14 9.5V3"/><path d="M7.5 15h9"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 16v-4M12 16V8M17 16v-7"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  alert: '<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5h.01"/>',
});
const ico = (n, size = 20) => `<svg data-ico="${n}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ""}</svg>`;
ICON.medal ||= '<circle cx="12" cy="15" r="5"/><path d="M8.5 11 6 3h4l2 5 2-5h4l-2.5 8"/><path d="m12 13 .9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3z"/>'; // сертификат
ICON.download ||= '<path d="M12 15V3"/><path d="m7 10 5 5 5-5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>'; // хуваалцсаныг хадгалах
ICON.copy ||= '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>'; // өөрийн сургалт болгох
ICON.send ||= '<path d="M14.54 21.69a.5.5 0 0 0 .94-.03l6.5-19a.5.5 0 0 0-.64-.63l-19 6.5a.5.5 0 0 0-.03.94l7.93 3.18a2 2 0 0 1 1.11 1.11z"/><path d="m21.85 2.15-10.94 10.93"/>';
ICON.qr ||= '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20v.01M17 20h4v-3"/>'; // сургалтын QR
// Хөдөлгөөнт дүрсэнд (animateIcons) шинээр ашигласан нэрсийн статик зам (байхгүй бол л нэмнэ).
for (const [k, v] of Object.entries({"upload":"<path d=\"M12 3v12\"/><path d=\"m17 8-5-5-5 5\"/><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/>","exam":"<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\"/><path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\"/><path d=\"m9 14 2 2 4-4\"/>","doc":"<path d=\"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z\"/><path d=\"M14 2v4a2 2 0 0 0 2 2h4\"/><path d=\"M10 9H8M16 13H8M16 17H8\"/>","headphones":"<path d=\"M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3\"/>","folder":"<path d=\"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z\"/>","eye":"<path d=\"M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>","check":"<path d=\"M20 6 9 17l-5-5\"/>","live":"<path d=\"m16 13 5.22 3.48a.5.5 0 0 0 .78-.42V7.94a.5.5 0 0 0-.76-.43L16 10.5\"/><rect x=\"2\" y=\"6\" width=\"14\" height=\"12\" rx=\"2\"/>","book":"<path d=\"M12 7v14\"/><path d=\"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z\"/>","files":"<path d=\"M20 7h-3a2 2 0 0 1-2-2V2\"/><path d=\"M9 18a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h7l4 4v10a2 2 0 0 1-2 2Z\"/><path d=\"M3 7.6v12.8A1.6 1.6 0 0 0 4.6 22h9.8\"/>"})) ICON[k] ||= v;

Live.connect(Auth.token);

const logout = () => { Auth.clear(); location.href = "/"; };
const setDrawer = () => {};
let searchCourses = null;
let cleanup = null;

const views = { overview, courses, books, course: (id) => courseEditor(id), shared: (sid) => sharedCourse(sid), files, live, chat: (id) => chat(id), learning, students, wallet };

/* Профайл хуудаснаас дуудагдана: тухайн хэсгийг өгсөн контейнерт рендерлэнэ.
   Системийн эрх дууссан бол «Данс»-аас бусад хэсэгт багц сунгах дэлгэц гарна. */
let mounted = null;
window.Studio = {
  me: () => me,
  teacher,
  async mount(container, view, arg) {
    cleanup?.(); cleanup = null; filesCourse = "";
    main = container; mounted = [container, view, arg];
    main.innerHTML = `<div class="loader"></div>`;
    const ps = await loadPlan();
    try {
      if (ps && !ps.active && view !== "wallet") planLock(ps);
      else { await (views[view] || views.overview)(arg); planBanner(ps, view); }
    }
    catch (e) { main.innerHTML = panel(`<p class="form-error">${esc(e.message)}</p>`); }
    if (window.SG?.panelIn) window.SG.panelIn(main); // хэсэг солигдоход зөөлөн, шатлан гарч ирнэ
    else { main.classList.remove("fade-in"); void main.offsetWidth; main.classList.add("fade-in"); }
  },
};

/* ---------- Системийн эрх (багц): «Данс»-аас QPay-ээр сунгана; дууссан бол студи хаагдана.
   Борлуулалтаас хувь авахгүй — зөвхөн гүйлгээний шимтгэл (fee_pct: багшид 2%, байгууллагад гэрээгээр). Байгууллагад
   байгууллагын багц (ps.org); гэрээт байгууллагад (ps.contract — хянагч өөр шимтгэл тавьсан) багц харуулахгүй. ---------- */
let planSt = null;
async function loadPlan(force) {
  if (!teacher) return null;
  if (!planSt || force) planSt = await api("/api/me/plan").catch(() => planSt);
  return planSt;
}
const planTerm = (m) => (m % 12 ? `${m} сар` : `${m / 12} жил`);
const planDate = (s) => { const d = new Date(s); return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`; };
const goWallet = () => { const t = document.querySelector('.pf-tab[data-tab="wallet"]'); if (t) t.click(); else location.hash = "wallet"; };
function planNowHTML(ps) {
  const what = ps.plan === "trial" ? "Үнэгүй хугацаа" : ps.active ? `«${esc(ps.name)}» багц` : "Системийн эрх дууссан";
  const when = ps.unlimited ? `Хугацаагүй · файлын сан хязгааргүй · гүйлгээний шимтгэл ${ps.commission_pct}%` : ps.active ? `${planDate(ps.until)} хүртэл · <b>${ps.days_left}</b> хоног үлдсэн · гүйлгээний шимтгэл ${ps.commission_pct}%` : `${planDate(ps.until)}-нд дууссан`;
  const next = ps.upcoming.length ? `<small>Дараа нь: ${ps.upcoming.map((u) => `${esc(u.name)} (${planDate(u.from)} – ${planDate(u.until)})`).join(", ")}</small>` : "";
  return `<div class="sp-now${!ps.active ? " off" : ps.days_left <= 7 ? " warn" : ""}"><span class="sp-ic">${ico(ps.active ? "clock" : "lock", 20)}</span><div><b>${what}</b><small>${when}</small>${next}</div></div>`;
}
function planCardsHTML(ps) {
  const monthly = ps.plans.find((p) => p.months === 1), per = (p) => p.price / p.months, fee = ps.fee_pct ?? ps.trial_pct;
  // «Хамгийн ашигтай» — сард ногдох үнэ нь ганцаараа хамгийн бага багц (тэнцүү бол тэмдэглэхгүй).
  const low = Math.min(...ps.plans.map(per)), best = ps.plans.filter((p) => per(p) === low).length === 1 ? ps.plans.find((p) => per(p) === low) : null;
  return `<div class="sp-grid">${ps.plans.map((p) => {
    const cur = ps.active && ps.plan === p.id;
    // Сарын багцтай харьцуулсан хэмнэлт (хагас жил −45%, бүтэн жил −56%).
    const save = monthly && p.months > 1 ? Math.round((1 - p.price / p.months / monthly.price) * 100) : 0;
    const tag = cur ? `<span class="sp-tag">Одоогийн</span>` : p === best && p !== monthly ? `<span class="sp-tag sp-best">Хамгийн ашигтай</span>` : "";
    return `<article class="sp-card${cur ? " cur" : ""}">${tag}
      <h4>${esc(p.name)}</h4>${p.label ? `<span class="sp-label">${esc(p.label)}</span>` : ""}<span class="sp-term">${planTerm(p.months)}</span>
      <p class="sp-price"><b>${money(p.price)}</b><small>${p.months === 1 ? "сар бүр сунгана" : `сард ≈ ${money(Math.round(p.price / p.months))}`}${save > 0 ? ` · <span class="sp-save">${save}% хэмнэлт</span>` : ""}</small></p>
      <p class="sp-store">${ico("folder", 15)}<b>${p.storage_mb >= 1024 ? p.storage_mb / 1024 + "GB" : p.storage_mb + "MB"}</b> файлын сан</p>
      <p class="sp-pct"><b>Хувь авахгүй</b><small>зөвхөн гүйлгээний шимтгэл ${fee}%</small></p>
      <button type="button" class="btn ${cur ? "btn-ghost" : "btn-gold"} btn-block" data-plan-buy="${esc(p.id)}">${cur ? "Сунгах" : "Авах"}</button></article>`;
  }).join("")}</div>`;
}
const planRulesHTML = (ps) => `<ul class="sp-rules">
  <li>${ps.org ? "Байгууллагад" : "Шинэ багшид"} эхний ${ps.trial_months} сар үнэгүй.</li>
  <li>Борлуулалтаас хувь авахгүй — зөвхөн гүйлгээний шимтгэл ${ps.fee_pct ?? ps.trial_pct}% хасагдаж, үлдсэн нь таны данс руу шилжинэ (үнэгүй хугацаанд ч).</li>
  <li>${ps.org ? "Багц байгууллагын профайлд үйлчилнэ — холбосон багш нар, удирдагчид нэмэлт төлбөргүй ашиглана." : "Багц нэг профайлд үйлчилнэ."} Сунгавал шинэ хугацаа одоогийн эрхийн дараа залгагдана — үнэгүй хугацаанд авсан ч хоног алдагдахгүй.</li>
  <li>Эрх дуусвал сургалт удирдах, шинээр борлуулах боломж хаагдана. Худалдаж авсан суралцагчдын эрх, таны орлого хэвээр үлдэнэ — орлогоо «Данс» хэсгээс татна.</li></ul>`;
function bindPlanBuy(root, after) {
  root.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-plan-buy]"); if (!b) return;
    const p = planSt?.plans.find((x) => x.id === b.dataset.planBuy); if (!p) return;
    b.disabled = true;
    try {
      const d = await api("/api/me/plan/purchase", { method: "POST", body: { plan: p.id } });
      window.SG.pay(d.order, d.payment, `Системийн эрх · ${p.name}${p.label ? ` (${p.label})` : ""} · ${planTerm(p.months)}`, async () => {
        toast("✅ Системийн эрх сунгагдлаа"); celebrate(); await loadPlan(true); after?.();
      }, { name: "Системийн эрх" });
    } catch (x) { toast(x.message, true); }
    finally { b.disabled = false; }
  });
}
// Эрх дууссан: «Данс»-аас бусад хэсэгт энэ дэлгэц (багц сонгоод төлмөгц шууд нээгдэнэ).
function planLock(ps) {
  main.innerHTML = `<div class="sp-lock">
    <section class="anx-card sp-lock-card"><span class="sp-lock-ic">${ico("lock", 30)}</span>
      <h2>Системийн эрх дууссан</h2>
      <p>${planDate(ps.until)}-нд дууссан тул сургалт удирдах, шинээр борлуулах боломж түр хаагдлаа. Доорх багцаас сонгож QPay-ээр төлмөгц шууд нээгдэнэ.</p>
      <p class="muted small">Худалдаж авсан суралцагчдын эрх хэвээр үлдэнэ. Орлогоо <button type="button" class="linkish" data-go-wallet>«Данс»</button> хэсгээс татна.</p></section>
    ${planCardsHTML(ps)}${planRulesHTML(ps)}</div>`;
  $("[data-go-wallet]", main).onclick = goWallet;
  bindPlanBuy(main, () => mounted && window.Studio.mount(...mounted));
}
// Дуусахад 7 хоног үлдсэн бол бүх хэсэгт, үнэгүй хугацаанд тойм дээр сануулга.
function planBanner(ps, view) {
  if (!ps?.active || ps.contract || ps.unlimited || !main || view === "wallet") return;
  const soon = ps.days_left <= 7, trial = ps.plan === "trial";
  if (!soon && !(trial && (!view || view === "overview"))) return;
  const el = document.createElement("div");
  el.className = "sp-banner" + (soon ? " warn" : "");
  el.innerHTML = `${ico(soon ? "clock" : "money", 18)}<span>${trial ? `Үнэгүй хугацаа — <b>${ps.days_left}</b> хоног үлдсэн (${planDate(ps.until)} хүртэл). Борлуулалтаас хувь авахгүй, гүйлгээний шимтгэл ${ps.fee_pct ?? ps.commission_pct}%.`
    : `«${esc(ps.name)}» багц <b>${ps.days_left}</b> хоногийн дараа дуусна (${planDate(ps.until)}).`}</span><button type="button" class="btn btn-gold btn-sm">${trial ? "Багц сонгох" : "Сунгах"}</button>`;
  $("button", el).onclick = goWallet;
  main.prepend(el);
}
// Сунгасан / дууссан (WebSocket): хаалттай дэлгэцийг шууд нээнэ; засварлаж байхад хаахгүй (хадгалахад сануулга гарна).
if (teacher) Live.on(async (d) => {
  if (d.type !== "plan_changed") return;
  const was = planSt?.active, ps = await loadPlan(true);
  if (!ps || !mounted) return;
  if (mounted[1] === "wallet" || (ps.active && was === false)) window.Studio.mount(...mounted);
  else if (!ps.active) toast("Системийн эрх дууссан — «Данс» хэсгээс багц авч сунгана уу", true);
});

/* ---------- Нүүр (тойм) ---------- */
async function overview() {
  const [sales, courses, storage, meetings, home] = await Promise.all([
    api("/api/me/sales?limit=8"), api("/api/me/courses"), api("/api/me/storage"), api("/api/me/meetings").catch(() => []), api("/api/me/home")]);
  me = home.user; Auth.set(Auth.token, me);
  const tp = home.teacher;
  const views = courses.reduce((n, c) => n + (c.views || 0), 0);
  const titleOf = Object.fromEntries(courses.map((c) => [c.id, c.title]));
  const now = new Date(), hr = now.getHours();
  const hello = hr < 5 ? "Шөнийн мэнд" : hr < 12 ? "Өглөөний мэнд" : hr < 18 ? "Өдрийн мэнд" : "Оройн мэнд";
  const dayKey = (d) => new Date(d).toDateString();
  const until = (t) => {
    const m = Math.round((new Date(t) - Date.now()) / 60000);
    if (m <= 0) return "Одоо явагдаж байна";
    if (m < 60) return m + " мин дараа";
    if (m < 1440) return Math.floor(m / 60) + " ц " + (m % 60) + " мин дараа";
    return Math.floor(m / 1440) + " хоногийн дараа";
  };
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); return d; });
  const perDay = (d) => meetings.filter((m) => dayKey(m.starts_at) === dayKey(d));
  const next = meetings[0];
  const pct = storage.quota && !storage.unlimited ? Math.round(storage.used / storage.quota * 100) : 0;
  const kpi = (ic, id, label, sub, href) => `<a class="anx-kpi ovx-kpi" href="${href}"><span class="anx-ic">${ico(ic, 18)}</span><small>${label}</small><b id="${id}">0</b><div class="anx-sub">${sub}</div></a>`;
  // Ухаалаг зөвлөмж: одоо байгаа өгөгдлөөс хамгийн чухал 4 алхам (ноорог, хоосон сургалт, ойрын шууд хичээл, сан, борлуулалт).
  const soon = meetings.find((m) => new Date(m.starts_at) - now < 24 * 3600e3 && new Date(m.starts_at).getTime() + m.duration_min * 60000 > now);
  const drafts = courses.filter((c) => !c.published), empty = courses.filter((c) => !c.lesson_count);
  const todo = [
    soon && { ic: "live", tone: "amber", t: `${until(soon.starts_at)} шууд хичээл`, s: `«${soon.title}» · ${fmtTime(soon.starts_at)}`, href: "#live" },
    drafts.length && { ic: "lock", tone: "", t: `${drafts.length} сургалт ноорог хэвээр`, s: "Нийтэлбэл профайл дээр харагдаж, худалдаанд гарна", href: drafts.length === 1 ? `#course=${drafts[0].id}` : "#courses" },
    empty[0] && { ic: "plus", tone: "", t: `«${empty[0].title}» сургалтад хичээл алга`, s: "Эхний хичээлээ нийтлээрэй", href: `#course=${empty[0].id}` },
    pct >= 80 && { ic: "files", tone: "bad", t: `Файлын сан ${pct}% дүүрсэн`, s: "Шаардлагагүй файлаа устгах эсвэл багтаамжаа нэмэх", href: "#files" },
    !sales.count && courses.length && { ic: "money", tone: "", t: "Анхны борлуулалтаа хүлээж байна", s: "Үнэгүй хичээл нэмж, профайлынхаа холбоосыг түгээгээрэй", href: "#courses" },
    tp.students && { ic: "chart", tone: "", t: `${tp.students} суралцагчийн идэвх`, s: "Анхаарал, зөрчил, суралцсан оноог хянах", href: "#students" },
  ].filter(Boolean).slice(0, 4);

  main.innerHTML = `<div class="ovx">
    <section class="ovx-hero">
      <div class="ovx-hello"><span>${hello},</span><h1>${esc(me.display_name)}</h1>
        <p>${ico("cal", 15)}${fmtDay(now, true)} · ${WEEKDAYS[now.getDay()]} гараг<span class="ovx-dot"></span>${ico("courses", 15)}${tp.published}/${tp.courses} сургалт нийтлэгдсэн</p></div>
      <div class="ovx-clock" aria-label="Цаг"><b id="clock">--:--</b></div>
      <div class="ovx-quick">
        <a class="ovx-q" href="#courses" data-quick="new-course">${ico("plus", 17)}Шинэ сургалт</a>
        <a class="ovx-q" href="#live">${ico("live", 17)}Шууд хичээл товлох</a>
        <a class="ovx-q" href="#students">${ico("chart", 17)}Хяналт ба статистик</a>
        <button type="button" class="ovx-q" id="copyLink">${ico("link", 17)}Профайлын холбоос хуулах</button>
      </div>
    </section>

    <div class="anx-kpis">
      ${kpi("money", "kSum", "Нийт орлого", `${sales.count} борлуулалт`, "#ov-sales")}
      ${kpi("users", "kStu", "Суралцагч", "элссэн, хичээл авсан", "#students")}
      ${kpi("eye", "kPv", "Профайл үзэлт", `<span id="kPvSub">сүүлийн 30 хоног · хэн, хэр удаан ↓</span>`, "#ov-visits")}
      ${kpi("book", "kCv", "Сургалт үзэлт", `${courses.length} сургалт`, "#courses")}
    </div>

    <div class="ovx-grid">
      <div class="ovx-col">
      <section class="anx-card ovx-courses"><div class="anx-card-head"><h3>${ico("courses", 18)}Миний сургалтууд <span class="chip">${courses.length}</span></h3><a class="link" href="#courses">Бүгдийг удирдах ${ico("chevron", 14)}</a></div>
        ${courses.length ? `<div class="ovx-clist">${courses.slice(0, 7).map((c) => `<a class="ovx-course" href="#course=${esc(c.id)}">
          <span class="ovx-cv" aria-hidden="true">${esc(c.title.trim()[0] || "?")}</span>
          <span class="ovx-cmain"><strong>${esc(c.title)}</strong><small>${c.lesson_count} хичээл · ${c.views || 0} үзэлт · ${c.price ? money(c.price) : "хичээлээр / үнэгүй"}</small></span>
          <span class="chip ${c.published ? "chip-teal" : ""}">${c.published ? "Нийтлэгдсэн" : "Ноорог"}</span><span class="ovx-go" aria-hidden="true">${ico("chevron", 16)}</span></a>`).join("")}</div>
          ${courses.length > 7 ? `<a class="link ovx-more" href="#courses">Бусад ${courses.length - 7} сургалт ${ico("chevron", 14)}</a>` : ""}`
        : `<div class="anx-empty">${ico("courses", 28)}<p>Анхны сургалтаа үүсгээд хичээлээ нийтэлж эхлээрэй.</p><a class="btn btn-gold btn-sm" href="#courses" data-quick="new-course">${ico("plus", 16)}Шинэ сургалт</a></div>`}
      </section>
        <section class="anx-card" id="ov-sales"><div class="anx-card-head"><h3>${ico("money", 18)}Сүүлийн борлуулалт</h3>${sales.count ? `<span class="muted small">нийт ${sales.count} борлуулалт</span>` : ""}</div>
      ${sales.recent.length ? `<div class="an-table-wrap"><table class="tbl"><thead><tr><th>Сургалт / хичээл</th><th>Худалдан авагч</th><th>Дүн</th><th>Огноо</th></tr></thead><tbody>
      ${sales.recent.map((x) => `<tr><td>${esc(x.course_title)}</td><td>@${esc(x.buyer_username)}</td><td><strong>${money(x.amount)}</strong></td><td class="muted">${fmtDate(x.paid_at)}</td></tr>`).join("")}</tbody></table></div>`
        : `<div class="anx-empty">${ico("money", 28)}<p>Анхны борлуулалтаа хүлээж байна ✨</p></div>`}</section>
      </div>
      <div class="ovx-col">
        <section class="anx-card"><div class="anx-card-head"><h3>${ico("target", 18)}Анхаарах зүйлс</h3></div>
          ${todo.length ? `<ul class="ovx-todo">${todo.map((x) => `<li><a href="${esc(x.href)}" class="${x.tone}"><span class="ovx-ti">${ico(x.ic, 17)}</span><span><strong>${esc(x.t)}</strong><small>${esc(x.s)}</small></span>${ico("chevron", 15)}</a></li>`).join("")}</ul>`
            : `<p class="muted small" style="margin:0">Бүх зүйл хэвийн байна ✓</p>`}</section>
        <section class="anx-card"><div class="anx-card-head"><h3>${ico("cal", 18)}Шууд хичээлийн хуваарь</h3><a class="link" href="#live">Товлох ${ico("chevron", 14)}</a></div>
          ${next ? `<div class="ovx-next"><small>Дараагийнх · ${fmtDate(next.starts_at)}</small><strong>${esc(next.title)}</strong><span class="muted small">${next.duration_min} мин${titleOf[next.course_id] ? " · " + esc(titleOf[next.course_id]) : ""}</span>
            <div class="ovx-next-acts"><span class="chip chip-amber">${until(next.starts_at)}</span><a class="btn btn-gold btn-sm" href="${esc(next.meet_url)}" target="_blank" rel="noopener">${ico("live", 15)}Live эхлүүлэх</a></div></div>` : ""}
          <p class="ovx-days-h">Ойрын 7 хоног · өдрөө дарж хуваарийг харна уу</p>
          <div class="days ovx-days" id="days">${days.map((d, i) => { const n = perDay(d).length; return `<button class="day" data-i="${i}"><small>${WEEKDAYS_SHORT[d.getDay()]}</small><b>${String(d.getDate()).padStart(2, "0")}</b>${n ? `<i>${n}</i>` : ""}</button>`; }).join("")}</div>
          <div class="agenda" id="agenda"></div></section>
        <section class="anx-card"><div class="anx-card-head"><h3>${ico("files", 18)}Файлын сан</h3><a class="link" href="#files">Удирдах ${ico("chevron", 14)}</a></div>
          <div class="anx-meter ovx-store"><i id="sMeter" style="width:0;background:${pct >= 80 ? "var(--coral)" : "var(--brand)"}"></i></div>
          <p class="muted small" style="margin:.6em 0 0">${fmtSize(storage.used)} / ${storage.unlimited ? "хязгааргүй" : fmtSize(storage.quota)} ашигласан${storage.unlimited ? "" : ` · ${pct}%`}</p></section>
      </div>
    </div>

    <section class="anx-card" id="ov-visits"><div class="anx-card-head"><h3>${ico("eye", 18)}Профайлын үзэлт ба зочид</h3>
      <div class="anx-tools"><div class="anx-seg" role="group" aria-label="Хуудас">${[["profile", "Профайл"], ["course", "Сургалтууд"], ["all", "Бүгд"]].map(([k, t]) => `<button type="button" data-vk="${k}" aria-pressed="${k === "profile"}">${t}</button>`).join("")}</div>
        <div class="anx-seg" role="group" aria-label="Хугацаа">${[7, 30, 90].map((d) => `<button type="button" data-vd="${d}" aria-pressed="${d === 30}">${d} хоног</button>`).join("")}</div></div></div>
      <div id="vsBody"><div class="pw-load"><span class="loader"></span></div></div></section>

  </div>`;

  // Хавтанд багтахын тулд том дүнг товчилно (1,250,000₮ -> 1.25 сая₮).
  const short = (n) => (n >= 1e9 ? +(n / 1e9).toFixed(2) + " тэрбум₮" : n >= 1e6 ? +(n / 1e6).toFixed(2) + " сая₮" : n ? money(n) : "0₮");
  countUp($("#kSum"), sales.total_amount, short);
  countUp($("#kStu"), tp.students); countUp($("#kCv"), views); // профайл үзэлтийг доорх үзэлтийн статистикаас (сүүлийн 30 хоног)
  requestAnimationFrame(() => { const m = $("#sMeter"); if (m) m.style.width = Math.min(100, pct) + "%"; });
  $("#copyLink").onclick = () => navigator.clipboard.writeText(`${location.origin}/t/${me.username}`).then(() => toast("Профайлын холбоос хуулагдлаа ✓"), () => toast(`${location.origin}/t/${me.username}`));

  // Профайлын үзэлт: хэдэн хүн, хэдэн удаа, хэр удаан, хаанаас, ямар төхөөрөмжөөр.
  const vst = { kind: "profile", days: 30 };
  const secs = (n) => (n < 60 ? `${n} сек` : n < 3600 ? `${Math.floor(n / 60)} мин${n % 60 ? ` ${n % 60} сек` : ""}` : `${Math.floor(n / 3600)} ц ${Math.round(n % 3600 / 60)} мин`);
  const DEV = { mobile: "Утас", desktop: "Компьютер", tablet: "Таблет" };
  const barList = (rows, label = (x) => esc(x.name)) => { const mx = Math.max(1, ...rows.map((x) => x.count)); return rows.length ? `<ul class="vs-bars">${rows.map((x) => `<li><span>${label(x)}</span><i style="width:${x.count / mx * 100}%"></i><b>${x.count}</b></li>`).join("")}</ul>` : `<p class="muted small" style="margin:0">Мэдээлэл алга</p>`; };
  const visChart = (daily) => {
    const mx = Math.max(0, ...daily.map((d) => d.views));
    if (!mx) return `<div class="anx-empty">${ico("eye", 28)}<p>Энэ хугацаанд үзэлт бүртгэгдээгүй байна. Профайлынхаа холбоосыг түгээгээрэй.</p></div>`;
    const top = [2, 4, 6, 10, 20, 40, 60, 100, 200, 500, 1000, 2000, 5000, 10000].find((x) => x >= mx) || mx, lbl = (day) => day.slice(5).replace("-", "/");
    return `<div class="anx-chart vs-chart"><div class="anx-y" aria-hidden="true"><span>${top}</span><span>${Math.round(top / 2)}</span><span>0</span></div>
      <div class="anx-plot"><div class="anx-cols">${daily.map((d) => `<div class="anx-col" title="${esc(d.day)}: ${d.views} үзэлт · ${d.unique} зочин${d.seconds ? " · " + secs(d.seconds) : ""}"><i class="ac" style="height:${d.views / top * 100}%"></i></div>`).join("")}</div></div>
      <div class="anx-x" aria-hidden="true"><span>${lbl(daily[0].day)}</span><span>${lbl(daily[Math.floor((daily.length - 1) / 2)].day)}</span><span>${lbl(daily[daily.length - 1].day)}</span></div></div>`;
  };
  const loadVisits = async () => {
    const box = $("#vsBody"); if (!box) return;
    let d; try { d = await api(`/api/me/visits?days=${vst.days}&kind=${vst.kind}`); } catch (e) { box.innerHTML = `<p class="form-error">${esc(e.message)}</p>`; return; }
    const t = d.totals;
    if (vst.kind === "profile" && vst.days === 30 && !box.dataset.kpi) { box.dataset.kpi = "1"; countUp($("#kPv"), t.views); $("#kPvSub").textContent = `сүүлийн 30 хоног · ${t.unique} зочин ↓`; }
    box.innerHTML = `<div class="anx-stats vs-stats">
        <div class="anx-stat"><small>Нийт үзэлт</small><b>${t.views}</b></div>
        <div class="anx-stat"><small>Давтагдаагүй зочин</small><b>${t.unique}</b></div>
        <div class="anx-stat"><small>Бүртгэлтэй хэрэглэгч</small><b>${t.members}</b></div>
        <div class="anx-stat"><small>Дундаж хугацаа</small><b>${t.measured ? secs(t.avg_sec) : "—"}</b></div>
        <div class="anx-stat"><small>Нийт хугацаа</small><b>${t.total_sec ? secs(t.total_sec) : "—"}</b></div>
        <div class="anx-stat ${t.bounce_pct >= 60 ? "bad" : ""}"><small>10 секундийн дотор гарсан</small><b>${t.measured ? t.bounce_pct + "%" : "—"}</b></div></div>
      ${vst.kind !== "course" ? `<p class="vs-lead">${ico("phone", 16)}<span><b>${t.phone || 0}</b> хүн таны утасны дугаарыг харсан</span><small>нэг хүн 6 цагт нэг удаа тоологдоно</small></p>` : ""}
      <div class="vs-grid">
        <div class="vs-main"><h4 class="anx-sub-h">Өдөр бүрийн үзэлт</h4>${visChart(d.daily)}
          ${d.courses.length && vst.kind !== "profile" ? `<h4 class="anx-sub-h">Сургалт бүрээр</h4><div class="an-table-wrap"><table class="tbl"><thead><tr><th>Сургалт</th><th>Үзэлт</th><th>Зочин</th><th>Дундаж хугацаа</th></tr></thead><tbody>${d.courses.map((c) => `<tr><td>${esc(c.title || "—")}</td><td><b>${c.views}</b></td><td>${c.unique}</td><td>${c.avg_sec ? secs(c.avg_sec) : "—"}</td></tr>`).join("")}</tbody></table></div>` : ""}
          <h4 class="anx-sub-h">Сүүлийн зочид</h4>
          ${d.recent.length ? `<ul class="vs-recent">${d.recent.slice(0, 12).map((v) => v.kind === "phone" ? `<li class="vs-ph"><span class="vs-av ${v.member ? "" : "guest"}" style="--h:${hueOfName(v.name)}">${v.member ? esc(initialsOf(v.name)) : ico("profile", 16)}</span>
            <span class="vs-who"><b>${esc(v.name)}</b><small>${ico("phone", 13)} Утасны дугаар харсан · ${fmtDate(v.at)}</small></span>
            <span class="vs-meta"><b>${ico("phone", 16)}</b><small>${esc(DEV[v.device] || v.device)}</small></span></li>` : `<li><span class="vs-av ${v.member ? "" : "guest"}" style="--h:${hueOfName(v.name)}">${v.member ? esc(initialsOf(v.name)) : ico("profile", 16)}</span>
            <span class="vs-who"><b>${esc(v.name)}</b><small>${esc(v.kind === "course" ? v.title || "Сургалт" : "Профайл")} · ${fmtDate(v.at)}</small></span>
            <span class="vs-meta"><b>${v.seconds ? secs(v.seconds) : "—"}</b><small>${esc(DEV[v.device] || v.device)} · ${esc(v.referrer)}</small></span></li>`).join("")}</ul>`
            : `<p class="muted small" style="margin:0">Одоогоор зочин алга.</p>`}</div>
        <div class="vs-side"><h4 class="anx-sub-h">Хэр удаан байсан бэ</h4>${barList(d.durations)}
          <h4 class="anx-sub-h">Төхөөрөмж</h4>${barList(d.devices, (x) => esc(DEV[x.name] || x.name))}
          <h4 class="anx-sub-h">Хаанаас ирсэн бэ</h4>${barList(d.referrers)}</div>
      </div>`;
  };
  $("#ov-visits").onclick = (e) => {
    const k = e.target.closest("[data-vk]"), dd = e.target.closest("[data-vd]");
    if (k) { vst.kind = k.dataset.vk; $$("[data-vk]").forEach((b) => b.setAttribute("aria-pressed", String(b === k))); loadVisits(); }
    if (dd) { vst.days = +dd.dataset.vd; $$("[data-vd]").forEach((b) => b.setAttribute("aria-pressed", String(b === dd))); loadVisits(); }
  };
  loadVisits();

  const agenda = (i) => {
    const list = perDay(days[i]);
    $("#agenda").innerHTML = list.map((m) => { const end = new Date(new Date(m.starts_at).getTime() + m.duration_min * 60000); return `
      <div class="slot"><div class="slot-time"><b>${fmtTime(m.starts_at)}</b><small>${fmtTime(end)}</small></div>
        <div class="slot-body"><div class="slot-top"><span class="chip chip-gold">Live</span>${titleOf[m.course_id] ? `<span class="muted small">${esc(titleOf[m.course_id])}</span>` : ""}<span class="chip chip-amber" style="margin-left:auto">${until(m.starts_at)}</span></div>
        <strong>${esc(m.title)}</strong><small class="muted">${m.duration_min} мин${m.price ? ` · ${money(m.price)} · ${m.buyers || 0} худалдаж авсан` : ""}</small>
        <div class="slot-actions"><a class="btn btn-sm btn-danger" href="${esc(m.meet_url)}" target="_blank" rel="noopener">${ico("live", 15)}Live</a>${m.course_id ? `<a class="btn btn-sm btn-ghost" href="#course=${esc(m.course_id)}">${ico("courses", 15)}Сургалт</a>` : ""}</div></div></div>`; }).join("") ||
      `<p class="muted small" style="padding:18px 4px;margin:0">Энэ өдөр товлосон хичээл алга.</p>`;
  };
  $("#days").onclick = (e) => {
    const b = e.target.closest(".day"); if (!b) return;
    const on = !b.classList.contains("active"); // дахин дарвал хумигдана
    $$(".day", $("#days")).forEach((x) => x.classList.toggle("active", on && x === b));
    if (on) agenda(+b.dataset.i); else $("#agenda").innerHTML = "";
  };
  if (!next) agenda(0); // товлосон хичээлгүй бол өнөөдрийг харуулна

  const tick = () => { const c = $("#clock"); if (c) { const d = new Date(); c.innerHTML = `${fmtTime(d)}<small>:${String(d.getSeconds()).padStart(2, "0")}</small>`; } };
  tick(); const iv = setInterval(tick, 1000);
  cleanup = () => clearInterval(iv);
}

/* ---------- Сургалтууд: групп шиг удирдана ----------
   Сургалт бүр нэг "групп". Дотор нь багш хичээлээ мэдээ нийтэлж байгаа мэт бичиж,
   хавсралт нэмж, урсгал (feed) хэлбэрээр харж, тэр дор нь засна. */

// Байгууллага: сургалтын мэргэжлийн хөтөлбөр (me.org.programs).
const programSelect = (cur = "") => me.org ? `<label>Мэргэжлийн хөтөлбөр<select name="program_id"><option value="">— Хөтөлбөргүй —</option>${me.org.programs.map((p) => `<option value="${esc(p.id)}" ${p.id === cur ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select>${me.org.programs.length ? "" : `<small class="muted">Хөтөлбөрөө «Сургалтууд» хэсгийн «Мэргэжлийн хөтөлбөр» товчоор үүсгэнэ.</small>`}</label>` : "";
const courseFormHTML = (c = {}) => `
  <label>Сургалтын нэр<input name="title" required maxlength="200" value="${esc(c.title || "")}" placeholder="${me.org ? "Програмчлалын үндэс" : "ЭЕШ Математик — Бүрэн бэлтгэл"}"></label>
  ${programSelect(c.program_id)}
  <label>Товч тайлбар<textarea name="description" rows="4" placeholder="Энэ сургалтаар суралцагч юу сурах вэ? (50 үгэнд багтаана уу)">${esc(c.description || "")}</textarea><small class="muted desc-wc" data-desc-wc aria-live="polite">${descWC(c.description || "")}</small></label>
  <div class="form-row"><label>Багц үнэ (₮)<input name="price" type="number" min="0" step="1000" value="${c.price || 0}"><small class="muted">0 бол хичээл тус бүрээр зарна</small></label>
  <label class="check" style="align-self:center"><input type="checkbox" name="published" ${c.published ? "checked" : ""}> Нийтлэх (профайл дээр харагдана)</label></div>
  <fieldset class="cs-lock"><legend>🔒 Нууц үгтэй сургалт</legend>
    <label class="check"><input type="checkbox" name="locked" ${c.access_code ? "checked" : ""}> Зөвхөн нууц үг мэдэх суралцагч үзнэ — нууц үгийг оруулсан хүн төлбөргүй элсэж, бүх хичээл нь нээгдэнэ</label>
    <div class="cs-code" ${c.access_code ? "" : "hidden"}><div class="cs-code-row"><input name="access_code" maxlength="64" value="${esc(c.access_code || "")}" placeholder="Жишээ: 10a-mat" autocomplete="off" spellcheck="false" aria-label="Нууц үг">
      <button type="button" class="btn btn-ghost btn-sm" data-gen-code>Санамсаргүй</button><button type="button" class="btn btn-ghost btn-sm" data-copy-code>Хуулах</button></div>
      <small class="muted">Энэ нууц үгийг суралцагчдадаа өгнө үү (том, жижиг үсэг ялгахгүй). Нууц үгээ солибол шинээр элсэгчид шинэ үгээр орж, өмнө элссэн суралцагчид эрхээ хадгална.</small></div></fieldset>
  <fieldset><legend>Хичээлийн нээлт</legend>
    <label class="check"><input type="checkbox" name="drip" ${c.drip ? "checked" : ""}> Дарааллаар нээгдэнэ — суралцагч өмнөх хичээлээ үзэж, доторх бүх асуултад зөв хариулсны дараа дараагийн хичээл (тохируулсан хугацаа өнгөрмөгц) нээгдэнэ</label>
    <fieldset class="warn-set"><legend>Анхаарлын хяналт</legend>
      <div class="pe-grid pe-grid-2"><label>Таб/цонх солиход өгөх сануулгын тоо<input name="max_warnings" type="number" min="1" max="20" value="${c.max_warnings || 3}"><small>Энэ тоонд хүрмэгц хичээл зогсож, суралцагч тухайн хичээлд дахин орж чадахгүй болно.</small></label>
      <label>Хаагдсаны дараа<select name="block_minutes">${[[30, "30 минутын дараа автоматаар (анхдагч)"], [5, "5 минутын дараа автоматаар"], [10, "10 минутын дараа автоматаар"], [15, "15 минутын дараа автоматаар"], [60, "1 цагийн дараа автоматаар"], [180, "3 цагийн дараа автоматаар"], [1440, "1 өдрийн дараа автоматаар"], [10080, "7 хоногийн дараа автоматаар"], [-1, "Багш «Дахин нээх» дарах хүртэл"]].map(([v, t]) => `<option value="${v}" ${(c.block_minutes || (c.block_hours || 0) * 60 || 30) === v ? "selected" : ""}>${t}</option>`).join("")}</select><small>Давтан хаагдвал хугацаа 2 дахин уртасна. Хаагдмагц танд улаан «Дахин нээх» товчтой мэдэгдэл очих тул хугацаа дуусахаас өмнө ч нээж болно.</small></label></div></fieldset>
    <label class="check"><input type="checkbox" name="unlock_all_paid" ${c.unlock_all_paid !== false ? "checked" : ""}> Багцын төлбөр төлсөн суралцагчид бүх хичээл шууд нээгдэнэ</label>
    <small class="muted">Хичээл бүрийн хүлээх хугацааг (шууд, цаг, 7 хоног, сар) тухайн хичээлийн тохиргоонд тохируулна.</small></fieldset>
  <input type="hidden" name="camera" value="${esc(c.camera || "optional")}">
  <label class="check"><input type="checkbox" name="certificate" ${c.certificate ? "checked" : ""}><span>${ico("medal", 16)} Сургалтыг дүүргэсэн суралцагчид гэрчилгээ олгоно (хайлтад «Сертификаттай» шошго гарна)</span></label>`;
const courseBody = (f) => ({ title: f.title.value, description: f.description.value, price: +f.price.value || 0, published: f.published.checked, drip: f.drip.checked, unlock_all_paid: f.unlock_all_paid.checked, certificate: f.certificate.checked, camera: f.camera.value,
  max_warnings: f.max_warnings ? +f.max_warnings.value || 3 : undefined, block_minutes: f.block_minutes ? +f.block_minutes.value || 30 : undefined, block_hours: 0,
  access_code: f.locked ? (f.locked.checked ? f.access_code.value.trim() : "") : undefined, program_id: f.program_id ? f.program_id.value : undefined });
// Нууц үгтэй сургалт: асаахад санамсаргүй үг санал болгоно, хуулах.
const genCode = () => { const a = "abcdefghjkmnpqrstuvwxyz23456789"; return Array.from(crypto.getRandomValues(new Uint8Array(6)), (x) => a[x % a.length]).join(""); };
document.addEventListener("change", (e) => {
  const t = e.target; if (t.name !== "locked" || !t.form) return;
  const box = $(".cs-code", t.form); if (!box) return;
  box.hidden = !t.checked;
  if (t.checked && !t.form.access_code.value.trim()) t.form.access_code.value = genCode();
});
document.addEventListener("click", (e) => {
  const g = e.target.closest("[data-gen-code]"); if (g?.form) { g.form.access_code.value = genCode(); return; }
  const cp = e.target.closest("[data-copy-code]"); if (cp?.form) navigator.clipboard?.writeText(cp.form.access_code.value).then(() => toast("Нууц үг хуулагдлаа ✓")).catch(() => {});
});
const FORMATS = [["", "— Сургалтын хэлбэр —"], ["lecture", "Лекц"], ["seminar", "Семинар"], ["practice", "Дадлага"], ["lab", "Лаборатори"]];
const MODES = [["", "— Заах аргын төрөл —"], ["classroom", "Танхимын"], ["online", "Цахим"], ["blended", "Холимог"]];
// Сургалтын товч тайлбарын үгийн тоо (дээд 50 — сервер ч шалгана).
const DESC_MAX_WORDS = 50, wordCount = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);
const descWC = (t) => { const n = wordCount(t); return `${n}/${DESC_MAX_WORDS} үг${n > DESC_MAX_WORDS ? " — хэтэрсэн, богиносгоно уу" : ""}`; };
document.addEventListener("input", (e) => { const t = e.target; if (t.name !== "description" || !t.closest("form")) return; const wc = $("[data-desc-wc]", t.closest("label")); if (!wc) return; wc.textContent = descWC(t.value); wc.classList.toggle("over", wordCount(t.value) > DESC_MAX_WORDS); });
const kindName = (k) => (FORMATS.find(([v]) => v === k)?.[1] || MODES.find(([v]) => v === k)?.[1] || "");
const UNLOCKS = [[0, "Шууд (өмнөхийг үзмэгц)"], [1, "1 цагийн дараа"], [24, "1 хоногийн дараа"], [72, "3 хоногийн дараа"], [168, "7 хоногийн дараа"], [336, "14 хоногийн дараа"], [720, "1 сарын дараа"]];

// Сургалтын карт дээрх багш нар (байгууллагын сургалт).
const teachersLine = (ts) => (ts?.length ? `<small class="g-teachers" title="Заадаг багш">${ico("users", 14)}${ts.map((t) => esc(t.display_name)).join(", ")}</small>` : "");

/* ---------- Надад хуваалцсан (lesson_share.go) ----------
   Бусад багшийн «харах, хадгалах» эрхээр өгсөн сургалт/хичээл. Сургалтыг нээвэл (#shared=<id>, sharedCourse) хичээлүүд
   нь бүлэг, дарааллаараа бүтэн хуудсаар харагдана: хэрэгтэйгээ сонгоод өөрийн шинэ сургалт болгох эсвэл байгаа
   сургалтад нэмнэ. Хуулбар бүрэн таных тул хөтөлбөр бүтээгчээр дараалал, бүлгийг чирж сольж, засаж, нэмж, хасна. */
const SHARE_KIND = { exam: "Шалгалт", assignment: "Даалгавар" };
// side — баруун талаас гулсаж гарах цонх (бүтэн өндөр; утсан дээр бүтэн дэлгэц). Хаахад (✕, фон, Esc) фокус нээсэн товч руу буцна.
const mkModal = (id, w, html, side = false) => { const back = document.activeElement, refocus = () => { if (back?.isConnected) back.focus({ preventScroll: true }); }; $("#" + id)?.remove(); document.body.insertAdjacentHTML("beforeend", `<div class="modal${side ? " modal-side" : ""}" id="${id}" role="dialog" aria-modal="true"><div class="modal-card" style="width:min(${w}px,100%)"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>${html}</div></div>`); const m = $("#" + id); if (side) void m.offsetWidth; SG.openModal(m); const close = () => { SG.closeModal(m); setTimeout(() => m.remove(), 300); refocus(); }; m.addEventListener("click", (e) => { if (e.target.closest("[data-close]") || e.target === m) close(); }); m.addEventListener("keydown", (e) => { if (e.key === "Escape") refocus(); }); return [m, close]; };
const shareAvatar = (p) => `<span class="avatar avatar-sm" style="--h:${hueOfName(p.display_name)}">${p.avatar_url ? `<img src="${esc(p.avatar_url)}" alt="">` : esc((p.display_name || "?")[0])}</span>`;
const sharedRowHTML = (x) => x.lesson_id
  ? `<li data-sid="${esc(x.id)}">${shareAvatar(x.from)}<span class="grow"><b>${esc(x.lesson_title)}</b><small class="muted">${SHARE_KIND[x.lesson_kind] || "Хичээл"} · «${esc(x.course_title)}» сургалтаас · ${esc(x.from.display_name)} · ${fmtDate(x.created_at)}</small></span>
      <button type="button" class="btn btn-glass btn-sm" data-shared-view="${esc(x.id)}">${ico("eye", 15)}Харах</button><button type="button" class="btn btn-gold btn-sm" data-shared-save="${esc(x.id)}">${ico("download", 15)}Хадгалах</button></li>`
  : `<li data-sid="${esc(x.id)}">${shareAvatar(x.from)}<a class="grow" href="#shared=${esc(x.id)}"><b>${esc(x.course_title)}</b><small class="muted">Сургалт · ${x.lesson_count || 0} хичээл · ${esc(x.from.display_name)} · ${fmtDate(x.created_at)}</small></a>
      <a class="btn btn-glass btn-sm" href="#shared=${esc(x.id)}">${ico("book", 15)}Хичээлүүд</a><button type="button" class="btn btn-gold btn-sm" data-shared-save="${esc(x.id)}">${ico("copy", 15)}Өөрийн болгох</button></li>`;

// Хадгалах цонх: шинэ сургалт болгох (сургалтаар хуваалцсан бол анхдагч) эсвэл байгаа сургалтад нэмэх.
// lessonId — нэг хичээл, lessonIds — сонгосон хичээлүүд, аль нь ч үгүй бол бүх хичээл.
async function saveSharedDialog(x, { lessonId = "", lessonIds = null, title = "", info = null } = {}) {
  let mine; try { [mine, info] = await Promise.all([api("/api/me/courses?shared=1"), info || api(`/api/me/shared/${x.id}${lessonId ? "?lesson=" + encodeURIComponent(lessonId) : ""}`).catch(() => null)]); } catch (y) { return toast(y.message, true); }
  const one = !!lessonId, n = one ? 1 : lessonIds ? lessonIds.length : x.lesson_count || 0;
  const name = title || (one ? x.lesson_title : x.course_title) || "";
  const dest = one && mine.length ? "existing" : "new";
  // Хуулах файлын хэмжээ (хичээл бүрийнхийг нэмсэн — давхардсан файл нэг л удаа хуулагдах тул бодит нь бага байж болно).
  const want = lessonIds ? new Set(lessonIds) : null;
  const bytes = !info ? 0 : one ? (info.lesson_bytes ?? (info.lessons || []).find((r) => r.id === lessonId)?.bytes ?? 0) : (info.lessons || []).filter((r) => !want || want.has(r.id)).reduce((s, r) => s + (r.bytes || 0), 0);
  const st = info?.storage, free = st ? Math.max(0, st.quota - st.used) : Infinity, over = bytes > free;
  const sizeLine = bytes ? `<p class="sh-size-line${over ? " is-over" : ""}">${ico(over ? "alert" : "files", 15)}<span>Хуулах файл ≈ <b>${fmtSize(bytes)}</b>${st ? ` · таны санд <b>${fmtSize(free)}</b> сул (нийт ${fmtSize(st.quota)})` : ""}${over ? `. <b>Багтахгүй</b> — цөөн хичээл сонгох эсвэл «Данс» хэсгээс файлын сангаа нэмнэ үү.` : ""}</span></p>` : "";
  const [m, close] = mkModal("saveSharedModal", 540, `<h3>${ico("download", 20)} Өөрийн сургалтад хадгалах</h3>
    <p class="muted small">«${esc(name)}»${n > 1 ? ` — <b>${n} хичээл</b>` : ""}. Хуулбар бүрэн таных: дараалал, бүлгийг чирж өөрчлөх, засах, нэмэх, хасах боломжтой. Эх сургалт өөрчлөгдөхгүй; файлууд таны файлын сан руу хуулагдана.</p>
    ${sizeLine}
    <form class="form" id="saveSharedForm">
      <div class="seg share-seg" role="radiogroup" aria-label="Хаана хадгалах">
        <label><input type="radio" name="dest" value="new" ${dest === "new" ? "checked" : ""}><span>${ico("plus", 15)}Шинэ сургалт болгох</span></label>
        <label><input type="radio" name="dest" value="existing" ${dest === "existing" ? "checked" : ""} ${mine.length ? "" : "disabled"}><span>${ico("book", 15)}Байгаа сургалтад нэмэх</span></label></div>
      <div data-dest="new"><label>Шинэ сургалтын нэр<input name="title" maxlength="200" value="${esc(name)}"></label>
        <p class="muted small share-hint">${one ? "Хичээл шинэ сургалтын эхний хичээл болно." : "Тайлбар, толгойн зураг, үнэ, тохиргоо, бүлэг, дараалал нь хуулагдана."} Сургалт ноорог төлөвтэй үүсэх тул шалгаж, зохион байгуулсны дараа нийтэлнэ үү.</p></div>
      <div data-dest="existing"><label>Аль сургалтад<select name="course_id">${mine.map((c) => `<option value="${esc(c.id)}">${esc(c.title)}${c.shared ? ` · ${esc(c.org?.display_name || "хамтрагч")}` : ""}</option>`).join("")}</select></label>
        <label>Бүлэг (заавал биш)<input name="section" maxlength="80" placeholder="${one ? "Хоосон бол бүлэггүй" : "Хоосон бол эх бүлгүүд нь хэвээр үлдэнэ"}"></label>
        <p class="muted small share-hint">Хичээлүүд «бэлтгэж байна» (хаалттай) төлөвтэйгээр төгсгөлд нэмэгдэнэ — дараа нь хүссэн байрлалд нь чирж, шалгаад нээнэ үү.</p></div>
      <div class="dr-acts"><button class="btn btn-gold btn-sm">${ico("download", 15)}Хадгалах</button></div><p class="form-error" aria-live="polite"></p></form>`);
  const f = $("#saveSharedForm", m), sync = () => $$("[data-dest]", f).forEach((el) => { el.hidden = el.dataset.dest !== f.dest.value; });
  f.addEventListener("change", sync); sync();
  f.onsubmit = async (e) => {
    e.preventDefault(); const b = $(".dr-acts button", f), err = $(".form-error", f); b.disabled = true; err.textContent = "";
    const isNew = f.dest.value === "new";
    const body = { lesson_id: lessonId, ...(lessonIds ? { lesson_ids: lessonIds } : {}), ...(isNew ? { new_course: true, title: f.title.value.trim() } : { course_id: f.course_id.value, section: f.section.value.trim() }) };
    try {
      const d = await api(`/api/me/shared/${x.id}/save`, { method: "POST", body }); close();
      toast(isNew ? `Сургалт үүслээ · ${d.count} хичээл ✓ Одоо дараалал, бүлгээ зохион байгуулна уу` : `${d.count} хичээл нэмэгдлээ ✓`);
      location.hash = "course=" + d.course_id;
    } catch (y) { err.textContent = y.message; b.disabled = false; }
  };
}

// Нэг хичээлийг урьдчилан харах (суралцагчийн харагдацаар, медиа нь гарын үсэгтэй холбоосоор).
async function viewSharedLesson(x, lessonId) {
  let d; try { d = await api(`/api/me/shared/${x.id}?lesson=${encodeURIComponent(lessonId)}`); } catch (y) { return toast(y.message, true); }
  const l = d.lesson; if (!l) return;
  const kind = { exam: "шалгалт", assignment: "даалгавар" }[l.exam ? "exam" : l.assignment ? "assignment" : ""] || "хичээл";
  const [m, close] = mkModal("viewSharedModal", 860, `<h3>${ico("eye", 20)} ${esc(l.title)}</h3><p class="muted small">${esc(x.from.display_name)} багшийн «${esc(d.course.title)}» сургалтын ${kind} · зөвхөн харах</p>
    ${l.exam ? `<p class="chip chip-gold">Шалгалт · ${l.exam.time_min || "∞"} мин · ${l.exam.attempts || "∞"} оролдлого · тэнцэх ${l.exam.pass_pct || 0}%</p>` : ""}${l.assignment ? `<p class="chip chip-gold">Даалгавар · дээд оноо ${l.assignment.max_score || 100}</p>` : ""}
    <div class="shared-view">${SG.blocksHTML(l.blocks || []) || `<p class="muted small">Энэ хичээлд агуулга нэмээгүй байна.</p>`}</div>
    <div class="dr-acts"><button type="button" class="btn btn-gold btn-sm" data-save-one>${ico("download", 15)}Өөрийн сургалтад хадгалах</button></div>`);
  SG.hydrateMath($(".shared-view", m)); // томьёо (KaTeX)
  $("[data-save-one]", m).onclick = () => { close(); saveSharedDialog(x, { lessonId, title: l.title }); };
}

// Хуваалцсан сургалтын хуудас: хичээлүүд бүлгээрээ, сонгох чагттай; «Өөрийн сургалт болгох» — сонгосныг шинэ сургалт
// болгон хуулж студийн хөтөлбөр бүтээгч рүү шилжинэ (тэнд дараалал, бүлгийг чирж зохион байгуулна).
async function sharedCourse(sid) {
  const d = await api(`/api/me/shared/${encodeURIComponent(sid)}`);
  const x = d.share, co = d.course;
  const rows = d.lessons || (d.lesson ? [{ id: d.lesson.id, title: d.lesson.title, section: d.lesson.section, kind: d.lesson.exam ? "exam" : d.lesson.assignment ? "assignment" : "lesson", hidden: d.lesson.hidden, is_free: d.lesson.is_free, blocks: (d.lesson.blocks || []).length, bytes: d.lesson_bytes || 0 }] : []);
  const groups = [];
  for (const r of rows) { let g = groups.find((y) => y.name === (r.section || "")); if (!g) groups.push((g = { name: r.section || "", items: [] })); g.items.push(r); }
  const named = groups.filter((g) => g.name).length;
  let num = 0;
  const rowHTML = (r) => `<li class="ol-row sh-row"><label class="sh-check" title="Сонгох"><input type="checkbox" data-lid="${esc(r.id)}" checked aria-label="«${esc(r.title)}» хичээлийг сонгох"></label>
      <span class="ol-num">${++num}</span><span class="ol-title"><strong>${esc(r.title)}</strong><small class="muted">${r.kind !== "lesson" ? `<span class="kind ${r.kind === "exam" ? "kind-exam" : "kind-asg"}">${ico(r.kind === "exam" ? "exam" : "clip", 14)}${SHARE_KIND[r.kind]}</span>` : ""}<span>${r.blocks} хэсэг</span>${r.bytes ? `<span title="Хуулах файлын хэмжээ">${ico("files", 13)}${fmtSize(r.bytes)}</span>` : ""}${r.is_free ? `<span class="aud aud-free">Үнэгүй</span>` : ""}${r.hidden ? `<span class="aud">${ico("lock", 13)}Хаалттай</span>` : ""}</small></span>
      <button type="button" class="btn btn-glass btn-sm" data-view="${esc(r.id)}">${ico("eye", 15)}<span class="sh-lbl">Харах</span></button></li>`;
  main.innerHTML = `<div class="sh-page">
    <a class="sh-back" href="#courses">${ico("back", 16)}Сургалтууд</a>
    <div class="gp-list-head"><div><h1>${esc(x.lesson_id ? x.lesson_title : co.title)}</h1>
      <p class="muted sh-from">${shareAvatar(x.from)}<span><b>${esc(x.from.display_name)}</b> багшийн хуваалцсан · ${rows.length} хичээл${named ? ` · ${named} бүлэг` : ""} · зөвхөн харах</span></p></div>
      <div class="gp-list-acts"><button type="button" class="btn btn-gold" data-fork>${ico("copy", 18)}Өөрийн сургалт болгох</button></div></div>
    ${co.description && !x.lesson_id ? `<p class="gp-desc">${esc(co.description)}</p>` : ""}
    <ol class="sh-steps"><li><b>Хичээлүүдийг хараад</b> хэрэгтэйгээ сонгоно</li><li><b>«Өөрийн сургалт болгох»</b> — шинэ сургалт үүснэ (эсвэл байгаа сургалтад нэмнэ)</li><li>Студидээ <b>дараалал, бүлгийг чирж</b> өөрчилж, засаж, нэмж зохион байгуулна</li></ol>
    ${rows.length ? `<div class="sh-bar"><label class="sh-check"><input type="checkbox" data-all checked><span>Бүгд</span></label><span class="sh-count" aria-live="polite"></span><span class="sh-size"></span>
      <span class="sh-bar-acts"><button type="button" class="btn btn-glass btn-sm" data-add>${ico("book", 15)}Сургалтад нэмэх</button><button type="button" class="btn btn-gold btn-sm" data-fork>${ico("copy", 15)}Өөрийн сургалт болгох</button></span></div>
    <div class="ol sh-ol">${groups.map((g, i) => `<section class="ol-sec" data-sec="${esc(g.name)}"><header class="ol-sec-head"><label class="sh-check" title="Бүлгийг бүхэлд нь сонгох"><input type="checkbox" data-sec-all checked aria-label="«${esc(g.name || "Бүлэггүй")}» бүлгийг бүхэлд нь сонгох"></label>
      <span class="lg-num">${i + 1}</span><strong class="sh-sec-name">${g.name ? esc(g.name) : `<span class="muted">Бүлэггүй хичээлүүд</span>`}</strong><small class="muted">${g.items.length} хичээл</small></header>
      <ol class="ol-list">${g.items.map(rowHTML).join("")}</ol></section>`).join("")}</div>` : `<p class="muted">Энэ сургалтад одоогоор хичээл алга.</p>`}</div>`;
  const page = $(".sh-page", main), boxes = () => $$("[data-lid]", page);
  const picked = () => boxes().filter((b) => b.checked).map((b) => b.dataset.lid);
  const sync = () => {
    const all = boxes(), on = picked().length;
    $$("[data-sec-all]", page).forEach((s) => { const bs = $$("[data-lid]", s.closest(".ol-sec")), k = bs.filter((b) => b.checked).length; s.checked = k === bs.length; s.indeterminate = k > 0 && k < bs.length; });
    const a = $("[data-all]", page); if (a) { a.checked = on === all.length; a.indeterminate = on > 0 && on < all.length; }
    const c = $(".sh-count", page); if (c) c.textContent = `${on}/${all.length} хичээл сонгосон`;
    // Сонгосон хичээлүүдийн файл таны санд багтах эсэх.
    const sel = new Set(picked()), bytes = rows.filter((r) => sel.has(r.id)).reduce((s, r) => s + (r.bytes || 0), 0);
    const st = d.storage, free = st ? Math.max(0, st.quota - st.used) : Infinity, sz = $(".sh-size", page);
    if (sz) { sz.hidden = !bytes; sz.classList.toggle("is-over", bytes > free); sz.innerHTML = bytes ? `${ico(bytes > free ? "alert" : "files", 14)}≈ ${fmtSize(bytes)} файл${st ? ` · санд ${fmtSize(free)} сул` : ""}${bytes > free ? " — багтахгүй" : ""}` : ""; }
    $$("[data-fork],[data-add]", page).forEach((b) => { b.disabled = !on; });
  };
  page.addEventListener("change", (e) => {
    const t = e.target;
    if (t.matches("[data-all]")) boxes().forEach((b) => { b.checked = t.checked; });
    else if (t.matches("[data-sec-all]")) $$("[data-lid]", t.closest(".ol-sec")).forEach((b) => { b.checked = t.checked; });
    sync();
  });
  const save = (mode) => {
    const ids = picked(); if (!ids.length) return toast("Дор хаяж нэг хичээл сонгоно уу", true);
    const opts = { info: d, ...(x.lesson_id ? { lessonId: x.lesson_id } : ids.length === rows.length ? {} : { lessonIds: ids }) };
    saveSharedDialog(x, opts).then(() => { const m = $("#saveSharedModal"); if (m && mode) { const r = $(`input[name="dest"][value="${mode}"]`, m); if (r && !r.disabled) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); } } });
  };
  page.addEventListener("click", (e) => {
    const v = e.target.closest("[data-view]"); if (v) return viewSharedLesson(x, v.dataset.view);
    if (e.target.closest("[data-fork]")) return save("new");
    if (e.target.closest("[data-add]")) return save("existing");
  });
  sync();
}

async function courses() {
  const [all, sh] = await Promise.all([api("/api/me/courses?shared=1"), api("/api/me/shared").catch(() => ({ shares: [] }))]);
  const list = all.filter((c) => !c.shared), shared = all.filter((c) => c.shared), incoming = (sh.shares || []).filter((x) => x.mode === "view");
  searchCourses = list;
  const card = (c) => `<div class="group-wrap">
      <a class="group" href="#course=${esc(c.id)}" style="--h:${hueOfName(c.title)}"><div class="group-art${c.cover && SG.coverKind(c.cover) !== "embed" ? " has-cv" : ""}">${SG.coverKind(c.cover) === "embed" ? "" : SG.coverHTML(c.cover, true)}<span class="chip">${c.published ? "Нийтлэгдсэн" : "Ноорог"}</span><b>${esc(c.title.trim()[0] || "?")}</b></div>
      <div class="group-body"><strong>${esc(c.title)}</strong>${c.shared ? `<small class="g-org">${ico("users", 14)}${esc(c.org?.display_name || "Хамтрагч")}</small>` : ""}<small>${ico("book", 14)}${c.lesson_count} хичээл · ${c.free_lesson_count} үнэгүй</small><small>${ico("eye", 14)}${c.views || 0} үзэлт · ${money(c.price) === "Үнэгүй" ? "Хичээлээр" : money(c.price)}</small>
      ${teachersLine(c.teacher_list)}<span class="btn btn-glass btn-sm" style="margin-top:6px">${c.shared ? "Хичээл оруулах" : "Удирдах"}</span></div></a>
      ${c.shared ? "" : `<button type="button" class="group-del" data-del-course="${esc(c.id)}" data-title="${esc(c.title)}" title="Сургалт устгах" aria-label="«${esc(c.title)}» сургалтыг устгах">${ico("trash", 17)}</button>`}</div>`;
  const newCard = list.length ? "" : `<button class="group group-new" id="newCourse2">${ico("plus", 26)}<strong>Анхны сургалтаа үүсгэх</strong></button>`;
  // Байгууллага: мэргэжлийн хөтөлбөр бүрээр бүлэглэнэ (хөтөлбөргүйг сүүлд).
  let ownHTML = `<div class="group-grid gp-grid">${list.map(card).join("")}${newCard}</div>`;
  if (me.org && me.org.programs.length && list.length) {
    const known = new Set(me.org.programs.map((p) => p.id));
    const groups = [...me.org.programs.map((p) => ({ p, items: list.filter((c) => c.program_id === p.id) })), { p: null, items: list.filter((c) => !known.has(c.program_id)) }].filter((g) => g.items.length);
    ownHTML = groups.map((g) => `<section class="gp-prog"><h2>${g.p ? esc(g.p.name) : "Хөтөлбөргүй сургалтууд"}<small>${g.items.length} сургалт</small></h2>${g.p?.description ? `<p class="muted small">${esc(g.p.description)}</p>` : ""}
      <div class="group-grid gp-grid">${g.items.map(card).join("")}</div></section>`).join("");
  }
  main.innerHTML = `<div class="gp-list-head"><div><h1>${me.org ? "Сургалтууд" : "Миний сургалтууд"}</h1><p class="muted">${list.length} сургалт · ${list.filter((c) => c.published).length} нийтлэгдсэн${me.org ? ` · ${me.org.programs.length} мэргэжлийн хөтөлбөр` : ""}${shared.length ? ` · байгууллагын ${shared.length}` : ""}</p></div>
      <div class="gp-list-acts">${me.org ? `<button class="btn btn-glass" id="orgPrograms">${ico("school", 18)}Мэргэжлийн хөтөлбөр</button>` : ""}<button class="btn btn-gold" id="newCourse">${ico("plus", 18)}Шинэ сургалт үүсгэх</button></div></div>
    <div class="gp-courses">${ownHTML}
    ${shared.length ? `<section class="gp-prog gp-shared-list"><h2>${ico("users", 18)}Надтай хамт хөгжүүлж буй сургалтууд<small>${shared.length}</small></h2>
      <p class="muted small">Эдгээр сургалтын эзэмшигч (багш эсвэл байгууллага) танд «хамт хөгжүүлэх» эрх өгсөн тул та хичээл оруулж, зохион байгуулах боломжтой. Үнэ, нийтлэх тохиргоо, орлогыг эзэмшигч удирдана. Сургалт таны профайл дээр харагдахгүй ч байгууллагын хуудсанд таны нэр багшаар гарна.</p>
      <div class="group-grid gp-grid">${shared.map(card).join("")}</div></section>` : ""}
    ${incoming.length ? `<section class="gp-prog gp-shared-list" id="sharedIn"><h2>${ico("link", 18)}Надад хуваалцсан<small>${incoming.length}</small></h2>
      <p class="muted small">Бусад багшийн танд «харах, хадгалах» эрхтэйгээр хуваалцсан сургалт, хичээлүүд. Сургалтыг нээж хичээлүүдийг нь хараад <b>өөрийн сургалт болгон</b> хуулж авна — дараа нь дараалал, бүлэг, агуулгыг нь өөрөө зохион байгуулна (эх сургалт өөрчлөгдөхгүй, файлууд таны сан руу хуулагдана).</p>
      <ul class="share-rows share-in">${incoming.map(sharedRowHTML).join("")}</ul></section>` : ""}</div>
    <div class="modal" id="courseModal"><div class="modal-card"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>
      <h3 class="h3">Шинэ сургалт үүсгэх</h3><form class="form" id="courseForm">${courseFormHTML()}<p class="form-error" role="alert"></p>
      <div class="hero-cta" style="margin:0;justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Болих</button><button class="btn btn-gold">Үүсгэх</button></div></form></div></div>`;
  // Хуваалцсан хичээл: «Харах» — урьдчилан харах цонх, «Хадгалах» / «Өөрийн болгох» — хадгалах цонх. Сургалтыг
  // нээвэл (#shared=<id>) хичээлүүд нь бүтэн хуудсаар харагдана (sharedCourse).
  $("#sharedIn")?.addEventListener("click", (e) => {
    const v = e.target.closest("[data-shared-view]"), sv = e.target.closest("[data-shared-save]"); if (!v && !sv) return;
    const x = incoming.find((y) => y.id === (v || sv).dataset[v ? "sharedView" : "sharedSave"]); if (!x) return;
    if (v) viewSharedLesson(x, x.lesson_id); else saveSharedDialog(x, { lessonId: x.lesson_id || "" });
  });
  const f = $("#courseForm"), open = () => { SG.openModal($("#courseModal")); f.title.focus(); };
  $("#newCourse").onclick = open; if ($("#newCourse2")) $("#newCourse2").onclick = open;
  if ($("#orgPrograms")) $("#orgPrograms").onclick = () => orgProgramsModal(courses);
  try { if (sessionStorage.getItem("sg_new_course")) { sessionStorage.removeItem("sg_new_course"); open(); } } catch {}
  f.onsubmit = async (e) => {
    e.preventDefault();
    try { const c = await api("/api/courses", { method: "POST", body: courseBody(f) }); toast("Сургалт үүслээ ✓"); location.hash = "course=" + c.id; }
    catch (err) { $(".form-error", f).textContent = err.message; }
  };
  // Сургалт устгах: баталгаажуулах цонх. Суралцагчтай сургалтыг сервер устгахгүй (ноорог болгож нуухыг зөвлөнө).
  $(".gp-courses").addEventListener("click", (e) => {
    const b = e.target.closest("[data-del-course]"); if (!b) return;
    e.preventDefault();
    const id = b.dataset.delCourse, title = b.dataset.title;
    document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="delCourseModal"><div class="modal-card" style="width:min(460px,100%)"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>
      <h3 class="h3">${ico("trash", 18)} Сургалтыг устгах уу?</h3>
      <p><b>«${esc(title)}»</b> сургалтыг устгахад <b>доторх бүх зүйл хамт устана</b> — буцааж сэргээх боломжгүй:</p>
      <ul class="del-list"><li>бүх хичээл, шалгалт, даалгавар (асуулт, рубрик, тохиргоотой нь)</li><li>суралцагчдын явц, шалгалт/даалгаврын хариу, дүн, тэмдэглэл</li><li>хэлэлцүүлэг, сэтгэгдэл, лайк, самбар, үүлэн үг</li><li>зөвхөн энэ сургалтад ашигласан файлууд (видео, зураг, баримт)</li><li>хуваалцалт, бүлэг чат, товлосон шууд хичээл</li></ul>
      <p class="muted small" id="delStat">Тоолж байна…</p>
      <p class="muted small">Суралцагч элссэн эсвэл хичээл худалдаж авсан сургалтыг устгах боломжгүй — энэ тохиолдолд «Тохиргоо» хэсгээс ноорог болгож нууна уу.</p>
      <p class="form-error" role="alert"></p>
      <div class="hero-cta" style="margin:0;justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Болих</button><button type="button" class="btn btn-danger" data-confirm-del>${ico("trash", 16)}Устгах</button></div></div></div>`);
    const m = $("#delCourseModal"); SG.openModal(m);
    api(`/api/me/courses/${id}`).then((d) => { const ls = d.lessons || [], ex = ls.filter((l) => l.exam).length, as = ls.filter((l) => l.assignment).length, bl = ls.reduce((n, l) => n + (l.blocks?.length || 0), 0);
      $("#delStat", m).innerHTML = `Устах зүйл: <b>${ls.length}</b> хичээл (${ex} шалгалт, ${as} даалгавар), <b>${bl}</b> агуулгын хэсэг. Хичээлээ өөр сургалтад ашиглах бол эхлээд «Хуваалцах» товчоор хамтрагчдаа хадгалуулна уу.`; }).catch(() => { $("#delStat", m).textContent = ""; });
    const close = () => { SG.closeModal(m); setTimeout(() => m.remove(), 300); };
    m.addEventListener("click", async (ev) => {
      if (ev.target === m || ev.target.closest("[data-close]")) return close();
      const ok = ev.target.closest("[data-confirm-del]"); if (!ok) return;
      ok.disabled = true;
      try { await api(`/api/courses/${id}`, { method: "DELETE" }); close(); toast("Сургалт устгагдлаа"); courses(); }
      catch (x) { $(".form-error", m).textContent = x.message; ok.disabled = false; }
    });
  });
}

// Байгууллага: мэргэжлийн хөтөлбөрүүд (нэр, тайлбар, дараалал). Хассан хөтөлбөрийн сургалтууд «хөтөлбөргүй» болно.
function orgProgramsModal(after) {
  const row = (p = {}) => `<div class="prog-row" data-id="${esc(p.id || "")}">
      <div class="prog-fields"><input class="input" name="pname" maxlength="120" required value="${esc(p.name || "")}" placeholder="Хөтөлбөрийн нэр (ж: Програм хангамжийн инженер)" aria-label="Хөтөлбөрийн нэр">
      <input class="input" name="pdesc" maxlength="1000" value="${esc(p.description || "")}" placeholder="Товч тайлбар — заавал биш (ж: 4 жил, бакалавр)" aria-label="Тайлбар"></div>
      <span class="prog-acts"><button type="button" class="icon-btn" data-prog-up aria-label="Дээш" title="Дээш">↑</button><button type="button" class="icon-btn" data-prog-del aria-label="Хасах" title="Хасах">${ico("x", 15)}</button></span></div>`;
  document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="progModal"><div class="modal-card" style="width:min(640px,100%)"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>
    <h3 class="h3">${ico("school", 18)} Мэргэжлийн хөтөлбөр</h3>
    <p class="muted small">Сургалтуудаа мэргэжил, хөтөлбөрөөр ангилна — байгууллагын профайл дээр хөтөлбөр бүрийн доор түүний сургалтууд, сургалт бүрд заадаг багш нь харагдана.</p>
    <form class="form" id="progForm"><div class="prog-list">${me.org.programs.map(row).join("") || row()}</div>
      <button type="button" class="btn btn-glass btn-sm" data-prog-add>${ico("plus", 15)}Хөтөлбөр нэмэх</button>
      <p class="form-error" role="alert"></p>
      <div class="hero-cta" style="margin:0;justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Болих</button><button class="btn btn-gold">Хадгалах</button></div></form></div></div>`);
  const m = $("#progModal"), f = $("#progForm", m), listEl = $(".prog-list", m);
  const close = () => { SG.closeModal(m); setTimeout(() => m.remove(), 300); };
  SG.openModal(m); $("input", listEl)?.focus();
  m.addEventListener("click", (e) => {
    if (e.target === m || e.target.closest("[data-close]")) return close();
    if (e.target.closest("[data-prog-add]")) { listEl.insertAdjacentHTML("beforeend", row()); $(".prog-row:last-child input", listEl).focus(); return; }
    const r = e.target.closest(".prog-row"); if (!r) return;
    if (e.target.closest("[data-prog-del]")) r.remove();
    if (e.target.closest("[data-prog-up]") && r.previousElementSibling) r.previousElementSibling.before(r);
  });
  f.onsubmit = async (e) => {
    e.preventDefault();
    const programs = $$(".prog-row", listEl).map((r) => ({ id: r.dataset.id, name: $("[name=pname]", r).value.trim(), description: $("[name=pdesc]", r).value.trim() })).filter((p) => p.name);
    try { const o = await api("/api/me/org/programs", { method: "PUT", body: { programs } }); me.org = { ...me.org, ...o }; close(); toast("Хөтөлбөр хадгалагдлаа ✓"); after?.(); }
    catch (x) { $(".form-error", f).textContent = x.message; }
  };
}

// Байгууллага: сургалтад багш холбох (@нэр, имэйл эсвэл профайлын холбоосоор), салгах.
function courseTeachersModal(c, list, onChange) {
  const item = (t) => `<div class="item"><a class="avatar avatar-sm" href="/t/${esc(t.username)}" target="_blank" rel="noopener" style="--h:${hueOfName(t.username)}">${t.avatar_url ? `<img src="${esc(t.avatar_url)}" alt="">` : esc(initialsOf(t.display_name))}</a>
      <span class="grow"><strong>${esc(t.display_name)}</strong><small class="muted">@${esc(t.username)}${t.headline ? " · " + esc(t.headline) : ""}</small></span>
      <button type="button" class="btn btn-ghost btn-sm" data-unlink="${esc(t.id)}">Салгах</button></div>`;
  document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="ctModal"><div class="modal-card" style="width:min(560px,100%)"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>
    <h3 class="h3">${ico("users", 18)} Заадаг багш нар</h3>
    <p class="muted small">Холбосон багш энэ сургалтад хичээл оруулж, суралцагчдын ажлыг дүгнэж, зохион байгуулна. Үнэ, нийтлэх, устгах эрх болон орлого танд үлдэнэ. Сургалт багшийн профайлд гарахгүй; харин таны хуудсанд багшийн нэр түүний профайлын холбоостой харагдана.</p>
    <form class="ct-add" id="ctForm"><input class="input" name="who" required placeholder="Багшийн @нэр, имэйл эсвэл профайлын холбоос" aria-label="Багш" autocomplete="off" spellcheck="false"><button class="btn btn-gold">${ico("plus", 16)}Холбох</button></form>
    <p class="form-error" role="alert"></p>
    <div class="items ct-list"></div></div></div>`);
  const m = $("#ctModal"), f = $("#ctForm", m), err = $(".form-error", m), box = $(".ct-list", m);
  const draw = () => { box.innerHTML = list.map(item).join("") || `<p class="muted small" style="margin:0">Одоогоор багш холбоогүй байна.</p>`; };
  const close = () => { SG.closeModal(m); setTimeout(() => m.remove(), 300); };
  draw(); SG.openModal(m); f.who.focus();
  f.onsubmit = async (e) => {
    e.preventDefault(); err.textContent = "";
    try { const r = await api(`/api/courses/${c.id}/teachers`, { method: "POST", body: { who: f.who.value.trim() } }); list = r.teacher_list; f.who.value = ""; draw(); onChange(list); toast("Багш холбогдлоо ✓ — мэдэгдэл очлоо"); }
    catch (x) { err.textContent = x.message; }
  };
  m.addEventListener("click", async (e) => {
    if (e.target === m || e.target.closest("[data-close]")) return close();
    const b = e.target.closest("[data-unlink]"); if (!b) return;
    const t = list.find((x) => x.id === b.dataset.unlink);
    if (!confirm(`${t?.display_name || "Багш"}-ийг энэ сургалтаас салгах уу? Оруулсан хичээлүүд нь сургалтад үлдэнэ.`)) return;
    b.disabled = true;
    try { const r = await api(`/api/courses/${c.id}/teachers/${b.dataset.unlink}`, { method: "DELETE" }); list = r.teacher_list; draw(); onChange(list); toast("Салгалаа"); }
    catch (x) { toast(x.message, true); b.disabled = false; }
  });
}

let library = null;
async function loadLibrary() { library = await api("/api/me/files" + (filesCourse ? "?course=" + encodeURIComponent(filesCourse) : "")); return library; }

/* ---------- Хичээлийн блок засварлагч: текст, гарчиг, зураг, дуу, видео, файл, асуулт ---------- */
const BE = {
  text: ["text", "Текст"], heading: ["heading", "Гарчиг"], image: ["image", "Зураг"], audio: ["mic", "Дуу"],
  video: ["live", "Видео"], file: ["clip", "Файл"], quiz: ["quiz", "Асуулт"], cloud: ["cloud", "Үүлэн үг"], board: ["board", "Цагаан самбар"], lab: ["flask", "Лаборатори"], embed: ["link", "HTML embed"],
};
// Төрөл тус бүрийн хэмжээний хязгаар (MB). Зургийг сервер WebP болгож 1000px хүртэл багасгана.
const BE_LIMIT = { image: 20, audio: 100, video: 2048, file: 200 };
const BE_ACCEPT = { image: "image/png,image/jpeg,image/webp,image/gif", audio: "audio/*,.mp3,.m4a,.wav,.webm", video: "video/*,.mp4,.webm,.mov,.m4v", file: ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.odt,.odp,.rtf,.txt,.zip,.epub" };
const beId = () => Math.random().toString(36).slice(2, 10).padEnd(6, "0");
const stripQ = (u) => (u && u.startsWith("/files/") ? u.split("?")[0] : u || "");
const typeOfFile = (f) => /^image\//.test(f.type) ? "image" : /^audio\//.test(f.type) ? "audio" : /^video\//.test(f.type) ? "video" : "file";
const typeOfURL = (u) => { const e = SG.extOf(u); return /youtu\.?be|vimeo/.test(u) || [".mp4", ".webm", ".mov", ".m4v"].includes(e) ? "video" : [".mp3", ".m4a", ".wav"].includes(e) ? "audio" : [".webp", ".jpg", ".jpeg", ".png", ".gif"].includes(e) ? "image" : "file"; };

// Хуучин хичээл (content + video_url) → блокууд.
function lessonBlocks(l) {
  if (l?.blocks?.length) return l.blocks;
  const out = [];
  if (l?.video_url) out.push({ id: beId(), type: typeOfURL(stripQ(l.video_url)), url: l.video_url, name: stripQ(l.video_url).startsWith("/files/") ? decodeURIComponent(stripQ(l.video_url).split("/").pop().replace(/^[0-9a-f]{16}__/, "")) : "Видео холбоос" });
  if (l?.content) out.push({ id: beId(), type: "text", text: l.content });
  return out.length ? out : [{ id: beId(), type: "text", text: "" }];
}

const QKINDS = [["single", "◉ Нэг сонголт"], ["multi", "☑ Олон сонголт"], ["text", "✎ Бичгээр"], ["match", "⇄ Харгалзуулах"], ["image", "🎯 Зураг дээр заах"], ["order", "⇅ Дараалалд оруулах"], ["fill", "▭ Хоосон зай нөхөх"], ["group", "▦ Ангилах"]];
// Видеон доторх асуулт (нэг сонголттой): цаг (м:сс), асуулт, 2-4 хариулт. Өөр төрлийн (API-аар оруулсан) асуултыг хөндөхгүй хадгална.
const cueTime = (s) => `${Math.floor((+s || 0) / 60)}:${String(Math.floor((+s || 0) % 60)).padStart(2, "0")}`;
const cueSec = (v) => { const p = String(v || "").trim().split(":").map((x) => parseInt(x, 10) || 0); return Math.max(0, p.length > 2 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length > 1 ? p[0] * 60 + p[1] : p[0]); };
function cueHTML(cu) {
  const q = cu.quiz || {}, kind = q.kind || (q.multi ? "multi" : "single"), id = cu.id || beId();
  if (kind !== "single") return `<div class="be-cue" data-id="${esc(id)}" data-raw="${esc(JSON.stringify(q))}"><div class="be-cue-top"><input class="be-cue-at" value="${cueTime(cu.at)}" maxlength="8" aria-label="Цаг (м:сс)"><span class="muted small" style="flex:1">${esc(q.question || "")} — өөр төрлийн асуулт, хэвээр хадгалагдана</span><button type="button" class="icon-btn" data-cue-del aria-label="Асуултыг хасах">${ico("x", 14)}</button></div></div>`;
  const opts = [...(q.options || [])]; while (opts.length < 4) opts.push("");
  const ok = (q.correct || [0])[0] || 0;
  return `<div class="be-cue" data-id="${esc(id)}"><div class="be-cue-top"><input class="be-cue-at" value="${cueTime(cu.at)}" maxlength="8" placeholder="1:30" title="Видео зогсох цаг (м:сс)" aria-label="Цаг (м:сс)"><input class="be-cue-q" maxlength="1000" placeholder="Асуулт — видео энэ цагт зогсож асууна" value="${esc(q.question || "")}"><button type="button" class="icon-btn" data-cue-del aria-label="Асуултыг хасах">${ico("x", 14)}</button></div>
    <div class="be-cue-opts">${opts.slice(0, 4).map((o, i) => `<label class="be-opt"><input type="radio" name="cue-${esc(id)}" ${i === ok ? "checked" : ""} title="Зөв хариулт" aria-label="Зөв хариулт"><input class="be-cue-o" maxlength="300" placeholder="Хариулт ${i + 1}${i > 1 ? " (заавал биш)" : ""}" value="${esc(o)}"></label>`).join("")}</div>
    <input class="be-cue-ex" maxlength="1000" placeholder="Тайлбар (заавал биш) — хариулсны дараа харагдана" value="${esc(q.explain || "")}"></div>`;
}
const cuesHTML = (b) => `<div class="be-cues"><div class="be-cue-list">${(b.cues || []).map(cueHTML).join("")}</div><div class="be-qfoot"><button type="button" class="btn btn-glass btn-sm" data-cue-add>${ico("plus", 15)}Видеон дотор асуулт нэмэх</button><span class="muted small">Видео заасан цагт зогсож асуулт асууна; суралцагч хариулсны дараа үргэлжилнэ.</span></div></div>`;
// Салаалсан хичээл: хэсгийг өмнөх асуултад зөв/буруу хариулсан суралцагчид л харуулах нөхцөл (сонголтыг mountBlockEditor бөглөнө).
const condHTML = (b) => `<div class="be-cond"><label class="muted small">Харуулах нөхцөл <select class="be-if" data-v="${esc(b.show_if?.block || "")}" aria-label="Аль асуултаас хамаарах"><option value="">Үргэлж харагдана</option>${b.show_if?.block ? `<option value="${esc(b.show_if.block)}" selected>сонгосон асуулт</option>` : ""}</select></label><select class="be-if-when" aria-label="Нөхцөл" ${b.show_if?.block ? "" : "hidden"}><option value="wrong" ${b.show_if?.when === "right" ? "" : "selected"}>-д буруу хариулсан бол (нэмэлт тайлбар)</option><option value="right" ${b.show_if?.when === "right" ? "selected" : ""}>-д зөв хариулсан бол (гүнзгийрүүлэх)</option></select></div>`;
function quizBodyHTML(kind, id, q) {
  if (kind === "single" || kind === "multi") {
    const opts = q.options?.length ? q.options : ["", ""];
    return `<div class="be-opts">${opts.map((o, i) => beOptHTML(id, kind === "multi", o, (q.correct || []).includes(i))).join("")}</div>
      <div class="be-qfoot"><button type="button" class="btn btn-glass btn-sm" data-opt-add>${ico("plus", 15)}Хариулт нэмэх</button><span class="muted small">Зөв хариулт(ууд)-ын өмнөх тэмдгийг сонгоно уу.</span></div>`;
  }
  if (kind === "text") {
    const ans = q.answers?.length ? q.answers : [""];
    return `<div class="be-answers">${ans.map((a) => `<div class="be-opt"><span class="be-ok">✓</span><input class="be-ans" maxlength="200" placeholder="Зөвд тооцох хариулт" value="${esc(a)}"><button type="button" class="icon-btn" data-row-del aria-label="Хасах">${ico("x", 14)}</button></div>`).join("")}</div>
      <div class="be-qfoot"><button type="button" class="btn btn-glass btn-sm" data-ans-add>${ico("plus", 15)}Өөр хувилбар нэмэх</button><span class="muted small">Том, жижиг үсэг, илүү зай, цэг таслалыг харгалзахгүй.</span></div>`;
  }
  if (kind === "match") {
    const L = q.left?.length ? q.left : ["", ""], R = q.right?.length ? q.right : ["", ""];
    return `<div class="be-pairs">${L.map((l, i) => pairHTML(l, R[i] || "")).join("")}</div>
      <div class="be-qfoot"><button type="button" class="btn btn-glass btn-sm" data-pair-add>${ico("plus", 15)}Хос нэмэх</button><span class="muted small">Зүүн талын үгийг зөв хостой нь нэг мөрөнд бичнэ үү — суралцагчид баруун тал нь холилдсон дарааллаар харагдана.</span></div>`;
  }
  if (kind === "order") {
    const ans = q.options?.length ? q.options : ["", ""];
    return `<div class="be-answers">${ans.map((a, i) => `<div class="be-opt"><span class="be-ok">${i + 1}</span><input class="be-ans" maxlength="300" placeholder="Дарааллын зүйл" value="${esc(a)}"><button type="button" class="icon-btn" data-row-del aria-label="Хасах">${ico("x", 14)}</button></div>`).join("")}</div>
      <div class="be-qfoot"><button type="button" class="btn btn-glass btn-sm" data-ans-add>${ico("plus", 15)}Зүйл нэмэх</button><span class="muted small">Зөв дарааллаар нь дээрээс доош бичнэ үү (2-8) — суралцагчид холилдож харагдана.</span></div>`;
  }
  if (kind === "fill") return `<p class="muted small" style="margin:0">Нөхөх үгээ асуулт дотроо [[давхар дөрвөлжин хаалтанд]] бичнэ үү. Жишээ: «Монголын нийслэл [[Улаанбаатар|УБ]] хот». | тэмдгээр өөр зөв хувилбар нэмнэ; суралцагчид хаалтны оронд хоосон зай харагдана.</p>`;
  if (kind === "group") {
    const has = q.kind === "group" && q.options?.length, L = has ? q.options : ["", ""], R = L.map((_, i) => (has ? q.left?.[q.correct?.[i]] || "" : ""));
    return `<div class="be-pairs">${L.map((l, i) => pairHTML(l, R[i], "Зүйл (ж: алим)", "Ангилал (ж: Жимс)")).join("")}</div>
      <div class="be-qfoot"><button type="button" class="btn btn-glass btn-sm" data-pair-add>${ico("plus", 15)}Зүйл нэмэх</button><span class="muted small">Зүйл бүрийн баруун талд ангиллыг нь бичнэ үү (2-4 ангилал, ижил нэрээр) — суралцагч зүйл бүрийг ангилалд нь оруулна.</span></div>`;
  }
  return `<label class="be-radius">Зөв хэсгийн хэмжээ<input type="range" class="be-r" min="2" max="40" value="${q.spot?.r || 8}"></label>
    <p class="muted small" style="margin:0">Дээрх зураг дээр зөв хариултын хэсгийг дарж тэмдэглэнэ үү.</p>`;
}
const pairHTML = (l, r, pl = "Зүүн (ж: Япон)", pr = "Баруун (ж: Токио)") => `<div class="be-opt be-pair"><input class="be-l" maxlength="200" placeholder="${pl}" value="${esc(l)}"><span>⇄</span><input class="be-rr" maxlength="200" placeholder="${pr}" value="${esc(r)}"><button type="button" class="icon-btn" data-row-del aria-label="Хасах">${ico("x", 14)}</button></div>`;
function qimgHTML(kind, url, spot) {
  if (!url) return `<button type="button" class="btn btn-glass btn-sm" data-qimg>${ico("image", 15)}${kind === "image" ? "Зураг оруулах (заавал)" : "Асуултад зураг нэмэх"}</button><div class="progress" hidden><i></i></div>`;
  const r = spot?.r || 8;
  return `<div class="be-spotwrap ${kind === "image" ? "pick" : ""}"><img src="${esc(url)}" alt="" draggable="false">${kind === "image" && spot?.x != null && spot?.x !== "" ? `<i class="be-spot" style="left:${spot.x}%;top:${spot.y}%;width:${r * 2}%;height:${r * 2}%"></i>` : ""}</div>
    <div class="be-media-tools"><span class="muted small">${kind === "image" ? "Зураг дээр дарж зөв хэсгийг заана уу" : "Асуултын зураг"}</span><span><button type="button" class="btn btn-glass btn-sm" data-qimg>Солих</button> <button type="button" class="btn btn-ghost btn-sm" data-qimg-del>Хасах</button></span></div>`;
}
/* ---------- Текстийн хэсэг: Word шиг засварлагч (өнгө, хэмжээ, хүснэгт, текст доторх зураг) ---------- */
Object.assign(ICON, {
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  "al-left": '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>', "al-center": '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
  "al-right": '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>', "al-just": '<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>',
  ul: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/>',
  ol: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="M4 4.5 5.5 4v4.5M3.8 13.2c.3-.8 2.4-.9 2.2.5-.1.7-2.2 2.1-2.2 2.8H6"/>',
  indent: '<path d="M4 5h16M11 10h9M11 14h9M4 19h16M4 9.5 7 12l-3 2.5"/>', outdent: '<path d="M4 5h16M11 10h9M11 14h9M4 19h16M7 9.5 4 12l3 2.5"/>',
  table: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 9.5v10M15 9.5v10"/>',
  spacing: '<path d="M11 6h9M11 12h9M11 18h9"/><path d="M5 4v16M3 6.5 5 4l2 2.5M3 17.5 5 20l2-2.5"/>',
  hr: '<path d="M3 12h18"/><path d="M8 7h8M8 17h8" opacity=".45"/>', eraser: '<path d="m7 21-4-4L14 6l6 6-8 9H7z"/><path d="M10 10l6 6M7 21h14"/>',
  sigma: '<path d="M17.5 6.5V4.5h-11l6.5 7.5-6.5 7.5h11v-2"/>',
  xls: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="m9.5 12 5 5M14.5 12l-5 5"/>',
  dna: '<path d="M7 2c0 5 10 5 10 10S7 17 7 22"/><path d="M17 2c0 5-10 5-10 10s10 5 10 10"/><path d="M8.6 5h6.8M10 8.5h4M10 15.5h4M8.6 19h6.8"/>',
});
const RT_FORE = ["#111827", "#6b7280", "#dc2626", "#ea580c", "#ca8a04", "#16a34a", "#0d9488", "#0891b2", "#1f3c8f", "#7c3aed", "#db2777", "#92400e"];
const RT_BACK = ["#fff1a8", "#fde68a", "#fecaca", "#fed7aa", "#bbf7d0", "#99f6e4", "#bae6fd", "#c7d2fe", "#e9d5ff", "#fbcfe8", "#e5e7eb", "#f3f4f6"];
const rtBtn = (cmd, icn, title, inner) => `<button type="button" data-cmd="${cmd}" title="${title}" aria-label="${title}">${inner || ico(icn, 17)}</button>`;
/* Томьёо (LaTeX): хадгалах хэлбэр нь яг <span class="rt-math">TeX</span> эсвэл <span class="rt-math rt-math-d">TeX</span>
   (сервер, гар утасны апп энэ гэрээгээр уншина). Засварлагч дотор томьёо нь засагдахгүй «атом»:
   <span class="rt-eq[ rt-eq-d]" contenteditable="false" data-tex="TeX">KaTeX</span> — хадгалахдаа буцааж span болгоно. */
const EQ_MAX = 4000; // нэг томьёоны TeX-ийн дээд урт
// Бүтцийн загварууд (Word-ийн «Томьёо» таб шиг): [түлхүүр, нэр, товчны TeX дүрс, KaTeX-гүй үеийн дүрс, хувилбарууд [TeX, тайлбар]]
const EQ_TPL = [
  ["frac", "Бутархай", "\\frac{a}{b}", "a⁄b", [["\\frac{a}{b}", "Бутархай"], ["\\dfrac{a}{b}", "Том бутархай"], ["a/b", "Налуу бутархай"], ["\\binom{n}{k}", "Хослол"]]],
  ["script", "Индекс", "x^{2}", "x²", [["x^{2}", "Зэрэг (дээд индекс)"], ["x_{i}", "Доод индекс"], ["x_{i}^{2}", "Доод ба дээд индекс"], ["e^{x}", "Илтгэгч"], ["{}^{14}_{6}C", "Изотоп"]]],
  ["root", "Язгуур", "\\sqrt{x}", "√x", [["\\sqrt{x}", "Квадрат язгуур"], ["\\sqrt[3]{x}", "Куб язгуур"], ["\\sqrt[n]{x}", "n зэргийн язгуур"], ["\\frac{-b \\pm \\sqrt{b^{2}-4ac}}{2a}", "Квадрат тэгшитгэлийн шийд"]]],
  ["int", "Интеграл", "\\int_{a}^{b}", "∫", [["\\int f(x)\\,dx", "Тодорхойгүй интеграл"], ["\\int_{a}^{b} f(x)\\,dx", "Тодорхой интеграл"], ["\\iint_{D} f(x,y)\\,dA", "Давхар интеграл"], ["\\oint_{C} \\vec{F}\\cdot d\\vec{r}", "Хүрээгээр авсан интеграл"]]],
  ["sum", "Нийлбэр", "\\sum", "Σ", [["\\sum_{i=1}^{n} a_{i}", "Нийлбэр"], ["\\prod_{i=1}^{n} a_{i}", "Үржвэр"], ["\\bigcup_{i=1}^{n} A_{i}", "Нэгдэл"], ["\\bigcap_{i=1}^{n} A_{i}", "Огтлолцол"]]],
  ["brk", "Хаалт", "\\left(x\\right)", "(x)", [["\\left( x \\right)", "Дугуй хаалт"], ["\\left[ x \\right]", "Дөрвөлжин хаалт"], ["\\left\\{ x \\right\\}", "Их хаалт"], ["\\left| x \\right|", "Модуль"], ["\\left\\| x \\right\\|", "Норм"], ["\\langle x \\rangle", "Өнцөг хаалт"]]],
  ["fn", "Функц", "\\sin\\theta", "sin", [["\\sin x", "Синус"], ["\\cos x", "Косинус"], ["\\tan x", "Тангенс"], ["\\cot x", "Котангенс"], ["\\log_{a} x", "Логарифм"], ["\\ln x", "Натурал логарифм"], ["\\lim_{x \\to 0}", "Хязгаар"], ["\\lim_{n \\to \\infty}", "Хязгаар (∞)"]]],
  ["acc", "Вектор", "\\vec{a}", "a⃗", [["\\vec{a}", "Вектор"], ["\\overrightarrow{AB}", "Вектор AB"], ["\\hat{a}", "Малгай"], ["\\bar{x}", "Дундаж (зураас)"], ["\\overline{AB}", "Хэрчим"], ["\\dot{x}", "Цэг"], ["\\tilde{a}", "Долгион"]]],
  ["mat", "Матриц", "\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}", "[⋮]", [["\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}", "2×2 матриц"], ["\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}", "Дөрвөлжин хаалттай"], ["\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}", "Тодорхойлогч"], ["\\begin{pmatrix} a_{11} & a_{12} & a_{13} \\\\ a_{21} & a_{22} & a_{23} \\\\ a_{31} & a_{32} & a_{33} \\end{pmatrix}", "3×3 матриц"]]],
  ["cases", "Систем", "\\begin{cases}a\\\\b\\end{cases}", "{", [["\\begin{cases} x, & x \\ge 0 \\\\ -x, & x < 0 \\end{cases}", "Хэсэгчилсэн функц"], ["\\begin{cases} a_{1}x + b_{1}y = c_{1} \\\\ a_{2}x + b_{2}y = c_{2} \\end{cases}", "Тэгшитгэлийн систем"]]],
];
// Хичээлийн бэлэн томьёо (Word-ийн «Equation» дахь бэлэн томьёо шиг): мөр бүр «нэр | TeX» (эхний | хүртэл нэр).
// Хими mhchem (\ce)-гүй — \mathrm{H_2O}, сум; гар утасны апп (flutter_math_fork) ч мөн зурдаг байх ёстой.
// [түлхүүр, нэр, товчны TeX дүрс (эсвэл null), KaTeX-гүй үеийн дүрс, томьёонууд [TeX, нэр]]
const eqList = (s) => s.trim().split("\n").map((l) => { const i = l.indexOf("|"); return [l.slice(i + 1).trim(), l.slice(0, i).trim()]; });
const EQ_SUBJ = [
  ["s-alg", "Алгебр", "x^2", "x²", eqList(String.raw`
Квадрат тэгшитгэл | ax^2 + bx + c = 0
Дискриминант | D = b^2 - 4ac
Квадрат тэгшитгэлийн шийд | x_{1,2} = \frac{-b \pm \sqrt{D}}{2a}
Виетийн теорем | x_1 + x_2 = -\frac{b}{a}, \quad x_1 x_2 = \frac{c}{a}
Нийлбэрийн квадрат | (a + b)^2 = a^2 + 2ab + b^2
Ялгаварын квадрат | (a - b)^2 = a^2 - 2ab + b^2
Квадратуудын ялгавар | a^2 - b^2 = (a - b)(a + b)
Нийлбэрийн куб | (a + b)^3 = a^3 + 3a^2 b + 3ab^2 + b^3
Зэргийн чанар | a^m \cdot a^n = a^{m+n}
Логарифмын чанар | \log_a (xy) = \log_a x + \log_a y
Логарифмын суурь солих | \log_a b = \frac{\log_c b}{\log_c a}
Арифметик прогресс | a_n = a_1 + (n - 1)d
Арифметик прогрессийн нийлбэр | S_n = \frac{(a_1 + a_n)\,n}{2}
Геометр прогресс | b_n = b_1 q^{n-1}
Геометр прогрессийн нийлбэр | S_n = \frac{b_1 (q^n - 1)}{q - 1}
Ньютоны бином | (a + b)^n = \sum_{k=0}^{n} \binom{n}{k} a^{n-k} b^{k}
Нийлмэл хүү | A = P\left(1 + \frac{r}{n}\right)^{nt}
Уламжлал | (x^n)' = n x^{n-1}
Ньютон–Лейбницийн томьёо | \int_a^b f(x)\,dx = F(b) - F(a)
Гайхамшигт хязгаар | \lim_{x \to 0} \frac{\sin x}{x} = 1
e тоо | \lim_{n \to \infty} \left(1 + \frac{1}{n}\right)^n = e`)],
  ["s-geo", "Геометр", "\\triangle", "△", eqList(String.raw`
Пифагорын теорем | a^2 + b^2 = c^2
Гурвалжны талбай | S = \frac{1}{2} a h_a
Гурвалжны талбай (синусаар) | S = \frac{1}{2} ab \sin\gamma
Героны томьёо | S = \sqrt{p(p - a)(p - b)(p - c)}
Тэгш өнцөгтийн талбай | S = ab
Трапецийн талбай | S = \frac{a + b}{2} \cdot h
Тойргийн урт | C = 2\pi r
Дугуйн талбай | S = \pi r^2
Кубын эзэлхүүн | V = a^3
Призмийн эзэлхүүн | V = S h
Пирамидын эзэлхүүн | V = \frac{1}{3} S h
Цилиндрийн эзэлхүүн | V = \pi r^2 h
Конусын эзэлхүүн | V = \frac{1}{3}\pi r^2 h
Бөмбөлгийн эзэлхүүн | V = \frac{4}{3}\pi r^3
Бөмбөрцгийн гадаргуу | S = 4\pi r^2
Косинусын теорем | c^2 = a^2 + b^2 - 2ab\cos\gamma
Синусын теорем | \frac{a}{\sin\alpha} = \frac{b}{\sin\beta} = \frac{c}{\sin\gamma} = 2R
Хоёр цэгийн хоорондох зай | d = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}
Шулууны тэгшитгэл | y = kx + b
Тойргийн тэгшитгэл | (x - a)^2 + (y - b)^2 = R^2`)],
  ["s-trig", "Тригонометр", "\\sin", "sin", eqList(String.raw`
Үндсэн адилтгал | \sin^2\alpha + \cos^2\alpha = 1
Тангенс | \tan\alpha = \frac{\sin\alpha}{\cos\alpha}
Котангенс | \cot\alpha = \frac{\cos\alpha}{\sin\alpha}
Тангенс ба котангенс | \tan\alpha \cdot \cot\alpha = 1
Тангенс ба косинус | 1 + \tan^2\alpha = \frac{1}{\cos^2\alpha}
Давхар өнцгийн синус | \sin 2\alpha = 2\sin\alpha\cos\alpha
Давхар өнцгийн косинус | \cos 2\alpha = \cos^2\alpha - \sin^2\alpha
Нийлбэрийн синус | \sin(\alpha \pm \beta) = \sin\alpha\cos\beta \pm \cos\alpha\sin\beta
Нийлбэрийн косинус | \cos(\alpha \pm \beta) = \cos\alpha\cos\beta \mp \sin\alpha\sin\beta
Нийлбэрийн тангенс | \tan(\alpha + \beta) = \frac{\tan\alpha + \tan\beta}{1 - \tan\alpha\tan\beta}
Хагас өнцгийн томьёо | \sin^2\frac{\alpha}{2} = \frac{1 - \cos\alpha}{2}
Синусын тэгшитгэл | \sin x = a \;\Rightarrow\; x = (-1)^n \arcsin a + \pi n
Косинусын тэгшитгэл | \cos x = a \;\Rightarrow\; x = \pm\arccos a + 2\pi n
Градус ба радиан | 180^\circ = \pi`)],
  ["s-stat", "Статистик", "\\bar{x}", "x̄", eqList(String.raw`
Арифметик дундаж | \bar{x} = \frac{1}{n}\sum_{i=1}^{n} x_i
Дисперс | D = \frac{1}{n}\sum_{i=1}^{n} (x_i - \bar{x})^2
Стандарт хазайлт | \sigma = \sqrt{\frac{1}{n}\sum_{i=1}^{n} (x_i - \bar{x})^2}
Магадлал | P(A) = \frac{m}{n}
Эсрэг үзэгдэл | P(\bar{A}) = 1 - P(A)
Магадлалын нэмэх дүрэм | P(A \cup B) = P(A) + P(B) - P(A \cap B)
Үл хамаарах үзэгдэл | P(A \cap B) = P(A) \cdot P(B)
Нөхцөлт магадлал | P(A \mid B) = \frac{P(A \cap B)}{P(B)}
Байесын томьёо | P(A \mid B) = \frac{P(B \mid A)\,P(A)}{P(B)}
Сэлгэмэл | P_n = n!
Байрлал | A_n^k = \frac{n!}{(n - k)!}
Хэсэглэл | C_n^k = \frac{n!}{k!\,(n - k)!}
Бернуллийн томьёо | P_n(k) = C_n^k\, p^k (1 - p)^{n-k}
Математик дундаж | M(X) = \sum_{i} x_i p_i`)],
  ["s-phys", "Физик", "\\vec{F}", "F⃗", eqList(String.raw`
Хурд | v = \frac{S}{t}
Хурдатгал | a = \frac{v - v_0}{t}
Жигд хувьсах хөдөлгөөний зам | S = v_0 t + \frac{a t^2}{2}
Хурд ба замын холбоо | v^2 - v_0^2 = 2aS
Ньютоны II хууль | \vec{F} = m\vec{a}
Бүх ертөнцийн таталцлын хууль | F = G\frac{m_1 m_2}{r^2}
Хүндийн хүч | F = mg
Гукийн хууль | F = -kx
Үрэлтийн хүч | F = \mu N
Импульс | \vec{p} = m\vec{v}
Механик ажил | A = F S \cos\alpha
Чадал | N = \frac{A}{t}
Кинетик энерги | E_k = \frac{m v^2}{2}
Потенциал энерги | E_p = mgh
Даралт | P = \frac{F}{S}
Шингэний даралт | P = \rho g h
Архимедын хүч | F_A = \rho g V
Нягт | \rho = \frac{m}{V}
Дулааны тоо хэмжээ | Q = cm(t_2 - t_1)
Идеал хийн төлөвийн тэгшитгэл | pV = \frac{m}{M} RT
Омын хууль | I = \frac{U}{R}
Цахилгаан чадал | P = UI
Жоуль–Ленцийн хууль | Q = I^2 R t
Кулоны хууль | F = k\frac{q_1 q_2}{r^2}
Долгионы урт | \lambda = vT = \frac{v}{\nu}
Фотоны энерги | E = h\nu
Эйнштейний томьёо | E = mc^2
Математик дүүжингийн үе | T = 2\pi\sqrt{\frac{l}{g}}
Пүршин дүүжингийн үе | T = 2\pi\sqrt{\frac{m}{k}}
Нимгэн линзийн томьёо | \frac{1}{F} = \frac{1}{d} + \frac{1}{f}`)],
  ["s-chem", "Хими", "\\mathrm{H_2O}", "H₂O", eqList(String.raw`
Ус үүсэх урвал | 2\mathrm{H_2} + \mathrm{O_2} \rightarrow 2\mathrm{H_2O}
Метаны шаталт | \mathrm{CH_4} + 2\mathrm{O_2} \rightarrow \mathrm{CO_2} + 2\mathrm{H_2O}
Фотосинтез | 6\mathrm{CO_2} + 6\mathrm{H_2O} \xrightarrow{h\nu} \mathrm{C_6H_{12}O_6} + 6\mathrm{O_2}
Саармагжих урвал | \mathrm{HCl} + \mathrm{NaOH} \rightarrow \mathrm{NaCl} + \mathrm{H_2O}
Тунадас үүсэх | \mathrm{Ba^{2+}} + \mathrm{SO_4^{2-}} \rightarrow \mathrm{BaSO_4}\downarrow
Хий ялгарах | \mathrm{CaCO_3} + 2\mathrm{HCl} \rightarrow \mathrm{CaCl_2} + \mathrm{H_2O} + \mathrm{CO_2}\uparrow
Халаахад задрах | \mathrm{CaCO_3} \xrightarrow{t^\circ} \mathrm{CaO} + \mathrm{CO_2}\uparrow
Тэнцвэрт урвал | \mathrm{N_2} + 3\mathrm{H_2} \rightleftharpoons 2\mathrm{NH_3}
Исэлдэх (электрон алдах) | \mathrm{Fe^{0}} - 2e^{-} \rightarrow \mathrm{Fe^{2+}}
Ион | \mathrm{NH_4^{+}}
Изотоп | {}^{14}_{6}\mathrm{C}
Бодисын тоо хэмжээ | n = \frac{m}{M}
Хийн молийн эзэлхүүн | n = \frac{V}{V_m}
Бөөмсийн тоо | N = n \cdot N_A
Авогадрогийн тоо | N_A = 6{,}02 \cdot 10^{23}\ \mathrm{mol^{-1}}
Молийн концентраци | C_M = \frac{n}{V}
Массын хувь | \omega = \frac{m_1}{m} \cdot 100\%
Устөрөгчийн илтгэгч | \mathrm{pH} = -\lg[\mathrm{H^{+}}]
Менделеев–Клапейроны тэгшитгэл | pV = nRT
Урвалын хурд | v = \frac{\Delta C}{\Delta t}`)],
  ["s-bio", "Биологи", null, "", eqList(String.raw`
Харди–Вайнбергийн хууль | p^2 + 2pq + q^2 = 1
Аллелийн давтамж | p + q = 1
Амьсгал (глюкоз задрах) | \mathrm{C_6H_{12}O_6} + 6\mathrm{O_2} \rightarrow 6\mathrm{CO_2} + 6\mathrm{H_2O} + E
Фотосинтез | 6\mathrm{CO_2} + 6\mathrm{H_2O} \xrightarrow{h\nu} \mathrm{C_6H_{12}O_6} + 6\mathrm{O_2}
Популяцийн экспоненциал өсөлт | \frac{dN}{dt} = rN
Логистик өсөлт | \frac{dN}{dt} = rN\,\frac{K - N}{K}
Популяцийн өсөлтийн хурд | r = \frac{N_{t+1} - N_t}{N_t}
Симпсоны олон янз байдлын индекс | D = 1 - \sum_{i} \left(\frac{n_i}{N}\right)^2
Биеийн жингийн индекс | \mathrm{BMI} = \frac{m}{h^2}
Микроскопын томруулалт | M = M_{1} \cdot M_{2}`)],
];
// Тэмдэгт: [харагдах, TeX]
const EQ_SYM = [
  ["Грек үсэг", [["α", "\\alpha"], ["β", "\\beta"], ["γ", "\\gamma"], ["δ", "\\delta"], ["ε", "\\varepsilon"], ["ζ", "\\zeta"], ["η", "\\eta"], ["θ", "\\theta"], ["λ", "\\lambda"], ["μ", "\\mu"], ["ν", "\\nu"], ["ξ", "\\xi"], ["π", "\\pi"], ["ρ", "\\rho"], ["σ", "\\sigma"], ["τ", "\\tau"], ["φ", "\\varphi"], ["χ", "\\chi"], ["ψ", "\\psi"], ["ω", "\\omega"], ["Γ", "\\Gamma"], ["Δ", "\\Delta"], ["Θ", "\\Theta"], ["Λ", "\\Lambda"], ["Π", "\\Pi"], ["Σ", "\\Sigma"], ["Φ", "\\Phi"], ["Ψ", "\\Psi"], ["Ω", "\\Omega"]]],
  ["Үйлдэл", [["±", "\\pm"], ["∓", "\\mp"], ["×", "\\times"], ["÷", "\\div"], ["·", "\\cdot"], ["∘", "\\circ"], ["∗", "\\ast"], ["⊕", "\\oplus"], ["⊗", "\\otimes"]]],
  ["Харьцаа", [["≠", "\\neq"], ["≈", "\\approx"], ["≡", "\\equiv"], ["∼", "\\sim"], ["≅", "\\cong"], ["∝", "\\propto"], ["≤", "\\le"], ["≥", "\\ge"], ["≪", "\\ll"], ["≫", "\\gg"], ["⊥", "\\perp"], ["∥", "\\parallel"]]],
  ["Сум", [["→", "\\to"], ["←", "\\leftarrow"], ["↔", "\\leftrightarrow"], ["⇒", "\\Rightarrow"], ["⇐", "\\Leftarrow"], ["⇔", "\\Leftrightarrow"], ["↑", "\\uparrow"], ["↓", "\\downarrow"], ["↦", "\\mapsto"]]],
  ["Олонлог, логик", [["∈", "\\in"], ["∉", "\\notin"], ["⊂", "\\subset"], ["⊆", "\\subseteq"], ["⊃", "\\supset"], ["∪", "\\cup"], ["∩", "\\cap"], ["∅", "\\varnothing"], ["∀", "\\forall"], ["∃", "\\exists"], ["¬", "\\neg"], ["∧", "\\land"], ["∨", "\\lor"], ["ℕ", "\\mathbb{N}"], ["ℤ", "\\mathbb{Z}"], ["ℚ", "\\mathbb{Q}"], ["ℝ", "\\mathbb{R}"], ["ℂ", "\\mathbb{C}"]]],
  ["Бусад", [["∞", "\\infty"], ["∂", "\\partial"], ["∇", "\\nabla"], ["°", "^{\\circ}"], ["′", "'"], ["…", "\\ldots"], ["⋯", "\\cdots"], ["∠", "\\angle"], ["△", "\\triangle"], ["ℏ", "\\hbar"], ["%", "\\%"]]],
];
const EQ_QUICK = "α β γ θ λ π σ ω Δ Σ Ω ± × ÷ · ≤ ≥ ≠ ≈ ≡ ∞ → ⇒ ⇔ ∈ ∉ ⊂ ∪ ∩ ∀ ∃ ∂ ∇ °".split(" ")
  .map((c) => EQ_SYM.flatMap((g) => g[1]).find((s) => s[0] === c)).filter(Boolean);
const eqSymBtn = ([c, tex]) => `<button type="button" class="rt-sym" data-tex-ins="${esc(tex)}" title="${esc(tex)}" aria-label="${esc(c + " " + tex)}">${c}</button>`;
// Хадгалах (сервер, апп хүлээн авдаг) хэлбэр: <span class="rt-math[ rt-math-d]">TeX</span> — TeX нь зөвхөн текст.
function mathSpan(tex, d) { const s = document.createElement("span"); s.className = d ? "rt-math rt-math-d" : "rt-math"; s.textContent = tex; return s; }
// Засварлагчийн атом (эсвэл хувиргаагүй span)-ыг хадгалах хэлбэрт: KaTeX-ийн зурсан HTML хэзээ ч хадгалагдахгүй.
function mathOut(root) {
  for (const x of root.querySelectorAll(".rt-eq, span.rt-math")) {
    if (!root.contains(x)) continue; // гаднах атомтайгаа хамт аль хэдийн солигдсон
    const tex = x.getAttribute("data-tex") ?? x.textContent, d = x.classList.contains("rt-eq-d") || x.classList.contains("rt-math-d");
    if (tex.trim()) x.replaceWith(mathSpan(tex, d)); else x.remove();
  }
}
// Буулгасан HTML-ийн элемент томьёо бол {tex, d}: манай атом/span (data-tex эсвэл текст), бусад сайтын KaTeX ба
// MathML (<annotation encoding="application/x-tex">). tex === "" — TeX-гүй MathML (хасна). Томьёо биш бол null.
function mathPasted(n) {
  const cl = n.classList, name = (n.localName || "").toLowerCase();
  const ann = () => n.querySelector?.('annotation[encoding="application/x-tex"]')?.textContent;
  let tex, d = false;
  if (cl?.contains("rt-eq") || cl?.contains("rt-math")) {
    tex = n.getAttribute("data-tex") ?? (cl.contains("rt-math") ? n.textContent : ann() ?? n.textContent);
    d = cl.contains("rt-eq-d") || cl.contains("rt-math-d");
  } else if (cl?.contains("katex-display") || cl?.contains("katex")) {
    tex = ann(); if (tex == null) return null;
    d = cl.contains("katex-display");
  } else if (name === "math") { tex = ann() ?? ""; d = n.getAttribute("display") === "block"; }
  else return null;
  return { tex: String(tex).replace(/\u00a0/g, " ").trim().slice(0, EQ_MAX), d };
}
// Загварыг (сонгосон текстийг эхний {…} эсвэл « x » байранд нь хийж) TeX-д оруулах хэсэг: \frac{a}{b} + "x+1" → \frac{x+1}{b}.
// Үсгээр төгссөн команд араасаа зайтай (\alpha + x → "\alpha x", "\alphax" болохгүй).
function eqFill(tpl, sel) {
  let t = tpl;
  if (sel) {
    const i = t.indexOf("{"), j = i < 0 ? -1 : t.indexOf("}", i);
    if (j > i && !/^\\begin/.test(t)) t = t.slice(0, i + 1) + sel + t.slice(j);
    else if (t.includes(" x ")) t = t.replace(" x ", ` ${sel} `);
    else t = sel + " " + t;
  }
  return /\\[a-zA-Z]+$/.test(t) ? t + " " : t;
}
// Word шиг цэс (ribbon): «Нүүр» | «Оруулах» | «Томьёо», бүлэг бүрийн доор нэр. Сүүлд сонгосон таб энэ хөтөчид хадгалагдана.
const RT_TABS = [["home", "Нүүр"], ["insert", "Оруулах"], ["math", "Томьёо"]];
const rtTabGet = () => { let t = ""; try { t = localStorage.getItem("sg_rt_tab") || ""; } catch {} return RT_TABS.some(([k]) => k === t) ? t : "home"; };
const rtTabSet = (t) => { try { localStorage.setItem("sg_rt_tab", t); } catch {} };
const rtGrp = (cap, rows, cls = "") => `<div class="rt-grp${cls ? " " + cls : ""}" role="group" aria-label="${cap}"><div class="rt-gbody">${rows.map((r) => `<div class="rt-row">${r}</div>`).join("")}</div><span class="rt-gcap" aria-hidden="true">${cap}</span></div>`;
const rtBig = (attrs, icn, label, title) => `<button type="button" class="rt-big" ${attrs} title="${title}" aria-label="${title}">${ico(icn, 22)}<span>${label}</span></button>`;
let rtPanes = null, rtSeq = 0;
const rtPaneHTML = () => rtPanes ||= {
  home: rtGrp("Фонт", [
    `<select data-rt-block title="Догол мөрийн хэлбэр" aria-label="Догол мөрийн хэлбэр"><option value="p">Энгийн текст</option><option value="h2">Гарчиг 1</option><option value="h3">Гарчиг 2</option><option value="h4">Гарчиг 3</option><option value="blockquote">Ишлэл</option><option value="pre">Код</option></select><select data-rt-size title="Үсгийн хэмжээ" aria-label="Үсгийн хэмжээ"><option value="">Хэмжээ</option><option value="2">Жижиг</option><option value="3">Энгийн</option><option value="4">Том</option><option value="5">Илүү том</option><option value="6">Маш том</option></select>`,
    `${rtBtn("bold", "", "Тод (Ctrl+B)", "<b>B</b>")}${rtBtn("italic", "", "Налуу (Ctrl+I)", "<i>I</i>")}${rtBtn("underline", "", "Доогуур зураас (Ctrl+U)", "<u>U</u>")}${rtBtn("superscript", "", "Дээд индекс (x²)", "x²")}${rtBtn("subscript", "", "Доод индекс (H₂O)", "x₂")}<span class="be-sep"></span><button type="button" data-pal="fore" title="Үсгийн өнгө" aria-label="Үсгийн өнгө" aria-haspopup="true"><span class="rt-a">A</span></button><button type="button" data-pal="back" title="Тодруулах өнгө" aria-label="Тодруулах өнгө" aria-haspopup="true"><span class="rt-hl">A</span></button>${rtBtn("removeFormat", "eraser", "Хэлбэр арилгах")}`,
  ]) + rtGrp("Догол мөр", [
    `${rtBtn("insertUnorderedList", "ul", "Жагсаалт")}${rtBtn("insertOrderedList", "ol", "Дугаартай жагсаалт")}<span class="be-sep"></span>${rtBtn("outdent", "outdent", "Догол багасгах (Shift+Tab)")}${rtBtn("indent", "indent", "Догол нэмэх (Tab)")}`,
    `${rtBtn("justifyLeft", "al-left", "Зүүн тийш")}${rtBtn("justifyCenter", "al-center", "Голлуулах")}${rtBtn("justifyRight", "al-right", "Баруун тийш")}${rtBtn("justifyFull", "al-just", "Хоёр талд тэгшлэх")}<span class="be-sep"></span><button type="button" data-rt-spacing title="Мөр, догол мөр хоорондын зай" aria-label="Мөр хоорондын зай" aria-haspopup="true">${ico("spacing", 17)}</button>`,
  ]),
  insert: rtGrp("Хүснэгт", [rtBig('data-rt-table aria-haspopup="true"', "table", "Хүснэгт", "Хүснэгт оруулах")])
    + rtGrp("Дүрслэл", [rtBig("data-rt-img", "image", "Зураг", "Текст дотор зураг оруулах") + rtBig("data-rt-file", "clip", "Файл", "Энэ байрлалд файл (PDF, Word, PowerPoint…) оруулах") + rtBig('data-cmd="insertHorizontalRule"', "hr", "Зураас", "Хэвтээ зураас")])
    + rtGrp("Холбоос", [rtBig('data-cmd="link"', "link", "Холбоос", "Холбоос (Ctrl+K)")])
    + rtGrp("Тэмдэгт", [rtBig('data-rt-eq="i"', "sigma", "Томьёо", "Томьёо оруулах (Alt+=)")]),
  math: rtGrp("Томьёо", [`<span class="rt-split">${rtBig('data-rt-eq="i"', "sigma", "Шинэ томьёо", "Шинэ томьёо — мөр дотор (Alt+=)")}<button type="button" class="rt-split-dd" data-rt-eqmenu title="Мөр дотор эсвэл тусдаа мөрөнд" aria-label="Томьёоны байрлал сонгох" aria-haspopup="true">${ico("down", 14)}</button></span>`])
    + rtGrp("Бэлэн томьёо", [EQ_SUBJ.map(([k, n, pv, u]) => `<button type="button" class="rt-big rt-tpl rt-subj" data-rt-tpl="${k}" title="${n} — бэлэн томьёо" aria-label="${n} — бэлэн томьёо" aria-haspopup="true"><span class="rt-tpl-i"${pv ? ` data-pv="${esc(pv)}"` : ""}>${pv ? u : ico("dna", 22)}</span><span>${n}</span></button>`).join("")])
    + rtGrp("Бүтэц", [EQ_TPL.map(([k, n, pv, u]) => `<button type="button" class="rt-big rt-tpl" data-rt-tpl="${k}" title="${n}" aria-label="${n}" aria-haspopup="true"><span class="rt-tpl-i" data-pv="${esc(pv)}">${u}</span><span>${n}</span></button>`).join("")])
    + rtGrp("Тэмдэгт", [`<div class="rt-syms">${EQ_QUICK.map(eqSymBtn).join("")}<button type="button" class="rt-sym rt-sym-all" data-rt-symall title="Бүх тэмдэгт" aria-label="Бүх тэмдэгт" aria-haspopup="true">⋯</button></div>`], "rt-grp-sym"),
};
// Хэрэгслийн самбар доош гүйлгэхэд текст дуустал дээд талд наалттай дагана (.rt-top sticky).
function rtEditorHTML(b) {
  const id = "rt" + ++rtSeq, cur = rtTabGet(), P = rtPaneHTML();
  const pane = (k) => `<div class="rt-pane" role="tabpanel" id="${id}-p-${k}" aria-labelledby="${id}-t-${k}" data-rt-pane="${k}"${k === cur ? "" : " hidden"}>${P[k]}</div>`;
  return `<div class="rt-top"><div class="rt-ribbon">
      <div class="rt-tabbar"><div class="rt-qa" role="group" aria-label="Буцаах, дахин хийх">${rtBtn("undo", "undo", "Буцаах (Ctrl+Z)")}${rtBtn("redo", "redo", "Дахин хийх (Ctrl+Y)")}</div>
        <div class="rt-tabs" role="tablist" aria-label="Текст засварлагчийн цэс">${RT_TABS.map(([k, t]) => `<button type="button" role="tab" class="rt-tab" id="${id}-t-${k}" aria-controls="${id}-p-${k}" aria-selected="${k === cur}" tabindex="${k === cur ? 0 : -1}" data-rt-tab="${k}">${t}</button>`).join("")}</div></div>
      ${RT_TABS.map(([k]) => pane(k)).join("")}</div>
    <div class="rt-ctx" data-ctx="img" hidden><b>Зураг</b>${[25, 50, 75, 100].map((w) => `<button type="button" data-img-w="${w}">${w}%</button>`).join("")}<span class="be-sep"></span><button type="button" data-img-al="left" title="Зүүн талд, текст хажуугаар нь урсна">⇤ Зүүн</button><button type="button" data-img-al="center">Голд</button><button type="button" data-img-al="right" title="Баруун талд, текст хажуугаар нь урсна">Баруун ⇥</button><button type="button" data-img-al="">Мөрөнд</button><span class="be-sep"></span><button type="button" data-img-del>${ico("x", 14)}Устгах</button></div>
    <div class="rt-ctx" data-ctx="table" hidden><b>Хүснэгт</b><button type="button" data-tb="row+">+ Мөр</button><button type="button" data-tb="col+">+ Багана</button><button type="button" data-tb="row-">− Мөр</button><button type="button" data-tb="col-">− Багана</button><button type="button" data-tb="head">Толгой мөр</button><button type="button" data-tb="del">Хүснэгт устгах</button></div></div>
    <div class="be-rt rb-text" contenteditable="true" data-ph="Текстээ бичнэ үү… Word-оос хуулж буулгах, зураг чирж оруулах боломжтой">${b.html || SG.richHTML(b.text || "")}</div>`;
}
const RT_TAGS = { P: "p", DIV: "p", BR: "br", B: "b", STRONG: "b", I: "i", EM: "i", U: "u", INS: "u", S: "s", STRIKE: "s", DEL: "s", SUB: "sub", SUP: "sup", MARK: "mark", SPAN: "span", FONT: "span",
  H1: "h2", H2: "h2", H3: "h3", H4: "h4", H5: "h4", H6: "h4", UL: "ul", OL: "ol", LI: "li", BLOCKQUOTE: "blockquote", PRE: "pre", CODE: "code", A: "a", IMG: "img", HR: "hr",
  TABLE: "table", THEAD: "thead", TBODY: "tbody", TFOOT: "tbody", TR: "tr", TH: "th", TD: "td" };
const RT_SKIP = /^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|NOSCRIPT|TEMPLATE|SVG|MATH|HEAD|TITLE|TEXTAREA|SELECT|BUTTON|FORM|AUDIO|VIDEO|CANVAS|META|LINK)$/i;
const RT_CSS = ["color", "background-color", "font-size", "text-align", "font-weight", "font-style", "text-decoration-line", "vertical-align", "margin-left"];
// Энгийн (анхдагч) утгууд — Word, Google Docs бүх үсэгт тавьдаг тул хасна (сайтын фонт, өнгөөрөө харагдана).
const RT_PLAIN = /^(rgb\(0, 0, 0\)|#000(000)?|black|windowtext|transparent|rgba\(0, 0, 0, 0\)|rgb\(255, 255, 255\)|#fff(fff)?|white|window|1[0-2](\.\d+)?pt|1[3-6](\.\d+)?px|normal|baseline|start|left|0px|0pt|none)$/i;
// Word, Google Docs, вэбээс буулгасан HTML → зөвхөн хэлбэржүүлэлт үлдэнэ (фонт, mso-* загвар, скрипт хасагдана; сервер дахин цэвэрлэнэ).
function cleanPaste(html) {
  const doc = new DOMParser().parseFromString(html, "text/html"), out = document.createElement("div");
  const walk = (src, dst, pre) => {
    for (const n of src.childNodes) {
      // вэб хуудас үгсийг &nbsp;-ээр холбодог — энгийн зай болгоно (эс бөгөөс мөр хугарахгүй, засварлагчаас гарна)
      if (n.nodeType === 3) { dst.append(pre ? n.nodeValue : n.nodeValue.replace(/[\r\n\t  ]+/g, " ")); continue; }
      if (n.nodeType !== 1) continue;
      const m = mathPasted(n); // томьёо: TeX-ээр нь хадгалах хэлбэрт (буулгасны дараа засварлагч дахин зурна)
      if (m) { if (m.tex) dst.append(mathSpan(m.tex, m.d)); continue; }
      if (RT_SKIP.test(n.tagName)) continue;
      const tag = RT_TAGS[n.tagName];
      if (!tag) { walk(n, dst, pre); continue; }
      const el = document.createElement(tag);
      if (tag === "img") {
        const s = n.getAttribute("src") || "";
        if (/^https:\/\//i.test(s) || s.startsWith("/files/")) { el.setAttribute("src", s); el.alt = n.getAttribute("alt") || ""; dst.append(el); }
        continue;
      }
      if (tag === "a") { const h = n.getAttribute("href") || ""; if (!/^(https?:|mailto:)/i.test(h)) { walk(n, dst, pre); continue; } el.setAttribute("href", h); }
      for (const p of RT_CSS) { const v = n.style?.getPropertyValue(p); if (v && !RT_PLAIN.test(v.trim()) && !/url|expression/i.test(v)) el.style.setProperty(p, v); }
      if (n.tagName === "FONT" && n.getAttribute("color")) el.style.color = n.getAttribute("color");
      for (const k of ["colspan", "rowspan"]) if (+n.getAttribute(k) > 1) el.setAttribute(k, n.getAttribute(k));
      dst.append(el);
      if (tag !== "br" && tag !== "hr") walk(n, el, pre || tag === "pre");
    }
  };
  walk(doc.body, out, false);
  $$("span:not([style]):not(.rt-math)", out).forEach((s) => s.replaceWith(...s.childNodes));
  $$("b[style*='font-weight']", out).forEach((s) => { if (/normal|400/.test(s.style.fontWeight)) s.replaceWith(...s.childNodes); }); // Google Docs-ийн гадна <b style="font-weight:normal">
  return out.innerHTML.trim();
}
// Засварлагчийн HTML (сонголтын тэмдэг, хуулагдаж буй зураггүй; томьёо — <span class="rt-math">TeX</span>).
function rtHTML(rt) {
  const c = rt.cloneNode(true);
  $$("img[data-up]", c).forEach((x) => x.remove());
  mathOut(c);
  $$(".rt-sel", c).forEach((x) => x.classList.remove("rt-sel"));
  $$("[class='']", c).forEach((x) => x.removeAttribute("class"));
  return c.innerHTML.trim();
}
// Засварлагчийн цэвэр текст (тойм, хайлтад): томьёо — TeX-ээрээ (KaTeX-ийн зурсан тэмдэгт биш). innerText-д мөр
// таслалт зөв гарахын тулд хуулбарыг дэлгэцнээс гадна түр байрлуулна (нэг агшинд — зурагдахгүй).
function rtText(rt) {
  if (!rt.querySelector(".rt-eq")) return rt.innerText.trim();
  const c = rt.cloneNode(true); mathOut(c);
  c.querySelectorAll(".rt-math").forEach((s) => s.replaceWith(" " + s.textContent + " "));
  c.removeAttribute("contenteditable"); c.setAttribute("aria-hidden", "true");
  c.style.cssText = `position:fixed;left:-10000px;top:0;width:${rt.clientWidth || 600}px`;
  document.body.append(c); const t = c.innerText.trim(); c.remove();
  return t;
}
function beBlockHTML(b) {
  const [icn, label] = BE[b.type];
  let body = "";
  if (b.type === "text") body = rtEditorHTML(b);
  else if (b.type === "heading") body = `<input class="be-h" maxlength="200" placeholder="Гарчиг бичнэ үү" value="${esc(b.text || "")}">`;
  else if (b.type === "cloud") body = `<input class="be-cloud-q" maxlength="200" placeholder="Асуулт — жишээ нь: Фотосинтез гэж сонсоход юу санаанд орж байна?" value="${esc(b.text || "")}">
      <div class="be-embed-bar"><label class="small">Нэг хүн <select class="be-cloud-n" style="width:auto;margin:0 4px">${[1, 2, 3].map((n) => `<option value="${n}" ${(b.max || 1) === n ? "selected" : ""}>${n}</option>`).join("")}</select> үг илгээнэ</label>
      <span class="muted small">Суралцагчдын хариулт үгийн үүл болж харагдана — олон хүний бичсэн үг томоор гарна.</span></div>
      <details class="be-cloud-live"><summary>${ico("eye", 15)}Суралцагчдын хариулт (шууд)</summary><div class="be-cloud-res"></div></details>`;
  else if (b.type === "lab") body = `<input class="be-lab-t" maxlength="300" placeholder="Даалгавар — жишээ нь: Титрлэлт хийж, хүчлийн концентрацийг тодорхойл" value="${esc(b.text || "")}">
      <div class="be-embed-bar"><label class="small">Лаборатори <select class="be-lab-id" style="width:auto;max-width:100%;margin:0 4px"><option value="">Бүх лаборатори — суралцагч өөрөө сонгоно</option>${b.name ? `<option value="${esc(b.name)}" selected>${esc(b.name)}</option>` : ""}</select></label>
      <a class="btn btn-glass btn-sm" href="/lab${b.name ? "#" + esc(b.name) : ""}" target="_blank" rel="noopener" data-lab-try>${ico("flask", 15)}Туршиж үзэх</a></div>
      <span class="muted small">Суралцагч хичээл дотроос «Лаборатори нээх» дарж 3D лабораторид туршилт хийнэ.</span>`;
  else if (b.type === "board") body = `<input class="be-board-t" maxlength="300" placeholder="Самбарын гарчиг эсвэл даалгавар — жишээ нь: Ургамлын хэсгүүдийг зурж нэрлээрэй" value="${esc(b.text && b.text !== "Цагаан самбар" ? b.text : "")}">
      <div class="be-embed-bar"><label class="small">Анхдагч багийн тоо <select class="be-board-n" style="width:auto;margin:0 4px">${[2, 3, 4, 5, 6, 8, 10, 12].map((n) => `<option value="${n}" ${(b.max || 4) === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <span class="muted small">Хичээлийн үеэр «Самбар нээх» дарж тайлбарлана; суралцагчид хувиараа эсвэл багаар зурж, бичиж, зураг оруулах бөгөөд бүгд танд шууд харагдана.</span></div>
      <div class="be-live"><button type="button" class="btn btn-gold btn-sm" data-board-open>${ico("board", 15)}Самбар нээх</button><span class="muted small">Хичээл эхлэхээс өмнө ажлын хуудсаа бэлдэж, зураг, дүрс байрлуулж болно.</span></div>`;
  else if (b.type === "embed") body = `<textarea class="be-embed" rows="5" maxlength="60000" spellcheck="false" placeholder="Холбоос (https://…) эсвэл HTML код буулгана уу — Google Docs/Slides/Forms, Canva, YouTube, GeoGebra, Desmos, Padlet, Quizlet… Хичээл дотор шууд ажиллана.">${esc(b.text || "")}</textarea>
      <div class="be-embed-bar"><label class="small">Өндөр<input class="be-embed-h" type="number" min="80" max="2000" step="20" value="${b.height || 420}"> px</label><button type="button" class="btn btn-glass btn-sm" data-embed-preview>Урьдчилан харах</button><span class="muted small">Тусгаарлагдсан хүрээнд аюулгүй ажиллана</span></div>
      <div class="be-embed-prev"></div>`;
  else if (b.type === "quiz") {
    const q = b.quiz || { kind: "single", question: "", options: ["", ""], correct: [0], explain: "" };
    const kind = q.kind || (q.multi ? "multi" : "single");
    body = `<div class="be-qhead"><select class="be-qkind" aria-label="Асуултын төрөл">${QKINDS.map(([k, t]) => `<option value="${k}" ${k === kind ? "selected" : ""}>${t}</option>`).join("")}</select>
        <label class="be-pts be-lvl">Түвшин<select class="be-level" aria-label="Асуултын хүндийн түвшин">${[["", "—"], ["easy", "🟢 Хөнгөн"], ["medium", "🟡 Дунд"], ["hard", "🔴 Хүнд"]].map(([k, t]) => `<option value="${k}" ${(q.level || "") === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
        <label class="be-pts">Оноо<input class="be-points" type="number" min="0" max="100" value="${q.points || 1}"></label></div>
      <input class="be-q" maxlength="1000" placeholder="Асуултаа бичнэ үү" value="${esc(q.question || "")}">
      <div class="be-qimg" data-url="${esc(stripQ(q.image || ""))}" data-preview="${esc(q.image || "")}" data-x="${q.spot?.x ?? ""}" data-y="${q.spot?.y ?? ""}">${qimgHTML(kind, q.image, q.spot)}</div>
      <div class="be-qbody">${quizBodyHTML(kind, b.id, q)}</div>
      <input class="be-ex" maxlength="1000" placeholder="Тайлбар (заавал биш) — хариулсны дараа харагдана" value="${esc(q.explain || "")}">
      <input class="be-hints" maxlength="920" placeholder="💡 Сэжүүр (заавал биш) — буруу хариулахад зөв хариуг хэлэхгүй, сэжүүр өгч дахин оролдуулна. Хэд хэдэн бол | тэмдгээр тусгаарлана (3 хүртэл)" value="${esc((q.hints || []).join(" | "))}">`;
  } else body = `<div class="be-media" data-url="${esc(stripQ(b.url || ""))}" data-name="${esc(b.name || "")}" data-size="${b.size || 0}">${b.url ? beMediaPreview(b) : beDropHTML(b.type)}</div>
      <input class="be-cap" maxlength="500" placeholder="Тайлбар (заавал биш)" value="${esc(b.text || "")}" ${b.url ? "" : "hidden"}>
      ${b.type === "file" ? `<label class="check small be-dl"><input type="checkbox" ${b.download ? "checked" : ""}> Суралцагч татаж авахыг зөвшөөрөх (анхдагч: зөвхөн үзнэ, PDF нь 3D номоор нээгдэнэ)</label>` : ""}${b.type === "video" ? cuesHTML(b) : ""}`;
  return `<div class="be-block" data-id="${esc(b.id)}" data-type="${b.type}">
    <div class="be-side"><button type="button" class="ol-handle" data-be-drag title="Чирж зөөх" aria-label="${label} хэсгийг зөөх (↑↓ товч)">${ico("grip", 18)}</button></div>
    <div class="be-main"><span class="be-tag">${ico(icn, 14)}${label}</span>${body}${condHTML(b)}</div>
    <div class="be-acts"><button type="button" class="icon-btn" data-be-del title="Устгах" aria-label="Устгах">${ico("x", 16)}</button>
      <button type="button" class="icon-btn" data-be-up title="Дээш зөөх" aria-label="Дээш зөөх">${ico("up", 16)}</button><button type="button" class="icon-btn" data-be-down title="Доош зөөх" aria-label="Доош зөөх">${ico("down", 16)}</button></div></div>`;
}
const beOptHTML = (id, multi, val, on) => `<div class="be-opt"><input type="${multi ? "checkbox" : "radio"}" name="c-${esc(id)}" ${on ? "checked" : ""} title="Зөв хариулт" aria-label="Зөв хариулт">
  <input class="be-opt-t" maxlength="300" placeholder="Хариулт" value="${esc(val)}"><button type="button" class="icon-btn" data-opt-del aria-label="Хариулт хасах">${ico("x", 14)}</button></div>`;
const beDropHTML = (type) => `<div class="be-drop"><span>${ico(BE[type][0], 22)}</span><div><b>${type === "image" ? "Зураг" : type === "audio" ? "Дуу бичлэг" : type === "video" ? "Видео" : "Файл (PDF, Word, PowerPoint…)"}</b>
    <small class="muted">Энд чирж оруулах эсвэл сонгох · ${BE_LIMIT[type] >= 1024 ? BE_LIMIT[type] / 1024 + " GB" : BE_LIMIT[type] + " MB"} хүртэл${type === "image" ? " · автоматаар багасна" : ""}</small></div>
    <div class="be-drop-acts"><button type="button" class="btn btn-gold btn-sm" data-pick>${ico("clip", 15)}Файл сонгох</button>
    ${type === "audio" ? `<button type="button" class="btn btn-glass btn-sm" data-rec>${ico("mic", 15)}Бичлэг хийх</button>` : ""}
    <button type="button" class="btn btn-glass btn-sm" data-vurl title="${{ video: "YouTube, Vimeo эсвэл видео файлын (mp4, webm) холбоос", image: "Зургийн холбоос (https://…)", audio: "Аудио файлын холбоос (mp3, m4a…)", file: "Файлын холбоос (PDF, Word, PowerPoint…)" }[type] || "Холбоос"}">${ico("link", 15)}${type === "video" ? "YouTube / холбоос" : "Холбоос"}</button></div>
    <div class="progress" hidden><i></i></div></div>`;
function beMediaPreview(b) {
  const u = b.preview || b.url;
  const tools = `<div class="be-media-tools"><span class="muted small">${esc(b.name || "")}${b.size ? " · " + SG.fmtBytes(b.size) : ""}</span><button type="button" class="btn btn-glass btn-sm" data-replace>Солих</button></div>`;
  if (b.type === "image") return `<img class="be-img" src="${esc(u)}" alt="">${tools}`;
  if (b.type === "audio") return `<audio src="${esc(u)}" controls preload="metadata" style="width:100%"></audio>${tools}`;
  if (b.type === "video") return `<div class="player be-player">${SG.mediaHTML(u, b.name)}</div>${tools}`;
  // PDF, PowerPoint, Word, Excel: суралцагчид харагдах яг тэр харагчаар (хичээл дотор шууд) урьдчилан харуулна.
  return `${SG.blocksHTML([{ type: "file", url: u, name: b.name, size: b.size }])}${tools}`;
}

// Нэг маягт дээр засварлагчийг холбоно. f._be.collect() → блокууд.
// Рубрик засварлагч: түвшин (багана) ба шалгуур (мөр)-ийг динамикаар нэмж/хасна; нүд бүрт тайлбар, оноо.
function mountRubricEditor(box, init) {
  const rid = () => Math.random().toString(36).slice(2, 10).padEnd(6, "0");
  const st = init?.levels?.length >= 2 ? JSON.parse(JSON.stringify(init))
    : { levels: ["Маш сайн", "Сайн", "Дунд", "Сайжруулах шаардлагатай"], criteria: [{ id: rid(), name: "Агуулга", points: [10, 7, 4, 1], desc: ["", "", "", ""] }, { id: rid(), name: "Бүтэц, хэлбэр", points: [5, 4, 2, 1], desc: ["", "", "", ""] }] };
  st.criteria.forEach((c) => { c.points = st.levels.map((_, j) => +(c.points?.[j] ?? 0)); c.desc = st.levels.map((_, j) => c.desc?.[j] ?? ""); });
  const top = (c) => Math.max(0, ...c.points.map((p) => +p || 0));
  const total = () => st.criteria.reduce((a, c) => a + top(c), 0);
  const draw = () => {
    box.innerHTML = `<div class="rb-wrap"><table class="rb-ed">
      <thead><tr><th class="rb-corner">Шалгуур <span>↓</span> · Түвшин <span>→</span></th>${st.levels.map((lv, j) => `<th><div class="rb-lv"><input data-lv="${j}" value="${esc(lv)}" maxlength="60" placeholder="Түвшний нэр" aria-label="${j + 1}-р түвшний нэр">${st.levels.length > 2 ? `<button type="button" class="icon-btn rb-x" data-del-lv="${j}" title="Энэ түвшинг (баганыг) хасах" aria-label="Түвшин хасах">${ico("x", 13)}</button>` : ""}</div></th>`).join("")}
        ${st.levels.length < 8 ? `<th class="rb-add-col"><button type="button" class="rb-add" data-add-lv title="Түвшин (багана) нэмэх">${ico("plus", 16)}<span>Багана</span></button></th>` : ""}</tr></thead>
      <tbody>${st.criteria.map((c, i) => `<tr><th><div class="rb-cr"><textarea data-cn="${i}" rows="2" maxlength="200" placeholder="Шалгуур (жишээ нь: Агуулга)" aria-label="${i + 1}-р шалгуур">${esc(c.name)}</textarea>${st.criteria.length > 1 ? `<button type="button" class="icon-btn rb-x" data-del-cr="${i}" title="Энэ шалгуурыг (мөрийг) хасах" aria-label="Шалгуур хасах">${ico("x", 13)}</button>` : ""}</div><small class="rb-max" data-max="${i}">дээд ${top(c)} оноо</small></th>
        ${st.levels.map((_, j) => `<td><textarea data-cd="${i}:${j}" rows="2" maxlength="500" placeholder="Тайлбар (заавал биш)" aria-label="${esc(c.name || "Шалгуур")} — ${esc(st.levels[j])} тайлбар">${esc(c.desc[j] || "")}</textarea><label class="rb-pts"><input type="number" data-cp="${i}:${j}" min="0" max="1000" value="${c.points[j]}" aria-label="оноо"><span>оноо</span></label></td>`).join("")}${st.levels.length < 8 ? "<td class=\"rb-add-col\"></td>" : ""}</tr>`).join("")}</tbody></table></div>
      <div class="rb-foot">${st.criteria.length < 20 ? `<button type="button" class="btn btn-glass btn-sm" data-add-cr>${ico("plus", 15)}Шалгуур (мөр) нэмэх</button>` : ""}<span class="rb-total">Нийт дээд оноо <b>${total()}</b></span></div>`;
  };
  box.addEventListener("input", (e) => {
    const t = e.target, d = t.dataset;
    if (d.lv != null) st.levels[+d.lv] = t.value;
    else if (d.cn != null) st.criteria[+d.cn].name = t.value;
    else if (d.cd) { const [i, j] = d.cd.split(":").map(Number); st.criteria[i].desc[j] = t.value; }
    else if (d.cp) {
      const [i, j] = d.cp.split(":").map(Number); st.criteria[i].points[j] = Math.max(0, Math.min(1000, +t.value || 0));
      if (+t.value > 1000) t.value = 1000; else if (+t.value < 0) t.value = 0;
      $(".rb-total b", box).textContent = total(); const m = $(`[data-max="${i}"]`, box); if (m) m.textContent = `дээд ${top(st.criteria[i])} оноо`;
    }
  });
  box.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || !box.contains(b)) return;
    if (b.dataset.addLv != null) { st.levels.push(`${st.levels.length + 1}-р түвшин`); st.criteria.forEach((c) => { c.points.push(0); c.desc.push(""); }); draw(); $(`[data-lv="${st.levels.length - 1}"]`, box)?.select(); }
    else if (b.dataset.delLv != null) { const j = +b.dataset.delLv; st.levels.splice(j, 1); st.criteria.forEach((c) => { c.points.splice(j, 1); c.desc.splice(j, 1); }); draw(); }
    else if (b.dataset.addCr != null) { st.criteria.push({ id: rid(), name: "", points: st.criteria[0] ? [...st.criteria[0].points] : st.levels.map(() => 0), desc: st.levels.map(() => "") }); draw(); $(`[data-cn="${st.criteria.length - 1}"]`, box)?.focus(); }
    else if (b.dataset.delCr != null) { st.criteria.splice(+b.dataset.delCr, 1); draw(); }
  });
  draw();
  return {
    value: () => ({ levels: st.levels.map((x) => x.trim()), criteria: st.criteria.map((c) => ({ id: c.id, name: c.name.trim(), points: c.points.map((p) => +p || 0), desc: c.desc.map((x) => x.trim()) })) }),
    check() {
      if (st.levels.some((x) => !x.trim())) throw new Error("Рубрикийн түвшин (багана) бүрт нэр өгнө үү");
      if (st.criteria.some((c) => !c.name.trim())) throw new Error("Рубрикийн шалгуур (мөр) бүрт нэр өгнө үү");
      if (!total()) throw new Error("Рубрикийн нийт оноо 0-ээс их байх ёстой");
    },
  };
}

// «Нэмэх» цэс — Word-ийн ribbon шиг «Оруулах | Асуулт | Байрлал» табтай, бүлэг бүрийн доор нэр; цонхны доод талд наалттай.
// Хураасан (˅) эсэх нь энэ хөтөчид хадгалагдана; нээхэд үргэлж «Оруулах» таб (Word «Нүүр»-ээр нээгддэг шиг).
const BA_TABS = [["home", "Нүүр"], ["insert", "Оруулах"], ["math", "Томьёо"], ["quiz", "Асуулт"], ["arrange", "Байрлал"]];
const baMinGet = () => { try { return localStorage.getItem("sg_ba_min") === "1"; } catch { return false; } };
const baMinSet = (on) => { try { localStorage.setItem("sg_ba_min", on ? "1" : ""); } catch {} };
const baAdd = (t, title) => rtBig(`data-add="${t}"`, BE[t][0], BE[t][1], title);
let baSeq = 0;
function baRibbonHTML() {
  const id = "ba" + ++baSeq, min = baMinGet(), mt = min ? "Цэсийг дэлгэх" : "Цэсийг хураах";
  const P = {
    home: `<p class="ba-tip ba-tip-wide">Текст хэсэг дээр дарвал фонт, тод/налуу, жагсаалт, өнгө, зэрэгцүүлэх хэрэгсэл энд гарна.</p>`,
    math: `<p class="ba-tip ba-tip-wide">Текст хэсэг дээр дарвал томьёоны хэрэгсэл энд гарна.</p>`,
    insert: rtGrp("Текст", [baAdd("text", "Текст хэсэг нэмэх") + baAdd("heading", "Гарчиг нэмэх")])
      + rtGrp("Медиа", [baAdd("image", "Зураг нэмэх") + baAdd("audio", "Дуу, аудио нэмэх") + baAdd("video", "Видео нэмэх (файл эсвэл YouTube холбоос)") + baAdd("file", "Файл нэмэх (PDF, Word, PowerPoint…)")])
      + rtGrp("Интерактив", [baAdd("quiz", "Асуулт нэмэх") + baAdd("cloud", "Үүлэн үг — суралцагчдын хариулт үгийн үүл болно") + baAdd("board", "Цагаан самбар — зурж, бичиж, багаар ажиллана") + baAdd("lab", "Виртуал 3D лаборатори — суралцагч туршилт хийнэ")])
      + rtGrp("Вэб", [baAdd("embed", "HTML embed — холбоос эсвэл HTML код суулгах")]),
    quiz: rtGrp("Асуулт", [baAdd("quiz", "Шинэ асуулт нэмэх")])
      + rtGrp("Excel", [rtBig("data-import", "xls", "Excel-ээс оруулах", "Excel (.xlsx) эсвэл CSV файлаас олон асуулт нэг дор оруулах")
        + `<a class="rt-big" href="/api/quiz-template.xlsx" download title="Асуулт бичих Excel загвар татах" aria-label="Асуулт бичих Excel загвар татах">${ico("download", 22)}<span>Загвар татах</span></a>`]),
    arrange: rtGrp("Байрлал", [rtBig('data-sort aria-pressed="false"', "grip", "Байрлал солих", "Бүх хэсгийг нэг мөр болгон хураагаад байрлалыг амархан солих")
        + rtBig("data-at-end", "down", "Төгсгөлд нэмэх", "Дараагийн шинэ хэсгийг хичээлийн төгсгөлд нэмэх")])
      + rtGrp("Зөвлөгөө", [`<p class="ba-tip">Шинэ хэсэг идэвхтэй хэсгийн доор нэмэгдэнэ. Байрлалыг ↑↓ товчоор эсвэл бариад чирж солино — «Байрлал солих» дарвал бүх хэсэг хураагдана. Компьютерээсээ файл чирж оруулж болно.</p>`], "ba-grp-tip"),
  };
  return `<div class="be-add ba-ribbon${min ? " ba-min" : ""}" role="region" aria-label="Хэсэг нэмэх">
    <div class="rt-tabbar"><div class="rt-tabs" role="tablist" aria-label="Хэсэг нэмэх цэс">${BA_TABS.map(([k, t], i) => `<button type="button" role="tab" class="rt-tab" id="${id}-t-${k}" aria-controls="${id}-p-${k}" aria-selected="${k === "insert"}" tabindex="${k === "insert" ? 0 : -1}" data-ba-tab="${k}">${t}</button>`).join("")}</div>
      <span class="ba-at"></span><button type="button" class="ba-min-btn" data-ba-min aria-expanded="${!min}" title="${mt}" aria-label="${mt}">${ico(min ? "up" : "down", 16)}</button></div>
    <div class="ba-body">${BA_TABS.map(([k]) => `<div class="rt-pane" role="tabpanel" id="${id}-p-${k}" aria-labelledby="${id}-t-${k}" data-ba-pane="${k}"${k === "insert" ? "" : " hidden"}>${P[k]}</div>`).join("")}<div class="ba-dock" hidden></div></div></div>`;
}

function mountBlockEditor(f, blocks) {
  const rb = f.querySelector?.(".gr-rubric");
  if (rb) { let init = null; try { init = JSON.parse(rb.dataset.rubric || "null"); } catch {} f._rb = mountRubricEditor(rb, init); }
  const box = $(".be", f);
  box.innerHTML = `${baRibbonHTML()}
    <div class="be-list">${blocks.map(beBlockHTML).join("")}</div>
    <input type="file" class="be-xlsx" accept=".xlsx,.csv" hidden><input type="file" class="be-file" hidden><input type="file" class="be-rtimg" accept="image/*" multiple hidden>`;
  const list = $(".be-list", box), fileIn = $(".be-file", box), rib = $(".ba-ribbon", box);
  // «Хадгалах» мөр доод талд наалттай бол «Нэмэх» цэс түүний дээр байрлана.
  const foot = f.querySelector?.(".pe-foot");
  if (foot && window.ResizeObserver) new ResizeObserver(() => box.style.setProperty("--pe-foot-h", getComputedStyle(foot).position === "sticky" ? foot.offsetHeight + 6 + "px" : "0px")).observe(foot);
  if (window.ResizeObserver) new ResizeObserver(() => box.style.setProperty("--ba-h", rib.offsetHeight + 6 + "px")).observe(rib);
  f.addEventListener?.("invalid", (e) => { const d = e.target.closest?.("details"); if (d && !d.open) d.open = true; }, true);
  hydrateBooks(list); // хадгалсан PDF/Word/PowerPoint хэсгүүдийг суралцагчийн харагчаар нээнэ
  const labFill = async (el) => {
    const s = $(".be-lab-id", el); if (!s || s.dataset.ok) return; s.dataset.ok = "1";
    try {
      const L = await SG.labLib(), cur = s.value;
      s.innerHTML = `<option value="">Бүх лаборатори — суралцагч өөрөө сонгоно</option>` + L.catalog.map((c) => `<optgroup label="${esc(c.e + " " + c.n)}">${c.labs.map((x) => `<option value="${esc(x.id)}">${esc(x.n)}</option>`).join("")}</optgroup>`).join("");
      s.value = cur; if (s.value !== cur) s.value = "";
    } catch { delete s.dataset.ok; }
  };
  $$('.be-block[data-type="lab"]', list).forEach(labFill);
  box.addEventListener("change", (e) => { if (e.target.classList?.contains("be-lab-id")) { const a = $("[data-lab-try]", e.target.closest(".be-block")); if (a) a.href = "/lab" + (e.target.value ? "#" + e.target.value : ""); } });
  ["pointerdown", "focusin"].forEach((n) => box.addEventListener(n, (e) => { if (e.target.classList?.contains("be-lab-id")) labFill(e.target.closest(".be-block")); }));
  let target = null;
  // Шинэ хэсэг идэвхтэй (сүүлд дарсан) хэсгийн доор нэмэгдэнэ; идэвхтэй хэсэггүй бол төгсгөлд.
  let cur = null;
  const atLbl = $(".ba-at", box);
  // Шинэ хэсэг хаана нэмэгдэхийг цэсний баруун дээд буланд харуулна (утсанд товчоор: №3).
  const showAt = () => {
    const n = cur ? [...list.children].indexOf(cur) + 1 : 0;
    atLbl.title = n ? `Шинэ хэсэг ${n}-р хэсгийн доор нэмэгдэнэ` : "Шинэ хэсэг хичээлийн төгсгөлд нэмэгдэнэ";
    atLbl.innerHTML = `${ico("plus", 13)}<span class="ba-at-l">Нэмэх · ${n ? `${n}-р хэсгийн доор` : "төгсгөлд"}</span><span class="ba-at-s">${n ? `№${n}` : "Төгсгөлд"}</span>`
      + (n ? `<button type="button" class="be-at-x" data-at-end title="Төгсгөлд нэмэх" aria-label="Төгсгөлд нэмэх">${ico("x", 11)}</button>` : "");
    $$(".rt-big[data-at-end]", rib).forEach((b) => { b.disabled = !n; });
  };
  const setCur = (el) => { cur?.classList.remove("be-cur"); cur = el && list.contains(el) ? el : null; cur?.classList.add("be-cur"); showAt();
    setTimeout(dock, 0); };
  // Нэг цэс: идэвхтэй текст хэсгийн хэрэгсэл (.rt-top) дээд цэсний «Нүүр / Оруулах / Томьёо» таб дотор байрлана;
  // өөр хэсэг идэвхжихэд буцаж (нуугдмал) байрандаа очно. top._rt / rt._top — хоёр тийш заалт.
  const dockSlot = $(".ba-dock", rib);
  let uniK = "insert", noAuto = false;
  const uni = (k) => {
    if (k) uniK = k;
    const top = $(".rt-top", dockSlot), txt = uniK === "home" || uniK === "math", show = !!top && (txt || uniK === "insert");
    $$("[data-ba-tab]", rib).forEach((b) => { const on = b.dataset.baTab === uniK; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
    $$("[data-ba-pane]", rib).forEach((p) => { p.hidden = p.dataset.baPane !== uniK || (!!top && txt); });
    dockSlot.hidden = !show;
    if (show) setTab(top, uniK, false);
    if (k && rib.classList.contains("ba-min")) baMin(false);
  };
  const dock = () => {
    const rt = cur && $(".be-rt", cur), want = rt ? rt._top || rt.previousElementSibling : null, have = $(".rt-top", dockSlot);
    if (have && have === want) return;
    if (have) { closePops(); const h = have._rt; if (h && list.contains(h)) h.before(have); else have.remove(); }
    if (want?.classList.contains("rt-top")) {
      rt._top = want; want._rt = rt; dockSlot.append(want);
      if (!noAuto && uniK !== "home" && uniK !== "math") uniK = "home"; // текст дээр дарахад «Нүүр» (Word шиг)
    } else if (uniK === "home" || uniK === "math") uniK = "insert";
    uni();
  };
  if (window.MutationObserver) new MutationObserver(() => { const t = $(".rt-top", dockSlot); if ((t && !list.contains(t._rt)) || (cur && !list.contains(cur))) setCur(cur && list.contains(cur) ? cur : null); }).observe(list, { childList: true });
  showAt();
  // «Нэмэх» цэсний таб ба хураах (˅): хураасан бол зөвхөн табууд үлдэнэ, таб дарвал дахин дэлгэгдэнэ.
  const baMin = (on) => {
    rib.classList.toggle("ba-min", on); baMinSet(on);
    const m = $("[data-ba-min]", rib), t = on ? "Цэсийг дэлгэх" : "Цэсийг хураах";
    m.setAttribute("aria-expanded", !on); m.title = t; m.setAttribute("aria-label", t); m.innerHTML = ico(on ? "up" : "down", 16);
  };
  const baTab = (k) => {
    uni(k);
  };
  const flash = (el) => { el.classList.remove("be-flash"); void el.offsetWidth; el.classList.add("be-flash"); setTimeout(() => el.classList.remove("be-flash"), 1300); };
  const inView = (el) => { const r = el.getBoundingClientRect(); if (r.top < 80 || r.top > innerHeight - 160) el.scrollIntoView({ block: "center", behavior: "smooth" }); };
  const add = (type, after, data = {}) => {
    if (list.classList.contains("be-compact")) setCompact(false);
    const b = { id: beId(), type, ...data }; const tmp = document.createElement("div"); tmp.innerHTML = beBlockHTML(b);
    const el = tmp.firstElementChild; after && list.contains(after) ? after.after(el) : list.append(el);
    mathInit(el); // хуваасан текстийн томьёо, «Томьёо» таб
    if (type === "lab") labFill(el);
    noAuto = true; setTimeout(() => { noAuto = false; }, 60);
    (el.querySelector(".be-rt, .be-h, .be-q") || el).focus?.({ preventScroll: true });
    setCur(el); flash(el); requestAnimationFrame(() => inView(el));
    return el;
  };
  // Дээш/доош: хэсэг хулганын доороо үлдэнэ (дахин дарж үргэлжлүүлэн зөөнө).
  const move = (el, dir) => {
    const sib = dir < 0 ? el.previousElementSibling : el.nextElementSibling; if (!sib) return;
    const y0 = el.getBoundingClientRect().top;
    if (dir < 0) sib.before(el); else sib.after(el);
    scrollBy(0, el.getBoundingClientRect().top - y0); flash(el); showAt();
  };
  // Байрлал солих: бүх хэсэг нэг мөр болж хураагдана (урт текст, асуулттай ч чирэхэд амар).
  const sumOf = (el) => {
    const t = el.dataset.type, v = (s) => $(s, el)?.value || "";
    const s = t === "text" ? $(".be-rt", el).innerText : t === "heading" ? v(".be-h") : t === "quiz" ? v(".be-q") : t === "cloud" ? v(".be-cloud-q") : t === "board" ? v(".be-board-t") : t === "lab" ? v(".be-lab-t") || "Виртуал лаборатори" : t === "embed" ? v(".be-embed") : $(".be-media", el)?.dataset.name || "";
    return s.replace(/\s+/g, " ").trim().slice(0, 140);
  };
  const setCompact = (on) => {
    if (on) $$(":scope > .be-block", list).forEach((el) => { let s = $(".be-sum", el); if (!s) { s = document.createElement("span"); s.className = "be-sum"; $(".be-tag", el).after(s); } s.textContent = sumOf(el) || "(хоосон)"; }); // харагдаж байхад нь (мөр таслалттай)
    list.classList.toggle("be-compact", on);
    const b = $("[data-sort]", rib); b.setAttribute("aria-pressed", on); $("span", b).textContent = on ? "Дэлгэх" : "Байрлал солих";
  };
  list.addEventListener("focusin", (e) => { const el = e.target.closest(".be-block"); if (el && el.parentElement === list) setCur(el); });
  list.addEventListener("pointerdown", (e) => { const el = e.target.closest(".be-block"); if (el && el.parentElement === list && !e.target.closest("[data-be-drag]")) setCur(el); });
  const setMedia = (el, info) => {
    const m = $(".be-media", el); m.dataset.url = info.path; m.dataset.name = info.original_name || ""; m.dataset.size = info.size || 0;
    m.innerHTML = beMediaPreview({ type: el.dataset.type, url: info.path, preview: info.url, name: info.original_name, size: info.size });
    $(".be-cap", el).hidden = false; SG.hydrateBooks?.(m);
  };
  const upload = (el, file) => {
    const type = el.dataset.type, lim = BE_LIMIT[type];
    if (file.size > lim * 1048576) { toast(`Файл хэт том: ${SG.fmtBytes(file.size)} — ${BE[type][1].toLowerCase()} ${lim} MB хүртэл`, true); return; }
    const m = $(".be-media", el); if (!$(".be-drop", m)) m.innerHTML = beDropHTML(type);
    const bar = $(".progress", m), fill = $("i", bar); bar.hidden = false; fill.style.width = "3%";
    const x = new XMLHttpRequest(), fd = new FormData(); fd.append("file", file);
    x.open("POST", "/api/me/files?visibility=private" + filesQ()); x.setRequestHeader("Authorization", "Bearer " + Auth.token);
    x.upload.onprogress = (e) => { if (e.lengthComputable) fill.style.width = Math.max(3, Math.round(e.loaded / e.total * 100)) + "%"; };
    x.onload = () => { let d = null; try { d = JSON.parse(x.responseText); } catch {} bar.hidden = true;
      if (x.status >= 300) return toast(d?.error || "Байршуулж чадсангүй", true);
      setMedia(el, d); toast(d.status === "processing" ? "Байршуулагдлаа — видеог боловсруулж байна" : "Байршуулагдлаа ✓"); library = null; };
    x.onerror = () => { bar.hidden = true; toast("Сүлжээний алдаа — дахин оролдоно уу", true); };
    x.send(fd);
  };
  const pick = (el) => { target = el; fileIn.accept = BE_ACCEPT[el.dataset.type] || ""; fileIn.value = ""; fileIn.click(); };
  fileIn.onchange = () => { if (fileIn.files[0] && target) upload(target, fileIn.files[0]); };

  // Дуу бичих (микрофон → webm).
  let rec = null;
  const record = async (el, btn) => {
    if (rec) { rec.stop(); return; }
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { toast("Микрофон ашиглах зөвшөөрөл өгнө үү", true); return; }
    const chunks = [], mr = new MediaRecorder(stream); rec = mr; const t0 = Date.now();
    btn.classList.add("rec-on"); const tick = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000); btn.textContent = `■ Зогсоох ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }, 500);
    mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    mr.onstop = () => { clearInterval(tick); stream.getTracks().forEach((t) => t.stop()); rec = null;
      const blob = new Blob(chunks, { type: mr.mimeType || "audio/webm" }), ext = (mr.mimeType || "").includes("mp4") ? "m4a" : "webm";
      upload(el, new File([blob], `bichleg-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.${ext}`, { type: blob.type })); };
    mr.start();
  };

  // Харуулах нөхцөлийн сонголт: энэ хэсгээс ӨМНӨХ асуултууд (асуултын хэсэг, видеон доторх асуулт).
  const condFill = (el) => {
    const sel = $(".be-if", el); if (!sel) return;
    const cur = sel.dataset.v || "", opts = [];
    for (const b of $$(":scope > .be-block", list)) {
      if (b === el) break;
      if (b.dataset.type === "quiz") opts.push([b.dataset.id, "❓ " + ($(".be-q", b)?.value.trim().slice(0, 50) || "Асуулт")]);
      $$(".be-cue", b).forEach((c) => opts.push([c.dataset.id, "🎬 " + ($(".be-cue-q", c)?.value.trim().slice(0, 50) || "Видеоны асуулт")]));
    }
    sel.innerHTML = `<option value="">Үргэлж харагдана</option>` + opts.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join("");
    sel.value = opts.some(([v]) => v === cur) ? cur : "";
    $(".be-if-when", el).hidden = !sel.value;
  };
  ["pointerdown", "focusin"].forEach((n) => box.addEventListener(n, (e) => { if (e.target.classList?.contains("be-if")) condFill(e.target.closest(".be-block")); }));
  box.addEventListener("change", (e) => { if (e.target.classList?.contains("be-if")) { e.target.dataset.v = e.target.value; $(".be-if-when", e.target.closest(".be-block")).hidden = !e.target.value; } });
  // Хадгалахад: хэсэг бүрт нөхцөл (show_if), видеонд доторх асуултууд (cues).
  const beExtras = (el, o) => {
    if (!o) return o;
    condFill(el);
    const sel = $(".be-if", el); if (sel?.value) o.show_if = { block: sel.value, when: $(".be-if-when", el).value };
    if (o.type === "video") o.cues = $$(".be-cue", el).map((c) => {
      const at = cueSec($(".be-cue-at", c).value);
      if (c.dataset.raw) { try { return { id: c.dataset.id, at, quiz: JSON.parse(c.dataset.raw) }; } catch { return null; } }
      const rows = $$(".be-cue-opts .be-opt", c).map((r) => ({ t: $(".be-cue-o", r).value.trim(), ok: $("input[type=radio]", r).checked })).filter((r) => r.t);
      const question = $(".be-cue-q", c).value.trim(); if (!question && !rows.length) return null;
      return { id: c.dataset.id, at, quiz: { kind: "single", question, options: rows.map((r) => r.t), correct: [Math.max(0, rows.findIndex((r) => r.ok))], explain: $(".be-cue-ex", c).value.trim() } };
    }).filter(Boolean);
    return o;
  };
  // Асуултын одоогийн утгууд (төрлөөс хамаарна).
  const quizOf = (el) => {
    const kind = $(".be-qkind", el).value, qi = $(".be-qimg", el);
    const q = { kind, question: $(".be-q", el).value.trim(), points: +$(".be-points", el).value || 1, explain: $(".be-ex", el).value, image: qi.dataset.url || "" };
    const lv = $(".be-level", el)?.value; if (lv) q.level = lv;
    const hints = ($(".be-hints", el)?.value || "").split("|").map((h) => h.trim()).filter(Boolean).slice(0, 3); if (hints.length) q.hints = hints;
    if (kind === "order") q.options = $$(".be-ans", el).map((i) => i.value);
    if (kind === "group") { const R = $$(".be-rr", el).map((i) => i.value.trim()), cats = []; q.options = $$(".be-l", el).map((i) => i.value); q.correct = R.map((r) => { let k = cats.findIndex((c) => c.toLowerCase() === r.toLowerCase()); if (k < 0) { cats.push(r); k = cats.length - 1; } return k; }); q.left = cats; }
    if (kind === "single" || kind === "multi") { const opts = $$(".be-opts .be-opt", el); q.options = opts.map((o) => $(".be-opt-t", o).value); q.correct = opts.map((o, i) => ($("input", o).checked ? i : -1)).filter((i) => i >= 0); q.multi = kind === "multi"; }
    if (kind === "text") q.answers = $$(".be-ans", el).map((i) => i.value);
    if (kind === "match") { q.left = $$(".be-l", el).map((i) => i.value); q.right = $$(".be-rr", el).map((i) => i.value); }
    if (kind === "image" && qi.dataset.x !== "" && qi.dataset.x != null) q.spot = { x: +qi.dataset.x, y: +qi.dataset.y, r: +($(".be-r", el)?.value || 8) };
    return q;
  };
  const drawSpot = (el) => {
    const qi = $(".be-qimg", el), wrap = $(".be-spotwrap", qi); if (!wrap || qi.dataset.x === "" || qi.dataset.x == null) return;
    const r = +($(".be-r", el)?.value || 8); let dot = $(".be-spot", wrap);
    if (!dot) { dot = document.createElement("i"); dot.className = "be-spot"; wrap.append(dot); }
    Object.assign(dot.style, { left: qi.dataset.x + "%", top: qi.dataset.y + "%", width: r * 2 + "%", height: r * 2 + "%" });
  };
  const uploadQimg = (el, file) => {
    if (!file) return;
    if (file.size > BE_LIMIT.image * 1048576) return toast(`Зураг ${BE_LIMIT.image} MB хүртэл`, true);
    const qi = $(".be-qimg", el), bar = $(".progress", qi); if (bar) bar.hidden = false;
    const x = new XMLHttpRequest(), fd = new FormData(); fd.append("file", file);
    x.open("POST", "/api/me/files?visibility=private" + filesQ()); x.setRequestHeader("Authorization", "Bearer " + Auth.token);
    x.upload.onprogress = (e) => { if (bar && e.lengthComputable) $("i", bar).style.width = Math.round(e.loaded / e.total * 100) + "%"; };
    x.onload = () => { let d = null; try { d = JSON.parse(x.responseText); } catch {} if (x.status >= 300) return toast(d?.error || "Байршуулж чадсангүй", true);
      qi.dataset.url = d.path; qi.dataset.preview = d.url; qi.dataset.x = ""; qi.innerHTML = qimgHTML($(".be-qkind", el).value, d.url, null); library = null; };
    x.onerror = () => toast("Сүлжээний алдаа", true);
    x.send(fd);
  };
  // Excel/CSV-ээс асуултууд → засварлагчийн төгсгөлд нэмнэ (хадгалахаас өмнө шалгаж болно).
  const importXlsx = async (input) => {
    const file = input.files[0]; if (!file) return;
    try {
      const fd = new FormData(); fd.append("file", file);
      const d = await api("/api/me/quiz-import", { method: "POST", body: fd });
      d.blocks.forEach((b) => add("quiz", null, { quiz: b.quiz }));
      d.problems ||= []; d.warnings ||= [];
      toast(`${d.blocks.length} асуулт нэмэгдлээ${d.problems.length ? ` · ${d.problems.length} мөр алгассан` : ""}${d.warnings.length ? ` · ${d.warnings.length} мөр түвшингүй` : ""}`);
      if (d.problems.length || d.warnings.length) alert([d.problems.length ? "Дараах мөрүүдийг алгаслаа:\n\n" + d.problems.join("\n") : "",
        d.warnings.length ? "Дараах мөрүүдийг түвшингүй оруулав (засварлагч дээр түвшнийг сонгоно уу):\n\n" + d.warnings.join("\n") : ""].filter(Boolean).join("\n\n"));
    } catch (e) { toast(e.message, true); }
  };
  // ---- Word шиг текст: сүүлийн сонголтыг хадгална (жагсаалтаас сонгох, өнгө дарахад алдагдахгүй) ----
  let rtRange = null, rtTarget = null;
  const rtOf = (n) => { const top = n.closest(".rt-top"); return top?._rt || top?.nextElementSibling; };
  const topOf = (rt) => rt._top || rt.previousElementSibling;
  const onSel = () => {
    if (!box.isConnected) return document.removeEventListener("selectionchange", onSel);
    const g = getSelection(); if (!g.rangeCount) return;
    const r = g.getRangeAt(0), n = r.commonAncestorContainer, rt = (n.nodeType === 1 ? n : n.parentElement)?.closest(".be-rt");
    if (!rt || !box.contains(rt)) return;
    rtRange = r.cloneRange(); rtRange._rt = rt; syncBar(rt);
  };
  document.addEventListener("selectionchange", onSel);
  const restore = (rt) => {
    if (document.activeElement !== rt) rt.focus({ preventScroll: true });
    const g = getSelection();
    if (rtRange?._rt === rt && rt.contains(rtRange.startContainer)) { g.removeAllRanges(); g.addRange(rtRange); }
    else if (!g.rangeCount || !rt.contains(g.anchorNode)) { const r = document.createRange(); r.selectNodeContents(rt); r.collapse(false); g.removeAllRanges(); g.addRange(r); }
  };
  const rtCell = (rt) => { const n = rtRange?._rt === rt ? rtRange.startContainer : null, el = n && (n.nodeType === 1 ? n : n.parentElement), c = el?.closest("td,th"); return c && rt.contains(c) ? c : null; };
  const syncBar = (rt) => {
    const top = topOf(rt); if (!top?.classList.contains("rt-top")) return;
    if (rt.contains(getSelection().anchorNode)) {
      for (const b of $$("[data-cmd]", top)) { const c = b.dataset.cmd; if (/^(bold|italic|underline|superscript|subscript|insertUnorderedList|insertOrderedList|justify\w+)$/.test(c)) { let s = false; try { s = document.queryCommandState(c); } catch {} b.classList.toggle("on", s); } }
      let fb = ""; try { fb = String(document.queryCommandValue("formatBlock") || "").toLowerCase(); } catch {}
      $("[data-rt-block]", top).value = ["h2", "h3", "h4", "blockquote", "pre"].includes(fb) ? fb : "p";
    }
    $('[data-ctx="table"]', top).hidden = !rtCell(rt);
    $('[data-ctx="img"]', top).hidden = !$("img.rt-sel", rt);
  };
  // Догол: жагсаалтад дэд түвшин, бусад үед мөрийн зүүн зай (2em-ээр).
  const indent = (rt, dir) => {
    const at = () => { const n = getSelection().anchorNode; return n && (n.nodeType === 1 ? n : n.parentElement); };
    if (at()?.closest("li") && rt.contains(at().closest("li"))) return document.execCommand(dir);
    let blk = at()?.closest("p,div,h2,h3,h4,blockquote,pre");
    if (!blk || blk === rt || !rt.contains(blk)) { document.execCommand("formatBlock", false, "p"); blk = at()?.closest("p,div,h2,h3,h4,blockquote,pre"); }
    if (!blk || blk === rt || !rt.contains(blk)) return;
    const n = Math.max(0, Math.min(12, (parseFloat(blk.style.marginLeft) || 0) + (dir === "indent" ? 2 : -2)));
    blk.style.marginLeft = n ? n + "em" : "";
  };
  const exec = (cmd, rt, val) => {
    restore(rt);
    document.execCommand("styleWithCSS", false, true);
    if (cmd === "quote") document.execCommand("formatBlock", false, "blockquote");
    else if (cmd === "link") { const u = prompt("Холбоос (https://…)"); if (u && /^https?:\/\//.test(u.trim())) document.execCommand("createLink", false, u.trim()); else if (u) toast("Холбоос https://-ээр эхлэх ёстой", true); }
    else if (cmd === "indent" || cmd === "outdent") indent(rt, cmd);
    else if (cmd === "removeFormat") { document.execCommand("removeFormat"); document.execCommand("unlink"); }
    else document.execCommand(cmd, false, val);
    eqTouch(rt); syncBar(rt);
  };
  // Өнгө арилгах: түр өнгө тавиад тэр өнгөтэй бүх загварыг хасна.
  const clearColor = (rt, kind) => {
    exec(kind === "fore" ? "foreColor" : "hiliteColor", rt, "#010203");
    const prop = kind === "fore" ? "color" : "background-color";
    $$("[style]", rt).forEach((x) => { if (x.style.getPropertyValue(prop).replace(/\s/g, "") === "rgb(1,2,3)") { x.style.removeProperty(prop); if (!x.getAttribute("style")) x.removeAttribute("style"); if (x.tagName === "SPAN" && !x.attributes.length) x.replaceWith(...x.childNodes); } });
    $$("font[color='#010203']", rt).forEach((f) => f.replaceWith(...f.childNodes));
  };
  const closePops = () => $$(".rt-pop", box).forEach((p) => { p._btn?.setAttribute("aria-expanded", "false"); p.remove(); });
  // Цонх дарсан товчны доор (.rt-top дотор; цэс хэвтээ гүйлгэгдсэн, бүлэг дотор байсан ч зөв байрлана).
  const openPop = (btn, html) => {
    const top = btn.closest(".rt-top"), open = $(".rt-pop", top);
    closePops(); if (open?._btn === btn) return null;
    const p = document.createElement("div"); p.className = "rt-pop"; p.innerHTML = html; p._btn = btn;
    top.append(p);
    const tr = top.getBoundingClientRect(), br = btn.getBoundingClientRect();
    p.style.left = Math.max(0, Math.min(br.left - tr.left, top.clientWidth - p.offsetWidth)) + "px"; p.style.top = br.bottom - tr.top + 6 + "px";
    if (btn.hasAttribute("aria-haspopup")) btn.setAttribute("aria-expanded", "true");
    return p;
  };
  const palHTML = (kind) => `<div class="rt-sws">${(kind === "fore" ? RT_FORE : RT_BACK).map((c) => `<button type="button" data-color="${c}" data-kind="${kind}" style="background:${c}" title="${c}" aria-label="${c}"></button>`).join("")}</div>
    <button type="button" class="rt-none" data-color="" data-kind="${kind}">${kind === "fore" ? "Анхны өнгө" : "Тодруулга арилгах"}</button>`;
  // Мөр хоорондын зай (line-height), догол мөрийн дараах зай (margin-bottom) — сонгосон догол мөрүүдэд.
  const RT_LH = ["1", "1.15", "1.5", "2", "2.5", "3"], RT_PM = [["0", "Байхгүй"], ["0.4em", "Бага"], ["0.8em", "Дунд"], ["1.6em", "Их"]];
  const spacingHTML = () => `<div class="rt-menu"><b>Мөр хоорондын зай</b><div>${RT_LH.map((v) => `<button type="button" data-lh="${v}">${v.replace(".", ",")}</button>`).join("")}<button type="button" data-lh="">Анхны</button></div>
    <b>Догол мөрийн дараах зай</b><div>${RT_PM.map(([v, t]) => `<button type="button" data-pm="${v}">${t}</button>`).join("")}<button type="button" data-pm="">Анхны</button></div></div>`;
  const RT_BLK = "p,div,h2,h3,h4,li,blockquote,pre";
  const selBlocks = (rt) => {
    restore(rt);
    const g = getSelection(), r = g.rangeCount && g.getRangeAt(0);
    let bs = r ? $$(RT_BLK, rt).filter((b) => r.intersectsNode(b) && !b.querySelector(RT_BLK)) : [];
    if (!bs.length) { // догол мөргүй (шууд) текст: эхлээд догол мөр болгоно
      document.execCommand("formatBlock", false, "p");
      const n = getSelection().anchorNode, b = (n && (n.nodeType === 1 ? n : n.parentElement))?.closest(RT_BLK);
      bs = b && b !== rt && rt.contains(b) ? [b] : [];
    }
    return bs;
  };
  const spacing = (rt, prop, v) => {
    selBlocks(rt).forEach((b) => { b.style[prop] = v; if (!b.getAttribute("style")) b.removeAttribute("style"); });
    syncBar(rt);
  };
  const markSpacing = (rt, pop) => {
    const n = rtRange?._rt === rt ? rtRange.startContainer : null, b = (n && (n.nodeType === 1 ? n : n.parentElement))?.closest(RT_BLK);
    const cur = b && rt.contains(b) && b !== rt ? b : null;
    $$("[data-lh]", pop).forEach((x) => x.classList.toggle("on", (cur?.style.lineHeight || "") === x.dataset.lh));
    $$("[data-pm]", pop).forEach((x) => x.classList.toggle("on", (cur?.style.marginBottom || "") === x.dataset.pm.replace(/^0$/, "0px")));
  };
  const gridHTML = () => `<div class="rt-grid">${Array.from({ length: 48 }, (_, i) => `<i data-grid="${Math.floor(i / 8) + 1}x${(i % 8) + 1}"></i>`).join("")}</div><small class="rt-grid-l">Хүснэгтийн хэмжээ</small>`;
  const insertTable = (rt, r, c) => {
    restore(rt); document.execCommand("insertHTML", false, `<table data-new="1"><tbody>${`<tr>${"<td><br></td>".repeat(c)}</tr>`.repeat(r)}</tbody></table><p><br></p>`);
    const t = $("table[data-new]", rt); if (!t) return;
    t.removeAttribute("data-new"); const g = getSelection(), rg = document.createRange(); rg.selectNodeContents(t.querySelector("td")); rg.collapse(true); g.removeAllRanges(); g.addRange(rg); // курсор эхний нүдэнд
  };
  // ---- Томьёо (LaTeX): засварлагчид засагдахгүй атом (KaTeX), дарахад засах цонх; ribbon-ы «Томьёо» таб ----
  // Атомыг зөвхөн байранд нь өөрчилнө (зангилаа хэвээр) — хөтчийн Ctrl+Z түүхийг эвдэхгүй. Хуулсан, чирсэн, Word-ийн
  // командаар хуулбарлагдсан атом шинэ зангилаа тул eqDone-д байхгүй → дахин зурагдана.
  const eqDone = new WeakSet();
  let kWait = null, kFail = false, eq = null, eqT = 0;
  const kx = () => (window.katex?.render ? window.katex : null);
  const drawAtom = (a, k = kx()) => {
    const tex = a.getAttribute("data-tex") || "", d = a.classList.contains("rt-eq-d");
    a.removeAttribute("style"); a.setAttribute("contenteditable", "false"); a.setAttribute("role", "img");
    a.setAttribute("aria-label", "Томьёо: " + tex); a.title = "Томьёо — засах бол дарна уу";
    if (k) { try { k.render(tex, a, { ...SG.KATEX_OPT, displayMode: d, output: "html" }); } catch (e) { a.textContent = tex; a.title = e?.message || a.title; } a.dataset.r = "1"; }
    else { a.textContent = tex; a.removeAttribute("data-r"); } // KaTeX ачаалагдтал TeX-ээрээ
    eqDone.add(a);
  };
  const drawPv = (root, k) => $$("[data-pv]:not([data-pvd])", root).forEach((el) => { try { k.render(el.dataset.pv, el, { ...SG.KATEX_OPT, displayMode: false, output: "html" }); el.dataset.pvd = "1"; } catch {} });
  const withK = (fn) => { const k = kx(); if (k) return fn(k); if (!kFail) SG.katexLib().then(fn, () => { kFail = true; }); };
  const mathPane = (pane) => withK((k) => drawPv(pane, k)); // «Томьёо» табын товчны дүрс (ачаалагдтал Unicode)
  // Хадгалсан/буулгасан <span class="rt-math">TeX</span> → атом (байранд нь), зураагүй атомуудыг зурна.
  const mathInit = (root) => {
    for (const s of $$("span.rt-math", root)) {
      if (!s.closest(".be-rt")) continue;
      const tex = s.getAttribute("data-tex") ?? s.textContent, d = s.classList.contains("rt-math-d");
      for (const at of [...s.attributes]) s.removeAttribute(at.name);
      s.className = d ? "rt-eq rt-eq-d" : "rt-eq"; s.setAttribute("data-tex", tex); s.textContent = tex;
    }
    const k = kx(), todo = $$(".rt-eq", root).filter((a) => !eqDone.has(a) || (k && !a.dataset.r));
    todo.forEach((a) => drawAtom(a, k));
    if (!k && todo.length && !kFail) kWait ||= SG.katexLib().then((kk) => $$(".rt-eq", box).forEach((a) => drawAtom(a, kk)), () => { kFail = true; });
    $$('[data-rt-pane="math"]:not([hidden])', root).forEach(mathPane);
  };
  // Word-ийн команд (тод, өнгө, хэлбэр арилгах…) сонголт доторх атомыг хөндсөн байж болзошгүй — дахин зурна.
  const eqTouch = (rt) => {
    const g = getSelection(), r = g.rangeCount && !g.isCollapsed ? g.getRangeAt(0) : null;
    if (r) $$(".rt-eq", rt).forEach((a) => { if (r.intersectsNode(a)) eqDone.delete(a); });
    mathInit(rt);
  };
  // Таб солих: хэрэглэгч сонговол бүх текст хэсгийн цэс нэг табтай (нэг ribbon шиг) ба хөтөчид хадгалагдана.
  const setTab = (top, k, save) => {
    const tops = save ? $$(".rt-top", box) : [top];
    for (const t of tops) {
      $$("[data-rt-tab]", t).forEach((b) => { const on = b.dataset.rtTab === k; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
      $$("[data-rt-pane]", t).forEach((p) => { p.hidden = p.dataset.rtPane !== k; });
      if (k === "math") mathPane($('[data-rt-pane="math"]', t));
    }
    if (save) rtTabSet(k);
    closePops();
  };
  const eqMenuHTML = () => `<div class="rt-menu rt-eqmenu" role="menu" aria-label="Томьёоны байрлал"><button type="button" role="menuitem" data-rt-eq="i">Мөр доторх томьёо</button><button type="button" role="menuitem" data-rt-eq="d">Тусдаа мөрөнд, голлуулсан</button></div>`;
  // Бүтэц: сонгосон текст загварын {…}-д орно. Бэлэн томьёо (data-tex-raw): яг байгаагаар нь.
  const tplHTML = (key) => {
    const s = EQ_SUBJ.find((x) => x[0] === key), g = s || EQ_TPL.find((x) => x[0] === key); if (!g) return "";
    return `<div class="rt-gal${s ? " rt-gal-subj" : ""}"${s ? ` data-k="${key}"` : ""} role="menu" aria-label="${g[1]}"><b>${s ? g[1] + " — бэлэн томьёо" : g[1]}</b><div>${g[4].map(([tex, n]) => `<button type="button" role="menuitem" data-tex-ins="${esc(tex)}"${s ? " data-tex-raw" : ""} title="${esc(n)}" aria-label="${esc(n)}"><span class="rt-gal-pv" data-pv="${esc(tex)}">${esc(tex)}</span><small>${esc(n)}</small></button>`).join("")}</div></div>`;
  };
  const symAllHTML = () => `<div class="rt-symall" role="menu" aria-label="Тэмдэгт">${EQ_SYM.map(([cat, xs]) => `<b>${cat}</b><div class="rt-syms">${xs.map(eqSymBtn).join("")}</div>`).join("")}</div>`;
  const eqBoxHTML = (edit, d) => `<div class="rt-eqd-head"><b>${ico("sigma", 16)}${edit ? "Томьёо засах" : "Шинэ томьёо"}</b>
      <span class="rt-seg" role="group" aria-label="Томьёоны байрлал"><button type="button" data-eq-mode="i" aria-pressed="${!d}">Мөр дотор</button><button type="button" data-eq-mode="d" aria-pressed="${d}">Тусдаа мөрөнд</button></span></div>
    <textarea class="rt-eqd-tex" rows="3" maxlength="${EQ_MAX}" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Томьёоны LaTeX код" placeholder="LaTeX код — жишээ нь: x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}"></textarea>
    <div class="rt-eqd-prev" aria-label="Урьдчилан харах"></div><p class="rt-eqd-err" role="alert"></p>
    <div class="rt-eqd-acts">${edit ? `<button type="button" class="btn btn-danger btn-sm" data-eq-del>${ico("trash", 15)}Устгах</button>` : ""}<span class="rt-eqd-hint muted small">Ctrl+Enter — ${edit ? "хадгалах" : "оруулах"} · Esc — болих · «Бүтэц», «Тэмдэгт» товч кодод нэмэгдэнэ</span>
      <button type="button" class="btn btn-ghost btn-sm" data-eq-cancel>Болих</button><button type="button" class="btn btn-gold btn-sm" data-eq-ok>${edit ? "Хадгалах" : "Оруулах"}</button></div>`;
  // Курсорын яг өмнөх атом (Alt+= дарахад түүнийг засна); сонголт яг нэг томьёо бол тэр атом.
  const atomAt = (r) => {
    const n = r.startContainer, p = n.nodeType === 1 ? n.childNodes[r.startOffset - 1] : r.startOffset === 0 ? n.previousSibling : null;
    return p?.nodeType === 1 && p.classList.contains("rt-eq") ? p : null;
  };
  const soleAtom = (r, rt) => {
    const hit = $$(".rt-eq", rt).filter((a) => r.intersectsNode(a)); if (hit.length !== 1) return null;
    const rest = r.cloneContents(); rest.querySelectorAll(".rt-eq").forEach((a) => a.remove());
    return rest.textContent.trim() ? null : hit[0];
  };
  // Курсорын араас догол мөрийн төгсгөл хүртэл юу ч байхгүй эсэх (тэгвэл атомын араас зай — курсор гаргахад).
  const atLineEnd = (rt, r) => {
    const n = r.endContainer, el = n.nodeType === 1 ? n : n.parentElement, b = el?.closest("p,div,li,h2,h3,h4,blockquote,pre,td,th");
    const end = b && b !== rt && rt.contains(b) ? b : rt, t = document.createRange();
    t.setStart(r.endContainer, r.endOffset); t.setEnd(end, end.childNodes.length);
    const f = t.cloneContents(); return !f.textContent.trim() && !f.querySelector("img,table,.rt-eq");
  };
  const eqPreview = (now) => { clearTimeout(eqT); if (now) eqDraw(); else eqT = setTimeout(eqDraw, 160); };
  const eqDraw = () => {
    if (!eq) return;
    const { pv, er } = eq, tex = eq.ta.value.trim(), k = kx(), cur = eq;
    er.textContent = ""; pv.classList.toggle("rt-eqd-d", eq.d); pv.classList.remove("rt-eqd-raw");
    if (!tex) { pv.innerHTML = `<span class="muted small">Томьёо энд урьдчилан харагдана</span>`; return; }
    if (!k) {
      pv.textContent = tex; pv.classList.add("rt-eqd-raw");
      if (kFail) { er.textContent = "Томьёо харуулах сан ачаалагдсангүй — томьёо TeX кодоороо хадгалагдана."; return; }
      SG.katexLib().then(() => { if (eq === cur) eqDraw(); }, (e) => { kFail = true; if (eq === cur) er.textContent = e.message; });
      return;
    }
    try { k.render(tex, pv, { ...SG.KATEX_OPT, displayMode: eq.d, throwOnError: true }); }
    catch (e) { pv.textContent = tex; pv.classList.add("rt-eqd-raw"); er.textContent = "Алдаатай томьёо: " + String(e?.message || "").replace(/^KaTeX parse error:\s*/, ""); }
  };
  const eqClose = (back) => {
    if (!eq) return;
    const { rt, el, atom, range } = eq; eq = null; clearTimeout(eqT);
    el.remove(); atom?.classList.remove("rt-eq-on");
    if (!back || !rt.isConnected) return;
    rt.focus({ preventScroll: true }); // курсорыг цонх нээхээс өмнөх байрлалд (засварласан бол томьёоны араас)
    const g = getSelection(), r = document.createRange();
    if (atom && rt.contains(atom)) { r.setStartAfter(atom); r.collapse(true); }
    else if (range && rt.contains(range.startContainer) && rt.contains(range.endContainer)) { r.setStart(range.startContainer, range.startOffset); r.setEnd(range.endContainer, range.endOffset); }
    else { r.selectNodeContents(rt); r.collapse(false); }
    g.removeAllRanges(); g.addRange(r);
  };
  // o.atom — засах атом; o.tpl — загвар/тэмдэгтээр нээх; o.d — тусдаа мөрөнд; o.key — Alt+= (курсорын өмнөх атомыг засна).
  const eqOpen = (rt, o = {}) => {
    if (!rt) return;
    if (eq && eq.rt === rt && !eq.atom && !o.atom && o.tpl == null && eq.el.isConnected) { // шинэ томьёоны цонх аль хэдийн нээлттэй
      if (o.d != null && eq.d !== !!o.d) setMode(!!o.d);
      eq.ta.focus({ preventScroll: true }); return;
    }
    if (eq?.el.isConnected && eq.ta.value.trim() && eq.ta.value !== eq.t0) eqCommit(); // өөр томьёо руу шилжихэд бичсэн нь хадгалагдана (Word шиг)
    eqClose(false);
    const top = topOf(rt);
    let atom = o.atom || null, range = null, tex = "", d = !!o.d;
    if (!atom) {
      const r = rtRange?._rt === rt && rt.contains(rtRange.startContainer) && rt.contains(rtRange.endContainer) ? rtRange : null;
      if (r) { range = r.cloneRange(); atom = r.collapsed ? (o.key ? atomAt(r) : null) : (o.tpl == null ? soleAtom(r, rt) : null); }
    }
    if (atom) { tex = atom.getAttribute("data-tex") || ""; d = atom.classList.contains("rt-eq-d"); atom.classList.add("rt-eq-on"); range = null; }
    else { // сонгосон текст TeX болж орно (оруулахад сонголтыг орлоно); сонголт доторх томьёо — TeX-ээрээ
      let sel = "";
      if (o.raw && range) range.collapse(false); // бэлэн томьёо сонгосон текстийг орлохгүй (араас нь орно)
      if (range && !range.collapsed) { const fr = range.cloneContents(); fr.querySelectorAll(".rt-eq").forEach((a) => a.replaceWith(" " + (a.getAttribute("data-tex") || "") + " ")); sel = fr.textContent.replace(/\s+/g, " ").trim().slice(0, EQ_MAX); }
      tex = o.tpl != null ? eqFill(o.tpl, sel) : sel;
    }
    const el = document.createElement("div"); el.className = "rt-eqd"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", atom ? "Томьёо засах" : "Шинэ томьёо");
    el.innerHTML = eqBoxHTML(!!atom, d);
    $(".rt-ribbon", top).after(el);
    const ta = $(".rt-eqd-tex", el); ta.value = tex; // TeX зөвхөн value-д (innerHTML-д биш)
    eq = { rt, el, ta, atom, range, d, t0: tex, pv: $(".rt-eqd-prev", el), er: $(".rt-eqd-err", el) };
    setTab(top, "math", false);
    ta.focus({ preventScroll: true }); ta.setSelectionRange(tex.length, tex.length);
    eqPreview(true);
  };
  const setMode = (d) => { if (!eq) return; eq.d = d; $$("[data-eq-mode]", eq.el).forEach((b) => b.setAttribute("aria-pressed", (b.dataset.eqMode === "d") === d)); eqPreview(true); };
  const eqCommit = () => {
    if (!eq) return;
    const { rt, atom, d } = eq, tex = eq.ta.value.replace(/\u00a0/g, " ").trim();
    if (!rt.isConnected) return eqClose(false);
    if (tex.length > EQ_MAX) return toast(`Томьёо хэт урт байна (${EQ_MAX} тэмдэгт хүртэл)`, true);
    if (!tex) return atom ? eqDel() : eqClose(true);
    if (atom && rt.contains(atom)) { // засах: байранд нь
      atom.setAttribute("data-tex", tex); atom.classList.toggle("rt-eq-d", d); drawAtom(atom);
      eqClose(true); syncBar(rt); return;
    }
    // Шинэ: цонх нээхээс өмнөх курсорын байрлалд insertHTML-ээр (Ctrl+Z-ээр буцаагдана)
    const r = eq.range && rt.contains(eq.range.startContainer) && rt.contains(eq.range.endContainer) ? eq.range : null;
    eqClose(false);
    rt.focus({ preventScroll: true });
    const g = getSelection();
    if (r) { g.removeAllRanges(); g.addRange(r); } else restore(rt);
    const cur = g.rangeCount ? g.getRangeAt(0) : null;
    const html = mathSpan(tex, d).outerHTML + (cur && atLineEnd(rt, cur) ? "\u00a0" : "");
    let ok = false; try { ok = document.execCommand("insertHTML", false, html); } catch {}
    if (!ok) { // insertHTML дэмжээгүй хөтөч — гараар
      const rg = g.rangeCount && rt.contains(g.getRangeAt(0).startContainer) ? g.getRangeAt(0) : null, s = mathSpan(tex, d);
      if (rg) { rg.deleteContents(); rg.insertNode(s); rg.setStartAfter(s); rg.collapse(true); g.removeAllRanges(); g.addRange(rg); } else rt.append(s);
    }
    mathInit(rt); syncBar(rt);
  };
  const eqDel = () => {
    if (!eq) return;
    const { rt, atom } = eq; eqClose(false);
    if (!atom || !rt.contains(atom)) return;
    rt.focus({ preventScroll: true });
    const g = getSelection(), r = document.createRange(); r.selectNode(atom); g.removeAllRanges(); g.addRange(r);
    let ok = false; try { ok = document.execCommand("delete"); } catch {} // Ctrl+Z-ээр буцаагдана
    if (!ok || rt.contains(atom)) atom.remove();
    syncBar(rt);
  };
  // «Бүтэц», «Тэмдэгт» товч: нээлттэй цонхны кодод курсорын байрлалд; цонхгүй бол тэр загвартай шинэ томьёо.
  const texIns = (rt, tpl, raw) => { // raw: бэлэн томьёо — сонголтод шигтгэхгүй, яг байгаагаар нь
    if (!rt) return;
    if (eq && eq.rt === rt && eq.el.isConnected) {
      const ta = eq.ta, s = ta.selectionStart, e = ta.selectionEnd, ins = raw ? tpl : eqFill(tpl, ta.value.slice(s, e));
      const was = ta.value; ta.focus({ preventScroll: true }); ta.setSelectionRange(s, e);
      try { document.execCommand("insertText", false, ins); } catch {} // кодын Ctrl+Z-д орно
      if (ta.value === was) ta.setRangeText(ins, s, e, "end"); // дэмжээгүй хөтөч
      eqPreview(true); return;
    }
    eqOpen(rt, { tpl, raw });
  };
  box.addEventListener("focusin", (e) => { if (e.target.closest?.(".be-rt")) document.execCommand("defaultParagraphSeparator", false, "p"); }); // Enter → <p> (догол мөрийн зай)
  const tableOp = (rt, op) => {
    const cell = rtCell(rt); if (!cell) return;
    const tr = cell.parentElement, table = cell.closest("table"), ci = [...tr.children].indexOf(cell), rows = [...table.rows];
    if (op === "row+") { const nr = tr.cloneNode(true); [...nr.cells].forEach((x) => (x.innerHTML = "<br>")); tr.after(nr); }
    else if (op === "row-") { if (rows.length > 1) tr.remove(); else table.remove(); }
    else if (op === "col+") rows.forEach((r) => { const x = r.cells[Math.min(ci, r.cells.length - 1)], n = document.createElement(x?.tagName === "TH" ? "th" : "td"); n.innerHTML = "<br>"; if (x) x.after(n); else r.append(n); });
    else if (op === "col-") { if (tr.cells.length > 1) rows.forEach((r) => r.cells[ci]?.remove()); else table.remove(); }
    else if (op === "head") [...table.rows[0].cells].forEach((x) => { const n = document.createElement(x.tagName === "TH" ? "td" : "th"); n.innerHTML = x.innerHTML; for (const a of ["colspan", "rowspan"]) if (x.getAttribute(a)) n.setAttribute(a, x.getAttribute(a)); x.replaceWith(n); });
    else if (op === "del") table.remove();
    rtRange = null; syncBar(rt);
  };
  // Текст доторх зураг: байрлалд нь түр дүрс тавьж, хуулагдсаны дараа жинхэнэ зураг болно.
  const PIX = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
  const send = (file) => new Promise((ok, fail) => {
    const x = new XMLHttpRequest(), fd = new FormData(); fd.append("file", file);
    x.open("POST", "/api/me/files?visibility=private" + filesQ()); x.setRequestHeader("Authorization", "Bearer " + Auth.token);
    x.onload = () => { let d = null; try { d = JSON.parse(x.responseText); } catch {} if (x.status < 300 && d) ok(d); else fail(new Error(d?.error || "Байршуулж чадсангүй")); };
    x.onerror = () => fail(new Error("Сүлжээний алдаа — дахин оролдоно уу")); x.send(fd);
  });
  const rtImage = (rt, file) => {
    if (file.size > BE_LIMIT.image * 1048576) return toast(`Зураг ${BE_LIMIT.image} MB хүртэл`, true);
    const key = beId(); restore(rt);
    document.execCommand("insertHTML", false, `<img src="${PIX}" data-up="${key}" class="rt-uploading" alt="">`);
    send(file).then((d) => { const im = $(`img[data-up="${key}"]`, rt); if (!im) return; im.src = d.url; im.removeAttribute("data-up"); im.classList.remove("rt-uploading"); library = null; })
      .catch((err) => { $(`img[data-up="${key}"]`, rt)?.remove(); toast(err.message, true); });
  };
  $(".be-rtimg", box).onchange = (e) => { [...e.target.files].forEach((f) => rtTarget && rtImage(rtTarget, f)); e.target.value = ""; };
  // Текстийг курсорын байрлалаар хувааж (үлдсэнийг шинэ текст хэсэг болгож), дундаа хэсэг оруулах зай гаргана.
  const splitText = (el) => {
    const rt = $(".be-rt", el), r = rtRange?._rt === rt && rt.contains(rtRange.endContainer) ? rtRange : null;
    if (!r) return el;
    const tail = document.createRange(); tail.setStart(r.endContainer, r.endOffset); tail.setEnd(rt, rt.childNodes.length);
    const d = document.createElement("div"); d.append(tail.extractContents());
    if (d.textContent.trim() || $("img, table, hr, .rt-eq", d)) add("text", el, { html: d.innerHTML });
    return el;
  };
  // Цэсний товч дарахад текстийн сонголт (томьёоны цонх нээлттэй бол кодын курсор) алдагдахгүй.
  box.addEventListener("mousedown", (e) => { if (e.target.closest(".rt-ribbon button, .rt-pop, .rt-ctx button, .rt-eqd button")) e.preventDefault(); });
  box.addEventListener("click", (e) => {
    const t = e.target;
    if (!t.closest(".rt-pop, [data-pal], [data-rt-table], [data-rt-spacing], [data-rt-tpl], [data-rt-eqmenu], [data-rt-symall]")) closePops();
    const tab = t.closest("[data-rt-tab]"); if (tab) { if (tab.closest(".ba-dock")) uni(tab.dataset.rtTab); else setTab(tab.closest(".rt-top"), tab.dataset.rtTab, true); return; }
    // Томьёо: цэсний товчнууд, засах цонх
    const eqm = t.closest("[data-rt-eqmenu]"); if (eqm) { openPop(eqm, eqMenuHTML()); return; }
    const tpl = t.closest("[data-rt-tpl]"); if (tpl) { const p = openPop(tpl, tplHTML(tpl.dataset.rtTpl)); if (p) withK((k) => drawPv(p, k)); return; }
    const sa = t.closest("[data-rt-symall]"); if (sa) { openPop(sa, symAllHTML()); return; }
    const ti = t.closest("[data-tex-ins]"); if (ti) { const rt = rtOf(ti); if (!ti.closest(".rt-symall")) closePops(); texIns(rt, ti.dataset.texIns, ti.hasAttribute("data-tex-raw")); return; }
    const ne = t.closest("[data-rt-eq]"); if (ne) { const rt = rtOf(ne); closePops(); eqOpen(rt, { d: ne.dataset.rtEq === "d" }); return; }
    if (t.closest("[data-eq-ok]")) return eqCommit();
    if (t.closest("[data-eq-cancel]")) return eqClose(true);
    if (t.closest("[data-eq-del]")) return eqDel();
    const md = t.closest("[data-eq-mode]"); if (md) { setMode(md.dataset.eqMode === "d"); eq?.ta.focus({ preventScroll: true }); return; }
    const sp = t.closest("[data-rt-spacing]"); if (sp) { const p = openPop(sp, spacingHTML()); if (p) markSpacing(rtOf(sp), p); return; }
    const lh = t.closest("[data-lh], [data-pm]");
    if (lh) { const rt = rtOf(lh); closePops(); if (lh.dataset.lh != null) spacing(rt, "lineHeight", lh.dataset.lh); else spacing(rt, "marginBottom", lh.dataset.pm); return; }
    const pal = t.closest("[data-pal]"); if (pal) { openPop(pal, palHTML(pal.dataset.pal)); return; }
    const col = t.closest("[data-color]");
    if (col) { const rt = rtOf(col); closePops(); if (!col.dataset.color) clearColor(rt, col.dataset.kind); else exec(col.dataset.kind === "fore" ? "foreColor" : "hiliteColor", rt, col.dataset.color); return; }
    const tb = t.closest("[data-rt-table]"); if (tb) { openPop(tb, gridHTML()); return; }
    const gc = t.closest("[data-grid]"); if (gc) { const rt = rtOf(gc), [r, c] = gc.dataset.grid.split("x").map(Number); closePops(); insertTable(rt, r, c); return; }
    const ri = t.closest("[data-rt-img]"); if (ri) { rtTarget = rtOf(ri); const fi = $(".be-rtimg", box); fi.value = ""; fi.click(); return; }
    const rf = t.closest("[data-rt-file]"); if (rf) { const el = rf.closest(".be-block") || rtOf(rf)?.closest(".be-block"); pick(add("file", splitText(el))); return; }
    const op = t.closest("[data-tb]"); if (op) { tableOp(rtOf(op), op.dataset.tb); return; }
    const iw = t.closest("[data-img-w], [data-img-al], [data-img-del]");
    if (iw) {
      const rt = rtOf(iw), im = $("img.rt-sel", rt); if (!im) return;
      if (iw.dataset.imgW) im.style.width = iw.dataset.imgW + "%";
      if (iw.dataset.imgAl != null) { im.classList.remove("rt-left", "rt-right", "rt-center"); if (iw.dataset.imgAl) im.classList.add("rt-" + iw.dataset.imgAl); }
      if (iw.dataset.imgDel != null) im.remove();
      syncBar(rt); return;
    }
    const rt = t.closest(".be-rt");
    if (rt) {
      $$("img.rt-sel", rt).forEach((x) => x !== t && x.classList.remove("rt-sel"));
      const at = t.closest(".rt-eq"); if (at && rt.contains(at)) { syncBar(rt); eqOpen(rt, { atom: at }); return; } // томьёо засах
      if (t.tagName === "IMG") { t.classList.add("rt-sel"); const r = document.createRange(); r.setStartAfter(t); r.collapse(true); rtRange = r; rtRange._rt = rt; }
      syncBar(rt);
    }
  });
  box.addEventListener("mouseover", (e) => {
    const gc = e.target.closest("[data-grid]"); if (!gc) return;
    const [R, C] = gc.dataset.grid.split("x").map(Number), pop = gc.closest(".rt-pop");
    $$("[data-grid]", pop).forEach((x) => { const [r, c] = x.dataset.grid.split("x").map(Number); x.classList.toggle("on", r <= R && c <= C); });
    $(".rt-grid-l", pop).textContent = `${R} мөр × ${C} багана`;
  });
  box.addEventListener("change", (e) => {
    const s = e.target.closest("[data-rt-block], [data-rt-size]"); if (!s) return;
    const rt = rtOf(s);
    if (s.dataset.rtBlock != null) exec("formatBlock", rt, s.value);
    else if (s.value) { exec("fontSize", rt, s.value); s.value = ""; }
  });
  // Хадгалагдсан хичээлийн блокууд (самбар, үүлэн үг серверт байгаа эсэх).
  const saved = new Map((f.dataset.edit ? blocks : []).map((b) => [b.id, b]));
  const lessonBase = (lid) => `/api/courses/${f.dataset.course}/lessons/${lid}`;
  box.addEventListener("click", (e) => {
    const ob = e.target.closest("[data-board-open]"); if (!ob) return;
    const el = ob.closest(".be-block"), id = el.dataset.id, title = $(".be-board-t", el).value.trim() || "Цагаан самбар";
    const open = (lid) => SG.openBoard({ base: `${lessonBase(lid)}/board/${encodeURIComponent(id)}`, lid, bid: id, title, teacher: true }).catch((err) => toast(err.message, true));
    if (!f.dataset.course) return toast("Сургалтаа эхлээд хадгална уу", true);
    if (f.dataset.edit && saved.get(id)?.type === "board") return open(f.dataset.edit);
    if (!confirm("Самбарыг нээхийн өмнө хичээлийг хадгалах шаардлагатай. Хадгалаад нээх үү?")) return;
    f._afterSave = open; f.requestSubmit();
  });
  box.addEventListener("toggle", (e) => {
    const d = e.target; if (!d.matches?.(".be-cloud-live") || !d.open) return;
    const id = d.closest(".be-block").dataset.id, res = $(".be-cloud-res", d), sb = saved.get(id);
    if (!sb || sb.type !== "cloud" || !f.dataset.course) { res.innerHTML = `<p class="muted small">Хичээлийг хадгалсны дараа суралцагчдын хариулт энд шууд харагдана.</p>`; return; }
    res.innerHTML = SG.blocksHTML([sb]); SG.mountClouds(res, lessonBase(f.dataset.edit), true);
  }, true);
  box.addEventListener("click", (e) => {
    const t = e.target, el = t.closest(".be-block") || (t.closest(".ba-dock .rt-top") ? rtOf(t)?.closest(".be-block") : null);
    const c = t.closest("[data-cmd]"); if (c && el) return exec(c.dataset.cmd, $(".be-rt", el));
    const bt = t.closest("[data-ba-tab]"); if (bt) { baTab(bt.dataset.baTab); return; }
    if (t.closest("[data-ba-min]")) { baMin(!rib.classList.contains("ba-min")); return; }
    if (t.closest("[data-import]")) { const fi = $(".be-xlsx", box); fi.value = ""; fi.click(); return; }
    const ep = t.closest("[data-embed-preview]");
    // Суралцагчид харагдах яг тэр байдлаар (холбоос бол хичээл дотор шууд, HTML бол тусгаарласан хүрээнд).
    if (ep) { const el = ep.closest(".be-block"), text = $(".be-embed", el).value.trim(), box = $(".be-embed-prev", el); box.innerHTML = text ? SG.blocksHTML([{ id: "prev", type: "embed", text, height: +$(".be-embed-h", el).value || 420 }]) : ""; return; }
    const a = t.closest("[data-add]"); if (a) { const nb = add(a.dataset.add, cur); if (["image", "audio", "video", "file"].includes(a.dataset.add) && a.dataset.add !== "video") pick(nb); return; }
    if (t.closest("[data-sort]")) { setCompact(!list.classList.contains("be-compact")); return; }
    if (t.closest("[data-at-end]")) { setCur(null); return; }
    if (!el) return;
    if (t.closest("[data-be-del]")) { if ((el.dataset.type === "text" && $(".be-rt", el).textContent.trim()) || el.dataset.type === "quiz") { if (!confirm("Энэ хэсгийг устгах уу?")) return; } el.remove(); if (cur === el) setCur(null); else showAt(); return; }
    if (t.closest("[data-be-up]")) return move(el, -1);
    if (t.closest("[data-be-down]")) return move(el, 1);
    if (t.closest(".be-sum")) { setCompact(false); el.scrollIntoView({ block: "center" }); flash(el); (el.querySelector(".be-rt, .be-h, .be-q") || el).focus?.({ preventScroll: true }); return; }
    if (t.closest("[data-pick], [data-replace]")) return pick(el);
    if (t.closest("[data-rec]")) return record(el, t.closest("[data-rec]"));
    if (t.closest("[data-vurl]")) { // зураг, дуу, файл, видеог холбоосоор (https://…) оруулах — сервер http(s) холбоосыг зөвшөөрнө
      const ty = el.dataset.type, Q = { video: "YouTube, Vimeo эсвэл видео файлын (mp4, webm) холбоос", image: "Зургийн холбоос (https://…)", audio: "Аудио файлын холбоос (mp3, m4a, ogg…)", file: "Файлын холбоос (PDF, Word, PowerPoint…)" }, N = { video: "Видео холбоос", image: "Зургийн холбоос", audio: "Аудио холбоос", file: "Файлын холбоос" };
      const u = prompt(Q[ty] || "Холбоос (https://…)"); if (u === null) return; const v = u.trim();
      if (!/^https?:\/\/\S+$/.test(v)) return toast("Холбоос https://-ээр эхлэх ёстой", true);
      setMedia(el, { path: v, url: v, original_name: v.split("/").pop()?.split("?")[0] || N[ty] || "Холбоос" }); return;
    }
    if (t.closest("[data-cue-add]")) { const cs = $(".be-cue-list", el); if (cs.children.length >= 10) return toast("Нэг видеонд 10 хүртэл асуулт"); cs.insertAdjacentHTML("beforeend", cueHTML({ id: beId(), at: 0, quiz: { options: ["", ""], correct: [0] } })); $(".be-cue-at", cs.lastElementChild).select(); return; }
    if (t.closest("[data-cue-del]")) { t.closest(".be-cue").remove(); return; }
    if (t.closest("[data-opt-add]")) { const opts = $(".be-opts", el); if (opts.children.length >= 8) return toast("Дээд тал нь 8 хариулт"); opts.insertAdjacentHTML("beforeend", beOptHTML(el.dataset.id, $(".be-qkind", el).value === "multi", "", false)); opts.lastElementChild.querySelector(".be-opt-t").focus(); return; }
    if (t.closest("[data-opt-del]")) { const opts = $(".be-opts", el); if (opts.children.length <= 2) return toast("Дор хаяж 2 хариулт"); t.closest(".be-opt").remove(); }
    if (t.closest("[data-ans-add]")) { const a = $(".be-answers", el); if (a.children.length >= 10) return toast("Дээд тал нь 10"); a.insertAdjacentHTML("beforeend", `<div class="be-opt"><span class="be-ok">✓</span><input class="be-ans" maxlength="200" placeholder="Зөвд тооцох хариулт"><button type="button" class="icon-btn" data-row-del aria-label="Хасах">${ico("x", 14)}</button></div>`); a.lastElementChild.querySelector("input").focus(); return; }
    if (t.closest("[data-pair-add]")) { const a = $(".be-pairs", el); if (a.children.length >= 10) return toast("Дээд тал нь 10 хос"); a.insertAdjacentHTML("beforeend", pairHTML("", "")); a.lastElementChild.querySelector("input").focus(); return; }
    if (t.closest("[data-row-del]")) { const row = t.closest(".be-opt"), min = row.parentElement.classList.contains("be-pairs") ? 2 : 1; if (row.parentElement.children.length <= min) return toast("Үүнээс цөөн байж болохгүй"); row.remove(); return; }
    if (t.closest("[data-qimg]")) { let fi = $(".be-qfile", el); if (!fi) { el.insertAdjacentHTML("beforeend", `<input type="file" class="be-qfile" accept="image/*" hidden>`); fi = $(".be-qfile", el); } fi.value = ""; fi.click(); return; }
    if (t.closest("[data-qimg-del]")) { const qi = $(".be-qimg", el); qi.dataset.url = ""; qi.dataset.preview = ""; qi.dataset.x = ""; qi.innerHTML = qimgHTML($(".be-qkind", el).value, "", null); return; }
    const pickImg = t.closest(".be-spotwrap.pick");
    if (pickImg) { // зөв хэсгийг заах
      const r = pickImg.getBoundingClientRect(), qi = $(".be-qimg", el);
      qi.dataset.x = Math.round((e.clientX - r.left) / r.width * 1000) / 10; qi.dataset.y = Math.round((e.clientY - r.top) / r.height * 1000) / 10;
      return drawSpot(el);
    }
  });
  // Асуултын төрөл солиход одоо бичсэнээ хадгалаад шинэ төрлийн маягт гаргана.
  box.addEventListener("change", async (e) => {
    const el = e.target.closest(".be-block");
    if (e.target.classList.contains("be-qkind") && el) {
      const q = quizOf(el), kind = e.target.value;
      $(".be-qbody", el).innerHTML = quizBodyHTML(kind, el.dataset.id, q);
      const qi = $(".be-qimg", el); qi.innerHTML = qimgHTML(kind, qi.dataset.preview || (qi.dataset.url ? qi.dataset.url : ""), q.spot);
      return;
    }
    if (e.target.classList.contains("be-r") && el) return drawSpot(el);
    if (e.target.classList.contains("be-xlsx")) return importXlsx(e.target);
    if (e.target.classList.contains("be-qfile") && el) return uploadQimg(el, e.target.files[0]);
  });
  box.addEventListener("input", (e) => {
    if (e.target.classList?.contains("rt-eqd-tex")) return eqPreview();
    const rt = e.target.closest?.(".be-rt"); if (rt) mathInit(rt); // Ctrl+Z, чирж зөөсөн томьёо — дахин зурна
    const el = e.target.closest(".be-block"); if (e.target.classList.contains("be-r") && el) drawSpot(el);
    if (e.target.classList.contains("be-embed-h") && el) { const f = $(".be-embed-prev iframe", el); if (f) f.style.height = Math.max(80, Math.min(2000, +e.target.value || 420)) + "px"; } // урьдчилан харах тавьсан өндрөөр
  });
  box.addEventListener("keydown", (e) => {
    if (e.target.closest?.(".rt-eqd")) { // томьёоны цонх: Ctrl+Enter — оруулах/хадгалах, Esc — болих (хичээлийн цонх хаагдахгүй)
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); eqClose(true); }
      else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); e.stopPropagation(); eqCommit(); }
      return;
    }
    const bt = e.target.closest?.("[role=tab][data-ba-tab]"); // «Нэмэх» цэсний табууд: ←/→, Home/End
    if (bt && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      e.preventDefault(); const tabs = $$("[data-ba-tab]", bt.parentElement), i = tabs.indexOf(bt);
      const nx = tabs[e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
      baTab(nx.dataset.baTab); nx.focus(); return;
    }
    const tb = e.target.closest?.("[role=tab][data-rt-tab]"); // табууд: ←/→, Home/End
    if (tb && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      e.preventDefault(); const tabs = $$("[data-rt-tab]", tb.parentElement), i = tabs.indexOf(tb);
      const nx = tabs[e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
      setTab(tb.closest(".rt-top"), nx.dataset.rtTab, true); nx.focus(); return;
    }
    if (e.target.closest("[contenteditable]") && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); exec("link", e.target.closest("[contenteditable]")); }
    if (e.target.closest(".be-h, .be-q, .be-opt-t, .be-cap, .be-ex, .be-hints, .be-cue input") && e.key === "Enter") e.preventDefault(); // маягт илгээгдэхгүй
    const rt = e.target.closest?.(".be-rt");
    if (rt && e.altKey && !e.ctrlKey && !e.metaKey && (e.key === "=" || e.code === "Equal")) { e.preventDefault(); eqOpen(rt, { key: true }); return; } // Alt+= — томьёо (Word шиг)
    if (rt && (e.key === "Delete" || e.key === "Backspace") && $("img.rt-sel", rt)) { e.preventDefault(); $("img.rt-sel", rt).remove(); syncBar(rt); return; }
    if (rt && e.key === "Tab") { // жагсаалтад догол, хүснэгтэд дараагийн нүд
      const n = getSelection().anchorNode, at = n && (n.nodeType === 1 ? n : n.parentElement), cell = at?.closest("td,th");
      if (cell && rt.contains(cell)) { e.preventDefault(); const cs = $$("td,th", cell.closest("table")), nx = cs[cs.indexOf(cell) + (e.shiftKey ? -1 : 1)]; if (nx) { const r = document.createRange(); r.selectNodeContents(nx); r.collapse(false); getSelection().removeAllRanges(); getSelection().addRange(r); } return; }
      if (at?.closest("li") && rt.contains(at.closest("li"))) { e.preventDefault(); exec(e.shiftKey ? "outdent" : "indent", rt); return; }
    }
    const h = e.target.closest("[data-be-drag]"); if (!h || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault(); move(h.closest(".be-block"), e.key === "ArrowUp" ? -1 : 1);
    h.focus();
  });
  // Буулгах (paste): зураг шууд зураг блок болно, бусад нь энгийн текст.
  // Буулгах (paste): Word, Google Docs-ийн хэлбэржүүлэлт үлдэнэ; дэлгэцийн зураг текст дотроо орно.
  box.addEventListener("paste", (e) => {
    const rt = (e.target.nodeType === 1 ? e.target : e.target.parentElement)?.closest(".be-rt"); if (!rt) return;
    const cd = e.clipboardData, imgs = [...(cd?.files || [])].filter((f) => /^image\//.test(f.type)), html = cd?.getData("text/html") || "";
    e.preventDefault();
    if (imgs.length && !html) { imgs.forEach((f) => rtImage(rt, f)); return; }
    const clean = html ? cleanPaste(html) : "";
    if (clean.replace(/<br>/g, "").trim()) { document.execCommand("insertHTML", false, clean); mathInit(rt); return; } // томьёо → атом
    if (imgs.length) { imgs.forEach((f) => rtImage(rt, f)); return; }
    document.execCommand("insertText", false, cd.getData("text/plain"));
  });
  // Хэсгүүдийг чирж зөөх (хулгана, хуруу).
  let drag = null;
  box.addEventListener("pointerdown", (e) => {
    const h = e.target.closest("[data-be-drag]"); if (!h || e.button > 0) return;
    e.preventDefault(); const el = h.closest(".be-block");
    // Чирэх үед бүх хэсэг түр хураагдана — урт хэсгүүдийг ч амархан зөөнө.
    const temp = !list.classList.contains("be-compact");
    if (temp) { setCompact(true); const r0 = el.getBoundingClientRect(); scrollBy(0, r0.top + r0.height / 2 - e.clientY); }
    const r = el.getBoundingClientRect();
    const ghost = document.createElement("div"); ghost.className = "ol-ghost be-ghost"; ghost.innerHTML = `<span class="be-tag">${$(".be-tag", el).innerHTML}</span><span class="be-ghost-sum">${esc(sumOf(el) || "")}</span>`;
    Object.assign(ghost.style, { width: r.width + "px", left: r.left + "px", top: r.top + "px" });
    document.body.append(ghost); el.classList.add("ol-dragging"); drag = { el, ghost, dy: Math.min(e.clientY - r.top, 60) };
    const mv = (ev) => {
      ghost.style.top = ev.clientY - drag.dy + "px";
      if (ev.clientY < 90) scrollBy(0, -14); else if (ev.clientY > innerHeight - 60) scrollBy(0, 14);
      const sibs = $$(":scope > .be-block:not(.ol-dragging)", list), before = sibs.find((x) => { const b = x.getBoundingClientRect(); return ev.clientY < b.top + b.height / 2; });
      list.insertBefore(el, before || null);
    };
    const up = () => {
      removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); ghost.remove(); el.classList.remove("ol-dragging"); drag = null;
      setCur(el); if (temp) { setCompact(false); el.scrollIntoView({ block: "center" }); } flash(el);
    };
    addEventListener("pointermove", mv); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  });
  // Компьютерээс файл чирж оруулах: байрлалд нь төрлөөр нь блок үүснэ.
  box.addEventListener("dragover", (e) => { if ([...(e.dataTransfer?.types || [])].includes("Files")) { e.preventDefault(); box.classList.add("be-dropping"); } });
  box.addEventListener("dragleave", (e) => { if (!box.contains(e.relatedTarget)) box.classList.remove("be-dropping"); });
  box.addEventListener("drop", (e) => {
    const fl = [...(e.dataTransfer?.files || [])]; if (!fl.length) return;
    e.preventDefault(); box.classList.remove("be-dropping");
    const rt = e.target.closest(".be-rt");
    if (rt) { // текст дээр: зураг тэр байрлалдаа, бусад файл текстийг хувааж дундаа
      const pos = document.caretRangeFromPoint?.(e.clientX, e.clientY);
      if (pos && rt.contains(pos.startContainer)) { rtRange = pos; rtRange._rt = rt; }
      fl.filter((f) => typeOfFile(f) === "image").forEach((f) => rtImage(rt, f));
      const others = fl.filter((f) => typeOfFile(f) !== "image");
      if (others.length) { let after = splitText(rt.closest(".be-block")); for (const f of others) { after = add(typeOfFile(f), after); upload(after, f); } }
      return;
    }
    const onBlock = e.target.closest(".be-block"), emptyMedia = onBlock && $(".be-drop", onBlock) && fl.length === 1;
    if (emptyMedia) return upload(onBlock, fl[0]);
    let after = onBlock || null;
    for (const file of fl) { const el = add(typeOfFile(file), after); upload(el, file); after = el; }
  });

  $$(":scope > .be-block", list).forEach(condFill);
  mathInit(box); // хадгалсан томьёонууд → атом (hydrateBooks нь .be-rt доторхыг хөндөөгүй)
  f._be = {
    collect() {
      if (eq) eqCommit(); // «Оруулах» дараагүй бичсэн томьёо алдагдахгүй
      return $$(":scope > .be-block", list).map((el) => beExtras(el, ((el) => {
        const id = el.dataset.id, type = el.dataset.type;
        if (type === "text") { const rt = $(".be-rt", el), html = rtHTML(rt), text = rtText(rt); return text || /<(img|table|hr)\b|class="rt-math/i.test(html) ? { id, type, html, text } : null; }
        if (type === "heading") { const text = $(".be-h", el).value.trim(); return text ? { id, type, text } : null; }
        if (type === "embed") { const text = $(".be-embed", el).value.trim(); return text ? { id, type, text, height: +$(".be-embed-h", el).value || 420 } : null; }
        if (type === "lab") return { id, type, text: $(".be-lab-t", el).value.trim(), name: $(".be-lab-id", el).value };
        if (type === "board") return { id, type, text: $(".be-board-t", el).value.trim() || "Цагаан самбар", max: +$(".be-board-n", el).value || 4 };
        if (type === "cloud") { const text = $(".be-cloud-q", el).value.trim(); return text ? { id, type, text, max: +$(".be-cloud-n", el).value || 1 } : null; }
        if (type === "quiz") {
          const quiz = quizOf(el);
          if (!quiz.question && !quiz.image && [...(quiz.options || []), ...(quiz.answers || []), ...(quiz.left || [])].every((o) => !o.trim())) return null;
          return { id, type, quiz };
        }
        const m = $(".be-media", el); if (!m.dataset.url) return null;
        return { id, type, url: m.dataset.url, name: m.dataset.name, size: +m.dataset.size || 0, text: $(".be-cap", el).value.trim(), download: !!$(".be-dl input", el)?.checked };
      })(el))).filter(Boolean);
    },
    uploading: () => $$(".be-drop .progress:not([hidden])", box).length > 0 || !!$("img[data-up]", box),
  };
}
// Блокуудаас товч текст (нийтлэлийн жагсаалт, хайлтад).
const blocksSummary = (bs) => bs.filter((b) => b.type === "text" || b.type === "heading").map((b) => b.text.replace(/\*\*|__|==|^[>-]\s|\[([^\]]*)\]\([^)]*\)/gm, "$1")).join("\n").slice(0, 1500);

async function courseEditor(id) {
  filesCourse = id; // хичээлийн файл сургалтын эзэмшигчийн санд (байгууллагын сургалтад — байгууллагынх)
  let [{ course: c, lessons, comments: commentCounts = {}, shared = false, org = null, teacher_list: teacherList = [] }, lib, rosterPage] = await Promise.all([api(`/api/me/courses/${id}`), loadLibrary(), apiList(rosterURL(id)).catch(() => ({ items: [], total: 0 }))]);
  const orgOwner = !!me.org && !shared; // байгууллага өөрийн сургалтдаа багш холбоно
  // Олон мянган суралцагчтай сургалтад эхний 100-г л ачаална; бусдыг нь цонхонд нэрээр хайна.
  let roster = rosterPage.items, rosterTotal = rosterPage.total;
  const stripSig = (u) => (u && u.startsWith("/files/") ? u.split("?")[0] : u || ""); // гарын үсэгтэй URL-аас query-г хасна
  const fileName = (u) => { const f = lib.files.find((x) => x.path === stripSig(u)); return f ? f.original_name : decodeURIComponent(stripSig(u).split("/").pop() || ""); };
  const mediaLabel = (u) => (!u ? "" : /youtu\.?be|vimeo/.test(u) ? "Видео холбоос" : u.startsWith("/files/") ? fileName(u) : u);
  const isImage = (u) => /\.(webp|jpe?g|png|gif)$/i.test(stripSig(u));
  const dueBadge = (due) => !due ? "" : `${due.start_at ? `<span class="aud">▶ ${fmtDate(due.start_at)}-с</span>` : ""}${due.at ? `<span class="aud">📅 ${fmtDate(due.at)} хүртэл${due.late === "paid" ? ` · хоцорвол ${money(due.late_fee)}` : due.late === "closed" ? " · дараа нь хаалттай" : ""}</span>` : ""}${due.fee ? `<span class="aud aud-paid">💳 ${money(due.fee)}</span>` : ""}`;
  const kindBadge = (l) => (l.exam ? `<span class="kind kind-exam">${ico("exam", 14)}Шалгалт</span>${dueBadge(l.exam.due)}` : l.assignment ? `<span class="kind kind-asg">${ico("clip", 14)}Даалгавар</span>${dueBadge(l.assignment.due)}` : "") + (l.discussion && !l.exam ? `<span class="aud" title="Хэлэлцүүлэгтэй">💬${commentCounts[l.id] ? " " + commentCounts[l.id] : ""}</span>` : "");
  const audience = (l) => l.is_free ? `<span class="aud aud-free">${ico("globe", 14)}Үнэгүй · бүгдэд нээлттэй</span>`
    : `<span class="aud aud-paid">${ico("lock", 14)}${l.price ? money(l.price) : "Зөвхөн багцаар"}</span>`;
  const libOptions = () => lib.files.filter((f) => f.status !== "failed").map((f) => `<option value="${esc(f.path)}">${esc(f.original_name)} · ${fmtSize(f.size)}${f.status === "processing" ? " (боловсруулж байна)" : ""}</option>`).join("");

  // Бүлгүүд (модуль). Хоосон (хичээлгүй) бүлэг зөвхөн клиент дээр байна: хичээл чирж оруулмагц хадгалагдана.
  let pending = []; // [{name, at}] — хоосон бүлэг ба хөтөлбөр дээрх байр
  // Гүн холбоос: #course=ID&view=journal (мобайлын «Вэбээр засах») — localStorage-ээс түрүүлж уншина.
  let view = (() => { try { const hv = new URLSearchParams(location.hash.slice(1)).get("view"), v = hv === "journal" || hv === "notes" || hv === "people" || hv === "outline" ? hv : localStorage.getItem("sg_course_view"); return v === "journal" || v === "notes" || v === "people" ? v : "outline"; } catch { return "outline"; } })();
  const groupsModel = () => {
    const out = [];
    for (const l of [...lessons].sort((a, b) => a.position - b.position)) {
      const k = l.section || ""; let g = out.find((x) => x.name === k);
      if (!g) out.push((g = { name: k, items: [] })); g.items.push(l);
    }
    pending = pending.filter((p) => p.name && !out.some((g) => g.name === p.name));
    for (const p of [...pending].sort((a, b) => a.at - b.at)) out.splice(Math.min(p.at, out.length), 0, { name: p.name, items: [] });
    return out;
  };
  const sections = () => groupsModel().map((g) => g.name).filter(Boolean);
  const sectionPicker = (cur) => `<div class="pe-section"><span class="muted small">${ico("files", 15)}Бүлэг:</span>
      <select name="section_pick" aria-label="Хичээлийн бүлэг"><option value="">— Бүлэггүй —</option>${sections().map((n) => `<option value="${esc(n)}" ${n === cur ? "selected" : ""}>${esc(n)}</option>`).join("")}<option value="__new">+ Шинэ бүлэг үүсгэх…</option></select>
      <input name="section_new" maxlength="80" placeholder="Шинэ бүлгийн нэр (ж: 1-р бүлэг. Алгебр)" hidden></div>`;
  // Нийтлэл бичих/засах маягт (шинэ хичээл ба засварт ижил). preset — бүлгийн толгойноос "+ Хичээл нэмэх" дарахад.
  const toLocal = (iso) => { if (!iso) return ""; const d = new Date(iso); if (isNaN(d)) return ""; const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
  // Хугацаа ба төлбөр (шалгалт, даалгаварт ижил): эхлэх/дуусах цаг, хоцорсон тохиолдол, оролцооны төлбөр.
  const dueHTML = (pfx, due, what) => `<div class="pe-grid pe-grid-2">
        <label>Эхлэх цаг<input name="${pfx}_start" type="datetime-local" value="${toLocal(due?.start_at)}"><small>Хоосон бол шууд нээлттэй</small></label>
        <label>Дуусах цаг<input name="${pfx}_due" type="datetime-local" value="${toLocal(due?.at)}"><small>Хоосон бол хугацаагүй</small></label></div>
      <div class="pe-grid pe-grid-2">
        <label>Дуусах цаг өнгөрсөн бол<select name="${pfx}_late"><option value="free" ${!due?.late || due.late === "free" ? "selected" : ""}>Төлбөргүй үргэлжлүүлнэ</option><option value="paid" ${due?.late === "paid" ? "selected" : ""}>Хоцролтын төлбөр төлж нээнэ</option><option value="closed" ${due?.late === "closed" ? "selected" : ""}>Хаалттай болно</option></select></label>
        <label class="pe-fee" ${due?.late === "paid" ? "" : "hidden"}>Хоцролтын төлбөр (₮)<input name="${pfx}_fee" type="number" min="0" step="500" value="${due?.late_fee || 5000}"></label></div>
      <label class="pe-entry">${what} төлбөр (₮)<input name="${pfx}_entry" type="number" min="0" step="500" value="${due?.fee || 0}"><small>0 бол үнэгүй. Үнэ тавьсан бол суралцагч сургалтад элссэн ч төлбөрөө төлсний дараа ${what === "Шалгалтын" ? "шалгалт өгнө" : "хариу илгээнэ"}.</small></label>`;
  const ruleBadge = (l) => { const r = UNLOCK_RULES.find(([v]) => v === (l.unlock_rule ?? "")) || UNLOCK_RULES[0]; return `<span class="aud" title="${esc(r[3])}">${r[1]} ${esc(r[2])}${["view", "complete", ""].includes(l.unlock_rule ?? "") && l.unlock_after_h ? " · " + window.SG_humanHours(l.unlock_after_h) : ""}</span>`; };
  const kindOf = (l) => l?.exam ? "exam" : l?.assignment ? "assignment" : "lesson";
  // Энэ хичээл хэзээ нээгдэх вэ (дараалалтай сургалтад): багш гараар сонгоно.
  const UNLOCK_RULES = [
    ["view", "⏱", "Цагаар", "Өмнөх хичээлийг үзсэнээс хойш тохируулсан хугацааны дараа"],
    ["quiz", "🧩", "Асуултад бүрэн зөв хариулсан бол", "Өмнөх хичээлийн бүх асуултад зөв хариулмагц шууд"],
    ["active", "🕒", "Хугацаагаа бүрэн гүйцээсэн бол", "Өмнөх хичээлийн идэвхтэй минутыг бүрэн гүйцээмэгц шууд"],
    ["quiz_active", "✅", "Асуулт + хугацаа хоёулаа", "Бүх асуултад зөв хариулж, минутаа бүрэн гүйцээсэн үед"],
    ["complete", "☑️", "«Дууслаа» дармагц", "Өмнөх хичээлийг дууссан гэж тэмдэглэснээс хойш (хугацаа нэмж болно)"],
    ["exam", "📝", "Шалгалтад тэнцсэн бол", "Өмнөх хичээл нь шалгалт бол тэнцмэгц шууд"],
    ["manual", "🔐", "Багш гараар нээнэ", "Та «Шууд нээлттэй болгох» дартал хаалттай"],
    ["", "✨", "Автомат", "Минут → асуулт/шалгалт → эс бөгөөс хугацаа (систем өөрөө)"],
  ];
  const unlockHTML = (l) => { const cur = l?.unlock_rule ?? "view", h = l?.unlock_after_h || 0; return `<div class="pe-unlock"><b>Энэ хичээл хэзээ нээгдэх вэ?</b>
      <div class="ur-grid">${UNLOCK_RULES.map(([v, ic, t, d]) => `<label class="ur ${cur === v ? "on" : ""}"><input type="radio" name="unlock_rule" value="${v}" ${cur === v ? "checked" : ""}><span class="ur-ic">${ic}</span><span><strong>${t}</strong><small>${d}</small></span></label>`).join("")}</div>
      <div class="pe-grid pe-grid-2 ur-time" ${["view", "complete", ""].includes(cur) ? "" : "hidden"}><label>Хүлээх хугацаа<select name="unlock_after_h">${UNLOCKS.map(([hv, t]) => `<option value="${hv}" ${h === hv ? "selected" : ""}>${t}</option>`).join("")}${l && !UNLOCKS.some(([hv]) => hv === h) ? `<option value="${h}" selected>${h} цаг</option>` : ""}</select></label>
        <label class="check" style="align-self:end"><input type="checkbox" name="always_open" ${l?.always_open ? "checked" : ""}> Дарааллаас үл хамааран нээлттэй</label></div></div>`; };
  const KIND_TXT = {
    lesson: { title: "Хичээлийн гарчиг", content: "Агуулга", hint: "Текст, зураг, видео, файл, асуултаа дарааллаар нь нэмнэ. Байрлалыг чирж өөрчилж болно." },
    exam: { title: "Шалгалтын нэр", content: "Шалгалтын асуултууд", hint: "«Асуулт» товчоор асуултуудаа нэмж, шаардлагатай бол тайлбар текст оруулна. Суралцагчид бүх асуулт нэг дор харагдах бөгөөд өөр цонх руу шилжих эсвэл хуулах үед шалгалт шууд хаагдана." },
    assignment: { title: "Даалгаврын нэр", content: "Даалгаврын нөхцөл", hint: "Суралцагч юу хийж, ажлаа хэрхэн илгээхийг энд тодорхой бичнэ үү. Суралцагч хариугаа текст болон холбоосоор илгээж, та оноо, эргэх холбоо өгнө." },
  };
  const step = (n, title, body, cls = "", hidden = false) => `<section class="pe-set ${cls}" ${hidden ? "hidden" : ""}><h4>${title}</h4>${body}</section>`;
  // Хичээл оруулах маягт: 1 Төрөл → 2 Нэр, бүлэг → 3 Агуулга → 4 Тохиргоо (төрлөөс хамаарна) → Нэмэлт → Нийтлэх.
  const editorHTML = (l, preset, kind) => { kind = kind || kindOf(l); const T = KIND_TXT[kind]; return `<form class="form post-editor pe-v2" ${l ? `data-edit="${esc(l.id)}"` : `id="composerForm"`} data-kind="${kind}">
      <section class="pe-head"><input name="title" required maxlength="200" class="pe-title" placeholder="${T.title}" value="${esc(l?.title || "")}">
        <div class="pe-head-row"><div class="seg pe-kind" role="radiogroup" aria-label="Төрөл">
        <label><input type="radio" name="kind" value="lesson" ${kind === "lesson" ? "checked" : ""}><span>${ico("doc", 15)}Хичээл</span></label>
        <label><input type="radio" name="kind" value="exam" ${kind === "exam" ? "checked" : ""}><span>${ico("exam", 15)}Шалгалт</span></label>
        <label><input type="radio" name="kind" value="assignment" ${kind === "assignment" ? "checked" : ""}><span>${ico("clip", 15)}Даалгавар</span></label></div>
        ${sectionPicker(l ? l.section || "" : preset || "")}</div>
        <p class="pe-kind-hint muted small" data-k="lesson" ${kind === "lesson" ? "" : "hidden"}>Ердийн хичээл: үзэж, асуултад хариулж, дуусгана.</p>
        <p class="pe-kind-hint muted small" data-k="exam" ${kind === "exam" ? "" : "hidden"}>Хугацаатай, хамгаалалттай шалгалт. Тэнцэх эсэхийг оноогоор шийднэ.</p>
        <p class="pe-kind-hint muted small" data-k="assignment" ${kind === "assignment" ? "" : "hidden"}>Суралцагч хариу илгээж, та дүгнэнэ.</p></section>
      <section class="pe-page"><h4><span data-content-title>${T.content}</span></h4><p class="muted small pe-content-hint" data-content-hint>${T.hint}</p><div class="be" data-be></div></section>
      <details class="pe-step pe-more" ${kind !== "lesson" || l?.active_min || l?.format || l?.mode || c.drip ? "open" : ""}><summary><span class="pe-num" aria-hidden="true">${ico("gear", 14)}</span><span class="pe-step-body"><h4>Тохиргоо <small class="muted">шалгалт, даалгаврын тохиргоо, хэлбэр, идэвхтэй хугацаа${c.drip ? ", хэзээ нээгдэх" : ""}</small></h4></span></summary>
        <div class="pe-more-body">
      ${step(4, "Шалгалтын тохиргоо", `<div class="pe-grid pe-grid-3">
          <label>Хугацаа (минут)<input name="ex_time" type="number" min="0" max="600" value="${l?.exam?.time_min ?? 30}"><small>0 бол хязгааргүй</small></label>
          <label>Оролдлого<input name="ex_attempts" type="number" min="0" max="100" value="${l?.exam?.attempts ?? 1}"><small>0 бол хязгааргүй</small></label>
          <label>Тэнцэх хувь<input name="ex_pass" type="number" min="0" max="100" value="${l?.exam?.pass_pct ?? 60}"></label></div>
        <div class="pe-checks"><label class="check"><input type="checkbox" name="ex_shuffle" ${l?.exam ? (l.exam.shuffle ? "checked" : "") : "checked"}> Асуултуудыг холих <small class="muted">— суралцагч бүрт өөр дараалал</small></label>
          <label class="check"><input type="checkbox" name="ex_shuffle_opts" ${l?.exam ? (l.exam.shuffle_options ? "checked" : "") : "checked"}> Хариултуудыг холих <small class="muted">— сонголт, харгалзуулах, дараалал, ангилах асуултын хувилбарууд оролдлого бүрт өөр байрлалтай</small></label>
          <label class="check"><input type="checkbox" name="ex_show" ${l?.exam ? (l.exam.show_answers ? "checked" : "") : "checked"}> Дууссаны дараа зөв хариултыг харуулах</label></div>
        <h5>Асуултын сан</h5>
        <div class="pe-grid pe-grid-3 ex-bank">
          <label>Оролдлого бүрт гарах асуулт<input name="ex_pick" type="number" min="0" max="120" value="${l?.exam?.pick || 0}"><small>0 бол бүх асуулт; жишээ нь 100 асуултаас 30-ыг санамсаргүй (түвшний харьцааг хадгалж) сонгоно</small></label>
          <fieldset class="ex-levels"><legend>Оруулах түвшин</legend>${[["easy", "🟢 Хөнгөн"], ["medium", "🟡 Дунд"], ["hard", "🔴 Хүнд"]].map(([k, t]) => `<label class="check"><input type="checkbox" name="ex_lv" value="${k}" ${!l?.exam?.levels?.length || l.exam.levels.includes(k) ? "checked" : ""}> ${t} <small class="muted" data-lv-count="${k}"></small></label>`).join("")}<small class="muted" data-lv-note>Асуулт бүрийн түвшинг асуултын засварлагч дээр сонгоно</small></fieldset></div>
        <h5>Хугацаа ба төлбөр</h5>${dueHTML("ex", l?.exam?.due, "Шалгалтын")}`, "pe-exam", kind !== "exam")}
      ${step(4, "Даалгаврын тохиргоо", `<h5>Үнэлэх арга</h5>
        <div class="gr-modes" role="radiogroup" aria-label="Үнэлэх арга">
          <label class="gr-mode ${l?.assignment?.grading === "rubric" ? "" : "on"}"><input type="radio" name="asg_grading" value="" ${l?.assignment?.grading === "rubric" ? "" : "checked"}><span class="gr-ic" aria-hidden="true">123</span><span><strong>Тоогоор</strong><small>0-ээс дээд оноо хүртэл нэг тоо өгнө</small></span></label>
          <label class="gr-mode ${l?.assignment?.grading === "rubric" ? "on" : ""}"><input type="radio" name="asg_grading" value="rubric" ${l?.assignment?.grading === "rubric" ? "checked" : ""}><span class="gr-ic" aria-hidden="true">▦</span><span><strong>Рубрикаар</strong><small>Шалгуур × түвшний хүснэгт — оноо автоматаар бодогдоно</small></span></label>
        </div>
        <div class="pe-grid pe-grid-3 gr-score" ${l?.assignment?.grading === "rubric" ? "hidden" : ""}><label>Дээд оноо<input name="asg_max" type="number" min="1" max="1000" value="${l?.assignment?.max_score || 100}"></label></div>
        <div class="gr-rubric" ${l?.assignment?.grading === "rubric" ? "" : "hidden"} data-rubric="${esc(JSON.stringify(l?.assignment?.rubric || null))}"></div>
        <h5>Хугацаа ба төлбөр</h5>${dueHTML("asg", l?.assignment?.due, "Даалгаврын")}
        <h5>Хариу илгээх дүрэм</h5>
        <div class="pe-grid pe-grid-3"><label>Баримжаа үгийн тоо<input name="asg_words" type="number" min="0" max="5000" step="50" value="${l?.assignment?.words || 500}"><small class="muted">суралцагчид тоолуураар харагдана (хатуу хязгаар биш)</small></label>
          <label>Бие биенээ үнэлэх<select name="asg_peer"><option value="0">Үгүй</option>${[1, 2, 3].map((n) => `<option value="${n}" ${l?.assignment?.peer_n === n ? "selected" : ""}>${n} найзынхаа хариуг</option>`).join("")}</select><small class="muted">хариугаа илгээсэн суралцагч бусдын хариуг нэргүй үнэлнэ; эцсийн дүнг та тавина</small></label>
          <label class="pe-check" style="align-self:end"><input type="checkbox" name="asg_resubmit" ${l?.assignment?.resubmit ? "checked" : ""}><span>Дахин илгээхийг зөвшөөрөх</span><small class="muted">сонгоогүй бол хариуг нэг л удаа илгээнэ</small></label></div>
        <p class="muted small" style="margin:8px 0 0">Хариу: суралцагч текстээ <b>өөрөө бичнэ</b> (хуулж буулгах боломжгүй), таб/цонх солисон тоо нь танд харагдана; бүтээлч ажлаа (Canva, Google Docs/Slides, видео, GitHub, Figma…) холбоосоор илгээнэ. Файл хавсаргах боломжгүй.</p>`, "pe-asg", kind !== "assignment")}
          <section class="pe-set"><h4>Ерөнхий</h4><div class="pe-grid pe-grid-3">
            <label>Сургалтын хэлбэр<select name="format">${FORMATS.map(([v, t]) => `<option value="${v}" ${(l?.format || "") === v ? "selected" : ""}>${t}</option>`).join("")}</select></label>
            <label>Заах аргын төрөл<select name="mode_kind">${MODES.map(([v, t]) => `<option value="${v}" ${(l?.mode || "") === v ? "selected" : ""}>${t}</option>`).join("")}</select></label>
            <label>Идэвхтэй суралцах хугацаа (мин)<input name="active_min" type="number" min="0" max="600" value="${l?.active_min || 0}"><small>0 бол шаардахгүй. Тавьсан бол суралцагч энэ хугацаанд идэвхтэй судалсны дараа «Дууслаа» дарна.</small></label></div>
          <label class="check" style="margin-top:10px"><input type="checkbox" name="discussion" ${l ? (l.discussion ? "checked" : "") : "checked"}> 💬 Хэлэлцүүлэгтэй — хичээлийн доор суралцагчид лайк дарж, сэтгэгдэл, асуулт бичиж, хоорондоо ярилцана (та ч хариулт бичиж болно)</label>
          ${c.drip ? unlockHTML(l) : ""}</section>
        </div></details>
      <div class="pe-foot">
        <div class="pe-access"><span class="muted small">Хэн үзэх вэ</span>
          <div class="seg" role="radiogroup" aria-label="Хэн үзэх вэ">
            <label><input type="radio" name="mode" value="free" ${l?.is_free ? "checked" : ""}><span>${ico("globe", 15)}Үнэгүй</span></label>
            <label><input type="radio" name="mode" value="paid" ${l?.is_free ? "" : "checked"}><span>${ico("lock", 15)}Төлбөртэй</span></label></div>
          <label class="pe-price" ${l?.is_free ? "hidden" : ""}><input name="price" type="number" min="0" step="500" value="${l ? l.price || 0 : c.price ? 0 : 10000}" aria-label="Үнэ"><span>₮</span></label></div>
        <span class="grow"></span>
        ${l ? `<button type="button" class="btn btn-ghost btn-sm" data-cancel>Болих</button>` : `<label class="check small pe-hidden" title="Бэлтгэж дуусаагүй бол хаалттай үүсгээд, бэлэн болмогц хөтөлбөрөөс нээнэ үү"><input type="checkbox" name="hidden_new"> Хаалттай (бэлтгэж дуусаагүй)</label>`}
        <button class="btn btn-gold">${l ? "Хадгалах" : kind === "exam" ? "Шалгалт нийтлэх" : kind === "assignment" ? "Даалгавар нийтлэх" : "Хичээл нийтлэх"}</button></div>
      <p class="muted small pe-hint">${c.price ? "Үнэ 0 бол зөвхөн сургалтын багцаар нээгдэнэ." : "Энэ сургалтад багц үнэ тогтоогоогүй тул төлбөртэй хичээл бүрд тусдаа үнэ тавина."}</p>
      <p class="form-error" role="alert"></p></form>`; };

  // Блоктой нийтлэл: эхний зураг + агуулгын тоо + урьдчилан харах.
  const blocksPostHTML = (l) => {
    const n = (t) => l.blocks.filter((b) => b.type === t).length, img = l.blocks.find((b) => b.type === "image");
    const parts = [["text", "текст"], ["image", "зураг"], ["audio", "дуу"], ["video", "видео"], ["file", "файл"], ["quiz", "асуулт"]].filter(([t]) => n(t)).map(([t, w]) => `${n(t)} ${w}`).join(" · ");
    return `${img ? `<div class="post-media"><img src="${esc(img.url)}" alt="" loading="lazy"></div>` : ""}
      <button class="post-attach" data-open-media>${ico("book", 22)}<span><strong>Агуулгыг суралцагчийн нүдээр харах</strong><small class="muted">${parts}</small></span>${ico("chevron", 18)}</button><div class="post-media post-preview" hidden></div>`;
  };
  const postHTML = (l) => `<article class="post ${l.hidden ? "is-hidden" : ""}" data-lid="${esc(l.id)}">
      <header class="post-head">${avatar(me, "avatar-sm")}<div class="grow"><strong>${esc(me.display_name)}</strong>
        <small class="muted">Хичээл ${String(l.position).padStart(2, "0")} · ${fmtDate(l.created_at)} · ${audience(l)}${c.drip ? (l.always_open ? ` · <span class="aud">${ico("globe", 14)}Дарааллаас гадуур</span>` : l.position > 1 ? ` · <span class="aud">⏱ ${window.SG_humanHours(l.unlock_after_h)}</span>` : "") : ""}</small></div>
        <button class="icon-btn" data-edit-post aria-label="Хичээл засах" title="Засах">${ico("edit", 18)}</button></header>
      <div class="post-body">${l.hidden ? `<p class="post-hidden">${ico("lock", 15)}Хаалттай — бэлтгэж дуусаагүй, суралцагчдад харагдахгүй</p>` : ""}<h3>${esc(l.title)}</h3>${l.exam || l.assignment ? `<p style="margin:0 0 8px;display:flex;gap:6px;flex-wrap:wrap">${kindBadge(l)}</p>` : ""}${l.format || l.mode ? `<p style="margin:0 0 8px;display:flex;gap:6px;flex-wrap:wrap">${l.format ? `<span class="kind">${esc(kindName(l.format))}</span>` : ""}${l.mode ? `<span class="kind">${esc(kindName(l.mode))}</span>` : ""}</p>` : ""}${l.content ? `<p class="post-text">${SG.linkify(l.content)}</p>` : ""}</div>
      ${l.blocks?.length ? blocksPostHTML(l) : l.video_url ? (isImage(l.video_url) ? `<div class="post-media"><img src="${esc(l.video_url)}" alt="" loading="lazy"></div>`
        : `<button class="post-attach" data-open-media>${ico(/\.pdf$/i.test(stripSig(l.video_url)) ? "book" : "live", 22)}<span><strong>${esc(mediaLabel(l.video_url))}</strong><small class="muted">Дарж нээнэ</small></span>${ico("chevron", 18)}</button><div class="post-media" hidden></div>`) : ""}
      <footer class="post-foot"><button data-edit-post>${ico("edit", 16)}Засах</button><button data-toggle-hidden>${ico(l.hidden ? "eye" : "lock", 16)}${l.hidden ? "Суралцагчдад нээх" : "Хаах"}</button>${l.assignment ? `<button data-grade>${ico("users", 16)}Хариунуудыг дүгнэх</button>` : ""}<button data-toggle-free>${ico(l.is_free ? "lock" : "globe", 16)}${l.is_free ? "Төлбөртэй болгох" : "Үнэгүй болгох"}</button>
        ${c.drip ? `<button data-toggle-always title="Дарааллаас үл хамааран нээлттэй эсэх">${ico(l.always_open ? "lock" : "globe", 16)}${l.always_open ? "Дараалалд оруулах" : "Шууд нээлттэй болгох"}</button>` : ""}
        ${c.published ? `<a href="/c/${esc(c.id)}?view=student#l=${esc(l.id)}" target="_blank" rel="noopener" title="Шинэ суралцагчийн харагдацаар — явц, хариулт хадгалагдахгүй">${ico("eye", 16)}Суралцагчийн нүдээр</a>` : ""}${l.discussion && !l.exam && c.published ? `<a href="/c/${esc(c.id)}#l=${esc(l.id)}" target="_blank" rel="noopener">${ico("chat", 16)}Хэлэлцүүлэг${commentCounts[l.id] ? ` (${commentCounts[l.id]})` : ""}</a>` : ""}
        <button data-del-post class="post-del" title="Хичээлийг файлуудтай нь хамт устгах">${ico("x", 16)}Устгах</button></footer></article>`;

  const free = () => lessons.filter((l) => l.is_free).length;
  // Бүлэгтэй бол хөтөлбөрийн дарааллаар бүлэг бүрийн доор; бүлэггүй бол нийтлэл шиг шинэ нь дээрээ.
  const feedHTML = () => {
    if (!lessons.length) return `<div class="empty">Одоогоор хичээл алга.<br>Дээрх хэсэгт анхны хичээлээ нийтлээрэй.</div>`;
    if (!sections().length) return [...lessons].sort((a, b) => b.position - a.position).map(postHTML).join("");
    const ordered = [...lessons].sort((a, b) => a.position - b.position), groups = [];
    for (const l of ordered) { const k = l.section || ""; let g = groups.find((x) => x.name === k); if (!g) groups.push((g = { name: k, items: [] })); g.items.push(l); }
    return groups.map((g, i) => `<section class="sec" data-sec="${esc(g.name)}">
        <header class="sec-head"><span class="lg-num">${String(i + 1).padStart(2, "0")}</span>
          <h2>${g.name ? esc(g.name) : "Бүлэггүй хичээлүүд"}<small>${g.items.length} хичээл · ${g.items.filter((l) => l.is_free).length} үнэгүй</small></h2>
          <button class="btn btn-gold btn-sm" data-sec-add>${ico("plus", 15)}Хичээл нэмэх</button></header>
        ${g.items.map(postHTML).join("")}</section>`).join("");
  };
  // Хөтөлбөр: бүлгийн нэрийг шууд бичнэ, хичээлийг чирж (эсвэл ↑↓ товчоор) бүлэг хооронд зөөнө.
  // Хичээлийг суралцагчдад нээх / хаах (бэлтгэж дуусаагүй) шилжүүлэгч.
  const visHTML = (l) => `<label class="ol-vis ${l.hidden ? "off" : ""}" title="${l.hidden ? "Хаалттай — суралцагчдад харагдахгүй. Бэлэн болмогц нээнэ үү." : "Нээлттэй — суралцагчдад харагдана. Бэлтгэж дуусаагүй бол хаана уу."}">
      <input type="checkbox" data-vis ${l.hidden ? "" : "checked"} aria-label="«${esc(l.title)}» хичээлийг суралцагчдад харуулах"><span class="switch" aria-hidden="true"></span><em>${l.hidden ? "Хаалттай" : "Нээлттэй"}</em></label>`;
  const rowHTML = (l, n) => `<li class="ol-row ${l.hidden ? "is-hidden" : ""}" data-lid="${esc(l.id)}">
      <button type="button" class="ol-handle" data-drag="row" aria-label="«${esc(l.title)}» хичээлийг зөөх (↑↓ товч)" title="Чирж зөөх">${ico("grip", 18)}</button>
      <span class="ol-num">${String(n).padStart(2, "0")}</span>
      <span class="ol-title"><strong>${esc(l.title)}</strong><small>${[l.format && kindName(l.format), l.mode && kindName(l.mode)].filter(Boolean).map((k) => `<span class="kind">${esc(k)}</span>`).join("")}${audience(l)}${c.drip && !l.always_open && n > 1 ? ruleBadge(l) : ""}${kindBadge(l)}${l.active_min ? `<span class="aud">🕒 ${l.active_min} мин идэвхтэй</span>` : ""}</small></span>
      <span class="ol-acts">${visHTML(l)}
      <button type="button" class="icon-btn" data-share-post aria-label="«${esc(l.title)}» хичээлийг өөр багштай хуваалцах" title="Өөр багштай хуваалцах">${ico("link", 17)}</button>
      <button type="button" class="icon-btn" data-lesson-settings aria-label="«${esc(l.title)}» хичээлийн тохиргоо" title="Тохиргоо">${ico("gear", 17)}</button>
      <button type="button" class="icon-btn" data-edit-post aria-label="Засах" title="Засах">${ico("edit", 17)}</button>
      <button type="button" class="icon-btn ol-del" data-del-post aria-label="Устгах" title="Устгах">${ico("x", 17)}</button></span></li>`;
  // Хичээлийн тохиргоо (хөтөлбөрийн ⚙): хэн үзэх, үнэ, хэлбэр, идэвхтэй хугацаа, хэлэлцүүлэг, нээгдэх нөхцөл.
  const lessonSettingsHTML = (l) => `<p class="muted small" style="margin:-4px 0 14px">«${esc(l.title)}»</p>
      <div class="pe-access"><span class="muted small">Хэн үзэх вэ</span>
        <div class="seg" role="radiogroup" aria-label="Хэн үзэх вэ">
          <label><input type="radio" name="mode" value="free" ${l.is_free ? "checked" : ""}><span>${ico("globe", 15)}Үнэгүй</span></label>
          <label><input type="radio" name="mode" value="paid" ${l.is_free ? "" : "checked"}><span>${ico("lock", 15)}Төлбөртэй</span></label></div>
        <label class="pe-price" ${l.is_free ? "hidden" : ""}><input name="price" type="number" min="0" step="500" value="${l.price || 0}" aria-label="Үнэ"><span>₮</span></label></div>
      <p class="muted small" style="margin:6px 0 14px">${c.price ? "Үнэ 0 бол зөвхөн сургалтын багцаар нээгдэнэ." : "Энэ сургалтад багц үнэ тогтоогоогүй тул төлбөртэй хичээл бүрд тусдаа үнэ тавина."}</p>
      <div class="pe-grid pe-grid-3">
        <label>Сургалтын хэлбэр<select name="format">${FORMATS.map(([v, t]) => `<option value="${v}" ${(l.format || "") === v ? "selected" : ""}>${t}</option>`).join("")}</select></label>
        <label>Заах аргын төрөл<select name="mode_kind">${MODES.map(([v, t]) => `<option value="${v}" ${(l.mode || "") === v ? "selected" : ""}>${t}</option>`).join("")}</select></label>
        <label>Идэвхтэй суралцах хугацаа (мин)<input name="active_min" type="number" min="0" max="600" value="${l.active_min || 0}"><small>0 бол шаардахгүй</small></label></div>
      <label class="check" style="margin-top:10px"><input type="checkbox" name="discussion" ${l.discussion ? "checked" : ""}> 💬 Хэлэлцүүлэгтэй — хичээлийн доор суралцагчид сэтгэгдэл, асуулт бичиж, лайк дарна</label>
      ${c.drip ? unlockHTML(l) : ""}
      <p class="form-error" role="alert"></p>
      <div class="hero-cta" style="margin:12px 0 0;justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Болих</button><button class="btn btn-gold">Хадгалах</button></div>`;
  const outlineHTML = () => {
    const gs = groupsModel(); let n = 0;
    return `<div class="ol" id="olSecs">${gs.map((g, i) => `<section class="ol-sec" data-sec="${esc(g.name)}">
        <header class="ol-sec-head"><button type="button" class="ol-handle" data-drag="sec" aria-label="Бүлгийг зөөх" title="Бүлгийг чирж зөөх">${ico("grip", 18)}</button>
          <span class="lg-num">${String(i + 1).padStart(2, "0")}</span>
          <input class="ol-sec-name" value="${esc(g.name)}" maxlength="80" placeholder="${g.name || !g.items.length ? "Бүлгийн нэрээ бичнэ үү…" : "Бүлэггүй хичээлүүд — нэр бичвэл бүлэг болно"}" aria-label="Бүлгийн нэр">
          <small class="muted">${g.items.length} хичээл${g.items.some((l) => l.hidden) ? ` · <b class="ol-hidden-n">${g.items.filter((l) => l.hidden).length} хаалттай</b>` : ""}</small>
          ${g.items.length ? `<label class="ol-vis ol-sec-vis ${g.items.every((l) => l.hidden) ? "off" : ""}" title="${g.items.every((l) => l.hidden) ? "Бүлэг хаалттай — бүх хичээл нь суралцагчдад харагдахгүй. Шинээр нэмсэн, зөөж оруулсан хичээл ч хаалттай байна. Нээвэл бүгд хамт нээгдэнэ." : "Бүлэг нээлттэй. Хаавал бүх хичээл нь хамт хаагдана."}"><input type="checkbox" data-sec-vis ${g.items.every((l) => l.hidden) ? "" : "checked"} aria-label="Бүлгийг нээх/хаах"><i class="switch"></i></label>` : ""}
          <button type="button" class="btn btn-glass btn-sm" data-sec-add>${ico("plus", 15)}Хичээл</button>
          ${g.name ? `<button type="button" class="icon-btn" data-sec-del aria-label="Бүлгийг задлах" title="Бүлгийг задлах (хичээлүүд үлдэнэ)">${ico("x", 16)}</button>` : ""}</header>
        <ol class="ol-list">${g.items.map((l) => rowHTML(l, ++n)).join("")}</ol></section>`).join("")}</div>
      <button type="button" class="ol-add" id="olAddSec">${ico("plus", 18)}Бүлэг нэмэх</button>
      <p class="muted small ol-tip">${ico("grip", 14)} Хичээлийг бариад чирж өөр бүлэг рүү зөөнө. Гараар зөөхдөө зөөх товчийг сонгоод ↑ ↓ дарна.</p>`;
  };
  const render = () => {
    main.innerHTML = `<section class="gp-head" style="--h:${hueOfName(c.title)}">
        <div class="gp-cover${c.cover ? " has-cv" : ""}">${SG.coverHTML(c.cover)}<a class="gp-back" href="#courses" aria-label="Сургалтууд руу буцах">${ico("back", 18)}Сургалтууд</a><b>${esc(c.title.trim()[0] || "?")}</b>${shared ? "" : `<button type="button" class="gp-cover-btn" data-cover-pick title="20 загвараас сонгоно">${ico("edit", 14)}Толгойн зураг</button>`}</div>
        <div class="gp-bar">
          <div class="grow gp-info"><h1>${esc(c.title)}</h1>
            <p class="gp-desc">${c.description ? esc(c.description) : `<span class="muted">${shared ? "Тайлбар нэмээгүй байна." : "Тайлбар нэмээгүй байна — «Тохиргоо» хэсгээс нэмнэ үү."}</span>`}</p>
            ${shared ? `<p class="gp-shared">${ico("school", 16)}<span>Хамт хөгжүүлж буй сургалт · эзэмшигч <b>${esc(org?.display_name || "")}</b> — та хичээл оруулж, дараалал, бүлгийг зохион байгуулж, суралцагчдын ажлыг дүгнэнэ. Үнэ, нийтлэх, устгах тохиргоог эзэмшигч удирдана.</span><button type="button" class="linkish" id="gpLeave">Сургалтаас гарах</button></p>` : ""}
            ${orgOwner || teacherList.length ? `<p class="gp-teachers">${ico("users", 15)}<span>Заадаг багш: ${teacherList.length ? teacherList.map((t) => `<a href="/t/${esc(t.username)}" target="_blank" rel="noopener">${esc(t.display_name)}</a>`).join(", ") : `<span class="muted">холбоогүй</span>`}</span>${orgOwner ? `<button type="button" class="linkish" id="gpTeachers">${teacherList.length ? "Өөрчлөх" : "Багш холбох"}</button>` : ""}</p>` : ""}
          </div>
          <div class="gp-hside">
            <button type="button" class="gp-roster" id="gpRoster" aria-label="Суралцагчид (${rosterTotal})">
              <span class="gp-avs">${roster.slice(0, 5).map((r) => avatar(r.user, "avatar-sm")).join("") || `<span class="gp-av0">${ico("users", 16)}</span>`}</span>
              <span class="gp-rn"><b>${rosterTotal}</b> суралцагч</span>${ico("chevron", 15)}</button>
            <div class="gp-acts">
              ${c.published ? `<a class="btn btn-glass btn-sm" href="/c/${esc(c.id)}?view=teacher" target="_blank" rel="noopener" title="Багшийн эрхээр нээх">${ico("ext", 16)}Харах</a><a class="btn btn-glass btn-sm" href="/c/${esc(c.id)}#share" target="_blank" rel="noopener" title="Сургалтын QR код (уншуулбал сургалт руу нэвтэрнэ), Facebook-т хуваалцах">${ico("qr", 16)}QR · Facebook</a>` : shared ? "" : `<button class="btn btn-gold btn-sm" id="gpPublish">${ico("globe", 16)}Нийтлэх</button>`}
              <button class="btn btn-glass btn-sm" id="gpChat" title="Элссэн бүх суралцагчтай нэг дор ярилцана">${ico("chat", 16)}Бүлэг чат</button>
              ${shared ? "" : `<button class="btn btn-glass btn-sm" id="gpShare" title="Сургалтыг өөр багштай хамтарч хөгжүүлэх эсвэл харуулж, хадгалуулах">${ico("users", 16)}Хамтарч ажиллах</button>`}
              <a class="btn btn-glass btn-sm" href="#live" title="Google Meet-ээр шууд хичээл товлох">${ico("live", 16)}Шууд хичээл</a>
              ${shared ? "" : `<button class="btn btn-glass btn-sm" id="gpSettings">${ico("gear", 16)}Тохиргоо</button>`}
            </div></div>
          <ul class="gp-facts">
              <li class="${c.published ? "ok" : "draft"}">${ico(c.published ? "globe" : "lock", 15)}${c.published ? (shared ? "Нийтлэгдсэн · байгууллагын хуудсанд харагдана" : "Нийтлэгдсэн · профайл дээр харагдана") : shared ? "Ноорог — байгууллага нийтлээгүй байна" : "Ноорог — зөвхөн танд харагдана"}</li>
              <li>${ico("money", 15)}${c.price ? `Багц <b>${money(c.price)}</b>` : "Хичээл тус бүрээр зарна"}</li>
              <li>${ico("clock", 15)}${c.drip ? `<b>Дарааллаар</b> нээгдэнэ${c.unlock_all_paid && c.price ? " · багц төлбөл бүгд шууд" : ""}` : "Бүх хичээл нэг дор нээлттэй"}</li>
              <li>${ico("book", 15)}<b>${lessons.length}</b> хичээл · <b>${free()}</b> үнэгүй</li>
              <li>${ico("eye", 15)}<b>${c.views || 0}</b> үзэлт</li>
              <li>${ico("cal", 15)}${fmtDate(c.created_at)} үүсгэсэн</li>
            </ul>
        </div></section>
      <div class="gp-body gp-full">
        <div class="gp-feed">
          <section class="card composer-box" id="composer">
            <button class="composer" id="composerOpen">${avatar(me, "avatar-sm")}<span class="composer-input">Шинэ хичээл нийтлэх…</span></button>

            <div id="composerBody" hidden>${editorHTML(null)}</div></section>
          ${lessons.length || pending.length ? `<div class="view-tabs" role="tablist">
            <button role="tab" data-view="outline" aria-selected="${view === "outline"}">${ico("list", 16)}Хөтөлбөр</button>
            <button role="tab" data-view="journal" aria-selected="${view === "journal"}">${ico("users", 16)}Журнал</button>
            <button role="tab" data-view="people" aria-selected="${view === "people"}">${ico("target", 16)}Суралцагч бүрээр</button>
            <button role="tab" data-view="notes" aria-selected="${view === "notes"}">${ico("edit", 16)}Тэмдэглэл</button></div>` : ""}
          <div id="gpView">${view === "notes" && lessons.length ? `<div class="ns" id="notesStats"><div class="loader"></div></div>` : view === "journal" && lessons.length ? `<div class="jr" id="journal"><div class="loader"></div></div>` : view === "people" && lessons.length ? `<div class="ppl" id="people"><div class="loader"></div></div>` : view === "outline" && (lessons.length || pending.length) ? outlineHTML() : feedHTML()}</div>
        </div></div>
      <div class="modal" id="gpRosterModal" data-course-id="${esc(c.id)}"><div class="modal-card" style="width:min(580px,100%)"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>
        <h3 class="h3">Суралцагчид <span class="chip">${rosterTotal}</span></h3>
        ${rosterTotal > roster.length ? `<input type="search" class="input gp-roster-q" placeholder="Нэрээр хайх…" aria-label="Суралцагч хайх" style="margin:4px 0 10px"><p class="muted small gp-roster-note" style="margin:0 0 8px">Сүүлд элссэн ${roster.length}-г харуулж байна — бусдыг нь нэрээр хайна уу.</p>` : ""}
        <div class="items gp-roster-items">${roster.map(studentRow).join("") || `<p class="muted small" style="margin:0">Хараахан хэн ч элсээгүй байна.</p>`}</div>
        ${roster.length ? `<a class="link" href="#students" style="display:inline-flex;margin-top:12px">${ico("chart", 15)}Хяналт ба статистик ${ico("chevron", 14)}</a>` : ""}</div></div>
      <div class="modal" id="lsModal"><div class="modal-card" style="width:min(680px,100%)"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>
        <h3 class="h3">${ico("gear", 18)} Хичээлийн тохиргоо</h3><form class="form ls-form" id="lsForm"></form></div></div>
      <div class="modal" id="gpModal"><div class="modal-card"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>
        <h3 class="h3">Сургалтын тохиргоо</h3>
        ${c.published ? `<div class="gp-share"><a href="/c/${esc(c.id)}#share" target="_blank" rel="noopener" title="Томоор харах"><img src="/c/${esc(c.id)}/qr.png?v=2&size=512" alt="Сургалтын QR код" width="136" height="136" loading="lazy"></a>
          <div class="gp-share-txt"><b>${ico("qr", 16)} QR · Хуваалцах</b><small class="muted">Уншуулбал сургалт руу шууд нэвтэрнэ — танхимд хэвлэж наах, самбарт харуулах, Facebook-т түгээхэд</small>
          <div class="gp-share-acts"><a class="btn btn-gold btn-sm" href="/c/${esc(c.id)}/qr.png?v=2&size=1024&download=1">${ico("download", 16)}QR татах</a><a class="btn btn-sm qr-fb" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.origin + "/c/" + c.id)}" target="_blank" rel="noopener">Facebook-т хуваалцах</a><button type="button" class="btn btn-glass btn-sm" data-gp-copy>${ico("link", 16)}Холбоос хуулах</button><a class="btn btn-glass btn-sm" href="/c/${esc(c.id)}?view=student" target="_blank" rel="noopener">${ico("eye", 16)}Суралцагчаар үзэх</a></div></div></div>`
          : shared ? "" : `<p class="muted small gp-share-off">${ico("qr", 15)} Нийтэлсний дараа энд сургалтын QR код, Facebook-т хуваалцах холбоос гарна.</p>`}
        ${shared ? "" : `<div class="gp-collab"><span class="gp-collab-ico">${ico("users", 20)}</span><div><b>Хамтарч ажиллах</b><small class="muted">Өөр багшийг урьж сургалтаа хамт хөгжүүлэх, эсвэл харуулж өөрийн сургалт болгон хадгалуулах</small></div><button type="button" class="btn btn-glass btn-sm" data-gp-collab>${ico("send", 15)}Багш урих</button></div>`}
        <form class="form" id="gpForm">${courseFormHTML(c)}<p class="form-error" role="alert"></p>
        <div class="hero-cta" style="margin:0;justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Болих</button><button class="btn btn-gold">Хадгалах</button></div></form></div></div>`;
    hydrateBooks(main);
    const cf = $("#composerForm"); if (cf) { cf.dataset.course = c.id; mountBlockEditor(cf, lessonBlocks(null)); }
    if (view === "journal" && $("#journal")) loadJournal();
    if (view === "people" && $("#people")) loadPeopleTab();
    if (view === "notes" && $("#notesStats")) loadNotesStats();
  };

  /* ---------- Тэмдэглэл: суралцагчид хэдэн тэмдэглэл хөтөлж, story-гоо хэдэн удаа үзсэн (агуулга биш, зөвхөн тоо) ---------- */
  const NS_KIND = [["text", "Текст тодруулга", "#1f3c8f"], ["time", "Видеоны мөч", "#e11d48"], ["page", "Хуудас, слайд", "#0f766e"], ["box", "Хүрээлсэн хэсэг", "#eaa02e"]];
  const NS_COL = [["y", "Чухал", "#ffd60a"], ["g", "Ойлгосон", "#34c759"], ["r", "Ойлгоогүй", "#ff453a"], ["b", "Нэр томьёо", "#0a84ff"]];
  // «Суралцагч бүрээр» таб (журналын ард): суралцахуйн 8 хэмжүүр — ангийн дүр зураг бүх хичээлээр эсвэл сонгосон НЭГ хичээл дээр,
  // доор нь суралцагч бүрийн үзүүлэлт; мөрийг дарахад тэр суралцагчийн 8 хэмжүүр ангийн дундажтай харьцуулж гарна.
  let ppLesson = "", ppDays = 90, ppQ = "", ppDims = null;
  const loadPeopleTab = async () => {
    const box = $("#people"); if (!box) return;
    if (ppLesson && !lessons.some((l) => l.id === ppLesson)) ppLesson = "";
    const q = `course=${encodeURIComponent(c.id)}&days=${ppDays}` + (ppLesson ? `&lesson=${encodeURIComponent(ppLesson)}` : "");
    let d; try { d = await api(`/api/me/analytics?${q}`); } catch (e) { if ($("#people")) box.innerHTML = `<p class="form-error">${esc(e.message)}</p>`; return; }
    if (!$("#people")) return;
    const t = d.data?.totals || {}, list = d.data?.students || [], sorted = [...lessons].sort((a, b) => a.position - b.position);
    const pbar = (v) => `<span class="an-bar"><i style="width:${Math.max(0, Math.min(100, v || 0))}%;background:${v >= 70 ? "var(--teal)" : v >= 40 ? "var(--accent)" : "var(--coral)"}"></i></span><b>${v ?? 0}</b>`;
    const mins = (s) => ((s || 0) < 3600 ? `${Math.round((s || 0) / 60)} мин` : `${Math.floor(s / 3600)} ц ${Math.round(s % 3600 / 60)} мин`);
    ppQ = q; ppDims = t.dims || null;
    box.innerHTML = `<div class="pp-head"><div><h2>Суралцагч бүрээр</h2><span class="muted small">${d.students_total ?? list.length} суралцагч · сүүлийн ${ppDays} хоног · мөрийг дарж тухайн суралцагчийн 8 хэмжүүрийг харна уу</span></div>
        <label class="pp-pick">Хичээл<select id="ppLesson"><option value="">Бүх хичээл</option>${sorted.map((l) => `<option value="${esc(l.id)}" ${l.id === ppLesson ? "selected" : ""}>${String(l.position).padStart(2, "0")}. ${esc(l.title)}</option>`).join("")}</select></label>
        <label class="pp-pick">Хугацаа<select id="ppDays">${[7, 30, 90].map((n) => `<option value="${n}" ${n === ppDays ? "selected" : ""}>${n} хоног</option>`).join("")}</select></label></div>
      ${t.dims?.some((v) => v >= 0) ? `<section class="anx-card"><div class="anx-card-head"><h3>${ico("target", 18)}Суралцахуйн 8 хэмжүүр — ${ppLesson ? "энэ хичээл дээр" : "ангийн дүр зураг"}</h3><span class="muted small">${t.students ?? list.length} суралцагчийн дундаж</span></div>${dimsBlock(t.dims, null)}</section>` : `<p class="muted">${ppLesson ? "Энэ хичээл дээр" : "Энэ хугацаанд"} суралцсан бүртгэл алга.</p>`}
      ${collabDistCard(t)}
      <section class="anx-card"><div class="an-table-wrap"><table class="tbl an-table anx-table"><thead><tr><th>Суралцагч</th><th>Идэвхтэй</th><th>Анхаарал</th><th>Суралцахуй</th><th>Зөрчил</th></tr></thead><tbody>
        ${list.map((x) => `<tr class="an-row" data-pp-uid="${esc(x.user_id)}" tabindex="0"><td><b>${esc(x.name)}</b></td><td data-label="Идэвхтэй">${mins(x.active_sec)}</td><td data-label="Анхаарал">${pbar(x.attention)}</td><td data-label="Суралцахуй">${pbar(x.learn_score)}</td><td data-label="Зөрчил">${x.violations || 0}</td></tr>`).join("") || `<tr><td colspan="5"><p class="muted">Суралцагч алга.</p></td></tr>`}
      </tbody></table></div></section>`;
  };
  const peopleDetail = async (uid) => {
    let d; try { d = await api(`/api/me/analytics/students/${encodeURIComponent(uid)}?${ppQ}`); } catch (e) { return toast(e.message, true); }
    const x = d.student; if (!x) return toast("Мэдээлэл алга");
    $("#ppModal")?.remove();
    document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="ppModal"><div class="modal-card" style="width:min(820px,100%)"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>
      <h3 class="h3">${esc(x.name)}</h3><p class="muted small">Будсан хэсэг — ${esc(x.name)}, тасархай шугам — ангийн дундаж${ppLesson ? " (сонгосон хичээл дээр)" : ""}.</p>
      ${dimsBlock(x.dims, ppDims, x.name) || `<p class="muted">Энэ суралцагчид өгөгдөл алга.</p>`}
      ${x.collab ? `<h4>Хамтын ажиллагаа</h4>${collabCardHTML(x.collab)}` : ""}
      <p style="margin:12px 0 0"><a class="link" href="#analytics">Бүх дэлгэрэнгүйг «Хяналт ба статистик»-аас харах ${ico("chevron", 14)}</a></p></div></div>`);
    const m = $("#ppModal"); SG.openModal(m);
    m.addEventListener("click", (e) => { if (e.target.closest("[data-close], a") || e.target === m) m.remove(); });
  };
  const loadNotesStats = async () => {
    const box = $("#notesStats"); if (!box) return;
    let d; try { d = await api(`/api/me/courses/${c.id}/notes-stats`); } catch (e) { box.innerHTML = `<p class="form-error">${esc(e.message)}</p>`; return; }
    const S = d.summary, n = S.notes || 0, pct = (x) => (n ? Math.round((x / n) * 100) : 0);
    const bar = (rows, obj) => `<div class="ns-bar">${rows.map(([k, t, col]) => obj[k] ? `<i style="flex:${obj[k]};background:${col}" title="${t}: ${obj[k]}"></i>` : "").join("")}</div>
      <div class="ns-legend">${rows.map(([k, t, col]) => `<span><i style="background:${col}"></i>${t} <b>${obj[k] || 0}</b>${n ? ` <small>${pct(obj[k] || 0)}%</small>` : ""}</span>`).join("")}</div>`;
    const dots = (o) => NS_COL.map(([k, t, col]) => o[k] ? `<span class="ns-dot" title="${t}"><i style="background:${col}"></i>${o[k]}</span>` : "").join("");
    const when = (t) => (t ? fmtDate(t) : "—");
    const maxRed = Math.max(0, ...d.lessons.map((l) => l.colors.r || 0));
    // «Анхаарах»: «Ойлгоогүй» хамгийн олон хичээл — тэмдэглэлтэй хичээлүүдийн тал нь ч адил тоотой бол онцлохгүй.
    const noted = d.lessons.filter((l) => l.notes).length, redTop = maxRed ? d.lessons.filter((l) => (l.colors.r || 0) === maxRed).length : 0;
    const warnL = (l) => maxRed > 0 && (l.colors.r || 0) === maxRed && (redTop === 1 || redTop * 2 <= noted);
    const topL = d.lessons.find(warnL);
    // Идэвхтэй (сүүлийн 7 хоногт тэмдэглэл хөтөлсөн, story үзсэн) суралцагчид дээрээ — дотроо тэмдэглэлийн тоогоор.
    const wk = Date.now() - 7 * 864e5, lastOf = (s) => Math.max(s.last_note ? new Date(s.last_note) : 0, s.last_view ? new Date(s.last_view) : 0);
    d.students.forEach((s) => (s.recent = lastOf(s) >= wk));
    d.students.sort((a, b) => (b.recent - a.recent) || (b.notes - a.notes) || ((b.story_views || 0) - (a.story_views || 0)) || (lastOf(b) - lastOf(a)));
    const nsRecent = d.students.filter((s) => s.recent).length;
    // 🃏 Flash card: хэдэн карт үүсгэж, хэдийг давтаж (эргүүлж үзэж), хэдийг нь санасан — зөвхөн тоо.
    const fcPct = (o) => (o.cards_seen ? Math.round(((o.cards_known || 0) / o.cards_seen) * 100) : 0);
    const fcOn = (S.cards || 0) + (S.cards_seen || 0) > 0;
    const fcCell = (o) => (o.cards_seen ? `${o.cards_seen} <small class="ns-fc-pct ${fcPct(o) >= 70 ? "ok" : fcPct(o) < 40 ? "low" : ""}" title="Санасан: ${o.cards_known || 0} / ${o.cards_seen}">${fcPct(o)}% санасан</small>` : "—");
    box.innerHTML = `<div class="jr-head"><div><h2>Тэмдэглэл</h2><span class="muted small">Суралцагчид хичээлдээ хэр идэвхтэй тэмдэглэл хөтөлж, түүнийгээ нүүр хуудсандаа story болгон, flash card-аар асуулт хариултаар давтаж байгааг харуулна. Тэмдэглэл, картын агуулга хувийнх тул зөвхөн тоо харагдана.</span></div></div>
      <div class="ns-kpis">
        <div class="ns-kpi"><b>${S.writers}</b><span>тэмдэглэл хөтөлсөн суралцагч</span></div>
        <div class="ns-kpi"><b>${n}</b><span>нийт тэмдэглэл</span></div>
        <div class="ns-kpi"><b>${S.story_views}</b><span>story үзэлт · ${S.viewers} хүн</span><small>${S.story_done} нь эцэс хүртэл</small></div>
        <div class="ns-kpi ns-fc"><b>${S.cards || 0}</b><span>🃏 flash card${S.card_reviewers ? ` · ${S.card_reviewers} хүн давтсан` : ""}</span><small>${S.cards_seen ? `${S.cards_seen} удаа давтсан · ${fcPct(S)}% нь санасан` : "Давтаагүй байна"}</small></div>
        <div class="ns-kpi ns-red"><b>${S.colors.r || 0}</b><span>«Ойлгоогүй» тэмдэглэл</span></div>
      </div>
      ${n ? `<div class="ns-grid"><section class="ns-card"><h3>Төрлөөр</h3>${bar(NS_KIND, S.kinds)}</section><section class="ns-card"><h3>Өнгөөр (утга)</h3>${bar(NS_COL, S.colors)}</section></div>` : ""}
      ${d.lessons.length ? `<button type="button" class="ns-card nsl-teaser" data-ns-lessons aria-haspopup="dialog"><span class="nsl-t-ico">${ico("book", 20)}</span>
        <span class="nsl-t-main"><b>Хичээл бүрээр</b><small>${d.lessons.length} хичээл · ${noted ? `${noted}-д нь тэмдэглэлтэй` : "тэмдэглэл алга"}${fcOn ? ` · 🃏 ${S.cards || 0} карт` : ""}</small>${topL ? `<small class="nsl-t-warn">❓ Анхаарах: ${esc(String(topL.position).padStart(2, "0") + " " + topL.title)} — ${topL.colors.r} «ойлгоогүй»</small>` : ""}</span>
        <span class="nsl-t-go">Харах${ico("chevron", 16)}</span></button>` : ""}
      <section class="ns-card"><h3>Суралцагч бүрээр${nsRecent ? ` <small class="jr-live-n"><i class="jr-live"></i>${nsRecent} идэвхтэй — эхэнд харагдана</small>` : ""}</h3>${(d.students_total ?? 0) > d.students.length ? `<p class="muted small">Нийт ${d.students_total} суралцагчаас хамгийн их тэмдэглэлтэй ${d.students.length}-г харуулж байна.</p>` : ""}${d.students.length ? `<div class="jr-wrap"><table class="tbl ns-t"><thead><tr><th>Суралцагч</th><th>Тэмдэглэл</th><th>Хичээл</th><th>Төрөл</th><th>Өнгө</th><th>Story үзсэн</th>${fcOn ? `<th title="Асуулт + санах хэсэгтэй тэмдэглэл">🃏 Карт</th><th title="Карт эргүүлж давтсан тоо · «Санасан» гэсэн хувь">Давтсан</th>` : ""}<th>Сүүлд</th></tr></thead><tbody>
        ${d.students.map((s) => `<tr><td>${s.recent ? `<i class="jr-live" title="Сүүлийн 7 хоногт тэмдэглэл хөтөлсөн / story үзсэн"></i>` : ""}<b>${esc(s.name)}</b>${s.username ? `<small class="muted"> @${esc(s.username)}</small>` : ""}</td><td><b>${s.notes}</b></td><td>${s.lessons}</td>
          <td class="ns-kinds">${NS_KIND.map(([k, t]) => s.kinds[k] ? `<span title="${t}">${{ text: "🖍", time: "▶", page: "📄", box: "▢" }[k]} ${s.kinds[k]}</span>` : "").join("") || "—"}</td>
          <td>${dots(s.colors) || "—"}</td><td>${s.story_views ? `${s.story_views}${s.story_done ? ` <small class="muted">(${s.story_done} бүрэн)</small>` : ""}` : "—"}</td>
          ${fcOn ? `<td>${s.cards || "—"}</td><td>${fcCell(s)}</td>` : ""}<td class="muted small">${when(s.last_view && (!s.last_note || s.last_view > s.last_note) ? s.last_view : s.last_note)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="muted small">Одоогоор суралцагч тэмдэглэл хөтлөөгүй байна. Хичээлийн текстийг маркераар тодруулж, видеоны мөч, баримтын хуудсанд тэмдэглэл хийж, асуулттай flash card болгон давтаж болохыг суралцагчдадаа сануулаарай.</p>`}</section>`;
    // «Хичээл бүрээр» — баруун талаас гарах цонх: хичээл бүр карт (өнгөний зурвас + тоо), эрэмбэлж болно.
    const NSL_SORT = [["pos", "Дарааллаар"], ["red", "❓ Ойлгоогүй"], ["notes", "📝 Тэмдэглэл"], ...(fcOn ? [["cards", "🃏 Карт"]] : [])];
    const nslSort = (k) => [...d.lessons].sort((a, b) => (k === "red" ? (b.colors.r || 0) - (a.colors.r || 0) : k === "notes" ? (b.notes || 0) - (a.notes || 0) : k === "cards" ? (b.cards || 0) - (a.cards || 0) || (b.cards_seen || 0) - (a.cards_seen || 0) : 0) || a.position - b.position);
    const nslRow = (l) => { const w = warnL(l), has = l.notes || l.story_views || l.cards_seen;
      return `<li class="nsl-row${w ? " warn" : ""}${has ? "" : " nsl-empty"}"><div class="nsl-top"><b class="nsl-pos">${String(l.position).padStart(2, "0")}</b><strong title="${esc(l.title)}">${esc(l.title)}</strong>${w ? `<span class="chip chip-coral">Анхаарах</span>` : ""}<a class="icon-btn nsl-go" href="/c/${esc(c.id)}#l=${esc(l.id)}" target="_blank" rel="noopener" title="Хичээлийг нээх" aria-label="Хичээлийг нээх">${ico("ext", 15)}</a></div>
        ${has ? `${l.notes ? `<div class="ns-bar nsl-bar">${NS_COL.map(([k, t, col]) => l.colors[k] ? `<i style="flex:${l.colors[k]};background:${col}" title="${t}: ${l.colors[k]}"></i>` : "").join("")}</div>` : ""}
        <dl class="nsl-stats"><div><dt>Тэмдэглэл</dt><dd>${l.notes || "—"}</dd></div><div><dt>Суралцагч</dt><dd>${l.students || "—"}</dd></div><div class="${l.colors.r ? "red" : ""}"><dt>❓ Ойлгоогүй</dt><dd>${l.colors.r || "—"}</dd></div><div><dt>Story үзэлт</dt><dd>${l.story_views || "—"}</dd></div>${fcOn ? `<div><dt>🃏 Карт</dt><dd>${l.cards || "—"}</dd></div><div><dt>Давтсан</dt><dd>${fcCell(l)}</dd></div>` : ""}</dl>` : `<p class="muted small nsl-none">Тэмдэглэл, story үзэлт алга</p>`}</li>`; };
    $("[data-ns-lessons]", box)?.addEventListener("click", () => {
      const [m] = mkModal("nsLessons", 560, `<div class="nsl"><div class="nsl-head"><h3 class="h3">${ico("book", 18)}Хичээл бүрээр</h3>
        <p class="muted small">${d.lessons.length} хичээл · ${noted}-д нь тэмдэглэлтэй. «Ойлгоогүй» олонтой хичээлд тайлбар, жишээгээ нэмээрэй — агуулга хувийнх тул зөвхөн тоо харагдана.</p>
        <div class="nsl-sort" role="group" aria-label="Эрэмбэлэх">${NSL_SORT.map(([k, t], i) => `<button type="button" data-nsl-sort="${k}" aria-pressed="${i === 0}">${t}</button>`).join("")}</div></div>
        <ol class="nsl-list">${nslSort("pos").map(nslRow).join("")}</ol></div>`, true);
      m.setAttribute("aria-label", "Хичээл бүрээр");
      m.addEventListener("click", (e) => { const b = e.target.closest("[data-nsl-sort]"); if (!b) return; $$("[data-nsl-sort]", m).forEach((x) => x.setAttribute("aria-pressed", String(x === b))); const list = $(".nsl-list", m); list.innerHTML = nslSort(b.dataset.nslSort).map(nslRow).join(""); list.scrollTop = 0; });
      setTimeout(() => $(".modal-x", m)?.focus(), 60);
    });
  };

  /* ---------- Журнал: суралцагч × хичээл (сургуулийн журнал шиг) — нүд, нэр дээр дарахад дэлгэрэнгүй ----------
     Багшид (journal_meta.go): нэр дээр хоёр товшиж (F2/Enter) зөвхөн журналд харагдах нэр өгнө; «Бүлэг» нүдэнд бичээд
     Enter — хадгалж, дараагийн мөр рүү шилжинэ (Excel шиг хурдан); бүлгээр шүүх, бүлгийн нэр солих/тараах; архивлах,
     сэргээх; архивласан суралцагчийн суралцахуйн өгөгдлийг (зөвхөн эзэмшигч) бүрмөсөн устгах. Хүрэлтээр — суралцагчийн цонхноос. */
  let jr = null;
  /* Ухаалаг журнал (journal_grades.go, journal_view.go): дүнгийн тохиргоо (jrConf — «Нэгдсэн хувь», гар баганууд, жин),
     гар дүн/тэмдэг (jrMarks: uid → багана → {v, m, ver}), эрэмбэ/шүүлт/хөлийн статистик (jrSF — сургалт бүрт localStorage-д).
     Нийт дүнг зөвхөн сервер тооцно (students[i].grade); энд зөвхөн харуулна. G — journal-grid.js (журнал нээхэд ачаална). */
  let G = window.SGGrid || null, jrGrid = null;
  let jrConf = { cfg: null, ver: 0, has: false }, jrConfSeq = 0;
  const jrMarks = {}, jrPend = new Map(), jrConfl = {}; // jrPend: "uid|багана" → хүлээгдэж буй засвар; jrConfl: зөрчилтэй нүд → өөрчилсөн багшийн нэр
  const jrSavedSeq = new Map(); // "uid|багана" → хадгалсан хариуг хэрэглэх үеийн jrSeq: түүнээс өмнө эхэлсэн GET хуучин утгаар дарахгүй (jrTake)
  const JR_SF_KEY = "sg_jr_view:" + c.id;
  let jrSF = { sort: "", f: [], stat: "done" };
  try {
    const o = JSON.parse(localStorage.getItem(JR_SF_KEY) || "null");
    if (o && typeof o === "object") jrSF = { sort: typeof o.sort === "string" ? o.sort : "", f: Array.isArray(o.f) ? o.f.filter((x) => typeof x === "string").slice(0, 20) : [], stat: typeof o.stat === "string" ? o.stat : "done" };
    else if (localStorage.getItem("sg_jr_sort") === "name") jrSF.sort = "name:asc"; // хуучин «А–Я» сонголт
  } catch {}
  let jrMRef = false, jrMRetry = 0, jrMRT = 0; // хэмжилтийг дахин тооцуулах (refresh_metrics=1); тооцоолж байх үед автоматаар дахин ачаалах тоо
  const jrSFSave = () => { try { localStorage.setItem(JR_SF_KEY, JSON.stringify(jrSF)); } catch {} };
  const jrPass = () => jrConf.cfg?.pass ?? 60; // тэнцэх босго (хувь)
  const dur2 =(s) => !s ? "0" : s < 60 ? s + " сек" : s < 3600 ? Math.round(s / 60) + " мин" : Math.floor(s / 3600) + " ц " + Math.round((s % 3600) / 60) + " мин";
  const jrCell = (l, x) => { // нүдний текст, ангилал
    if (!x) return ["", ""];
    if (l.kind === "exam" && x.exam) return [x.exam.best >= 0 ? x.exam.best + "%" : "—", x.exam.passed ? "ok" : "bad"];
    if (l.kind === "assignment" && x.asg) return [x.asg.score != null ? String(x.asg.score) : "✓", x.asg.score != null ? (x.asg.score >= ((+l.max || x.asg.max || 100) * jrPass()) / 100 ? "ok" : "bad") : "wait"];
    if (x.disq) return ["⛔", "disq"];
    if (x.viewed) return [String(x.pts), x.done ? "ok" : "part"];
    return ["", ""];
  };
  // jrAll — шүүлтгүй жагсаалт (архивлаагүй), jrArc — архив (нээх үед ачаална), jr — одоо харуулж буй өгөгдөл (олон мянган
  // суралцагчтай үед серверээс шүүсэн хуудас). jrCnt — бүлэг/бүлэггүй/архивын тоо (бүх суралцагчаар, хамгийн сүүлийн хариунаас).
  // jrView: group — бүлгийн нэр, none — бүлэггүй, archived — архив. jrEd — нүдэн дэх засварлагч {uid, kind, el, cell, orig}.
  let jrAll = null, jrArc = null, jrCnt = null, jrView = { group: null, none: false, archived: false };
  let jrFindT = 0, jrTok = 0, jrSeq = 0, jrCntSeq = 0, jrClickT = 0, jrRT = 0, jrEd = null, jrDirty = false, jrShown = [];
  const jrLast = {}; // uid → сүүлийн хадгалалтын дугаар (хариу дараалал алдагдвал хуучин нь шинийг дарахгүй)
  const jrBase = () => (jrView.archived ? jrArc : jrAll);
  // Олон мянган суралцагчтай сургалтад сервер эхний 300-г өгнө; бусдыг нэр, бүлгээр серверээс шүүнэ.
  const capped = () => { const b = jrBase(); return (b?.students_total ?? 0) > (b?.students.length ?? 0); };
  const jrFind = (uid) => { for (const d of [jr, jrAll, jrArc]) { const s = d?.students.find((x) => x.user_id === uid); if (s) return s; } return null; };
  const jrCellsOf = (uid) => { for (const d of [jr, jrAll, jrArc]) if (d?.cells?.[uid]) return d.cells[uid]; return {}; };
  const jrNorm = (v) => String(v ?? "").split(/\s+/).filter(Boolean).join(" "); // сервертэй адил: илүү зайг шахна
  const jrLow = (v) => String(v || "").toLowerCase();
  const jrQ = () => $("#journal .jr-search input")?.value || "";
  const jrGroups = () => [...(jrCnt?.groups || [])].sort((a, b) => a.name.localeCompare(b.name, "mn"));
  // Дээд бүлэг: бүлгийн нэр «Дээд / Бүлэг» хэлбэртэй бол эхний хэсэг нь дээд бүлэг — хэд хэдэн бүлгийг нэгтгэнэ (сервер: journalParent).
  const JR_SEP = " / ";
  const jrSplit = (name) => { const s = name || "", i = s.indexOf(JR_SEP); return i > 0 ? [s.slice(0, i), s.slice(i + JR_SEP.length)] : ["", s]; };
  const jrParents = () => { const m = new Map(); for (const g of jrGroups()) { const p = jrSplit(g.name)[0]; if (!p) continue; const k = jrLow(p), x = m.get(k) || { name: p, count: 0, groups: [] }; x.count += g.count; x.groups.push(g.name); m.set(k, x); } return [...m.values()]; };
  const jrInParent = (group, parent) => jrLow(jrSplit(group)[0]) === jrLow(parent);
  const jrGroupOpts = () => jrGroups().map((g) => `<option value="${esc(g.name)}"></option>`).join("");
  const jrSetCnt = (d, k) => { if (Array.isArray(d?.groups) && k >= jrCntSeq) { jrCntSeq = k; jrCnt = { groups: d.groups, ungrouped: +d.ungrouped || 0, archived: +d.archived || 0 }; } };
  const jrURL = (p) => {
    const u = new URLSearchParams();
    if (p.archived) u.set("archived", "1");
    if (p.none) u.set("nogroup", "1"); else if (p.group) u.set("group", p.group); else if (p.parent) u.set("parent", p.parent);
    if (p.q) u.set("q", p.q);
    if (jrMRef) { u.set("refresh_metrics", "1"); jrMRef = false; } // «Хэмжилт шинэчлэх» — зөвхөн дараагийн нэг хүсэлтэд
    if (p.sf) { if (jrSF.sort) u.set("sort", jrSF.sort); for (const f of jrSF.f) u.append("f", f); } // сервер талын эрэмбэ, шүүлт (300 мөрийн хязгаараас өмнө)
    const s = u.toString(); return `/api/me/courses/${c.id}/journal${s ? "?" + s : ""}`;
  };
  const jrGet = async (p = {}) => { const k = ++jrSeq, d = await api(jrURL(p)); jrSetCnt(d, k); jrTake(d, k); return d; };
  // Хариунаас дүнгийн тохиргоо, гар дүнг авна (хуучин сервер config, marks өгөхгүй бол дүнгийн хэрэгслүүд нуугдана).
  // Орон нутгийн утгыг дарахгүй: хадгалагдаж дуусаагүй (jrPend) нүд, энэ GET эхэлснээс хойш хадгалсан хариу ирсэн нүд
  // (jrSavedSeq ≥ k — хуучин хариу шинийг дарахгүй), орон нутгийн ver нь серверийнхээс их нүд.
  const jrTake = (d, k) => {
    if (!d) return;
    if ("config_ver" in d && k >= jrConfSeq) { jrConfSeq = k; jrConf = { cfg: d.config || null, ver: +d.config_ver || 0, has: true }; }
    const M = d.marks || {};
    for (const s of d.students || []) {
      const uid = s.user_id, row = {}, old = jrMarks[uid] || {};
      const mine = (col) => { const key = uid + "|" + col; return jrPend.has(key) || (jrSavedSeq.get(key) ?? -1) >= k; };
      for (const col in M[uid] || {}) { const x = M[uid][col]; row[col] = { v: x.v ?? null, m: x.m || "", ver: +x.ver || 0 }; }
      for (const col in old) if (mine(col) || (row[col] && old[col].ver > row[col].ver)) row[col] = old[col];
      jrMarks[uid] = row;
      for (const key in jrConfl) if (key.startsWith(uid + "|") && !mine(key.slice(uid.length + 1))) delete jrConfl[key];
    }
  };
  const jrMk = (uid, mid) => jrMarks[uid]?.[mid] || null;
  const jrOn = () => !!jrConf.cfg?.on;
  const jrHasLetter = () => jrOn() && ["mn", "af", "pass", "custom"].includes(jrConf.cfg.scale?.preset);
  const jrManCols = () => (jrConf.cfg?.cols || []).filter((x) => !x.deleted);
  const jrNum = (n, d = 2) => (G ? G.fmtNum(n, d) : String(n ?? ""));
  const jrPos = (l) => String(l.position).padStart(2, "0");
  /* Платформын хэмжүүр (measure.go, CONTRACT §2): jr.metrics — {defs (14, каталогийн дарааллаар, show/count/cat), vals: uid → [14],
     collab: uid → [P,C,I,R,E, найдвартай байдал, үнэлэгч, урьдчилсан], loaded, wanted, partial, built_at, warnings, collab_note}.
     Нүд зөвхөн уншина; «Ч» (EX) тэмдэг л тавина (marks["m:<id>"]). Хуучин сервер metrics өгөхгүй бол бүх хэсэг нуугдана. */
  const jrMet = () => jr?.metrics || jrAll?.metrics || null;
  const jrMetDefs = () => jrMet()?.defs || [];
  const jrMV = (uid) => { for (const d of [jr, jrAll, jrArc]) { const v = d?.metrics?.vals?.[uid]; if (v) return v; } return null; };
  const jrMC = (uid) => { for (const d of [jr, jrAll, jrArc]) { const v = d?.metrics?.collab?.[uid]; if (v) return v; } return null; };
  const JR_MUNIT = { pct: "%", days: "өдөр", count: "тоо", hours: "цаг" }; // CSV-ийн гарчигт
  const JR_MGROUPS = [["Нэгдсэн", ["learn", "collab"]], ["8 хэмжүүр", ["activity", "attention", "understanding", "application", "outcome", "self_regulation", "reflection"]], ["Гүйцэтгэл, хугацаа ба хасалт", ["completion", "worktime", "hours", "finish_days", "penalty"]], ["Зуршил ба шударга байдал", ["regularity", "streak", "days", "integrity", "violations"]]];
  const JR_MCAT = { collab: "Хамтын ажиллагаа", learn: "Суралцахуй" }; // анхдагч ангиллын санал болгох нэр (CONTRACT §1)
  const jrMetCatDef = (id) => (id === "collab" ? "collab" : "learn");
  // Нийт дүнд тооцож болох хэмжүүр: оноон (дундажд орно) эсвэл «Анхааруулгын хасалт» (нийт хувиас хасна, ангилалгүй).
  const jrMetCnt = (d) => d?.kind === "score" || d?.kind === "penalty";
  // Баганууд дэлгэцийн дарааллаар: нэр, бүлэг, хичээлүүд (гар багана «after» хичээлийнхээ ард, эс бөгөөс төгсгөлд), дууссан, идэвх,
  // эрэмбэ, дүн асаалттай бол «Нийт %», «Үнэлгээ» (үсэгтэй хуваарьт), «Нэгдсэн /X» (баруун талд наалдана).
  // key — эрэмбэ/шүүлтийн түлхүүр (сервертэй ижил: l:<хичээл>, c:<багана>), mid — гар дүнгийн col_id.
  let jrColsMemo = null;
  const jrCols = () => {
    if (jrColsMemo && jrColsMemo.jr === jr && jrColsMemo.cfg === jrConf.cfg) return jrColsMemo.cols;
    const L = jr?.lessons || [], man = jrManCols(), ids = new Set(L.map((l) => l.id)), out = [{ key: "name", t: "name" }, { key: "group", t: "group" }];
    const mc = (x, sec) => ({ key: "c:" + x.id, t: "man", col: x, mid: x.id, sec });
    for (const l of L) { out.push({ key: "l:" + l.id, t: "les", l, mid: "l:" + l.id, sec: l.section || "" }); for (const x of man) if (x.after === l.id) out.push(mc(x, l.section || "")); }
    for (const x of man) if (!x.after || !ids.has(x.after)) out.push(mc(x, ""));
    jrMetDefs().forEach((d, i) => { if (d.show) out.push({ key: "m:" + d.id, t: "met", d, i, mid: "m:" + d.id, sec: "Хэмжүүр" }); }); // гар баганын ард, «Дууссан»-аас өмнө
    out.push({ key: "done", t: "sum" }, { key: "avg", t: "sum" }, { key: "rank", t: "sum" });
    if (jrOn()) { out.push({ key: "final", t: "fin" }); if (jrHasLetter()) out.push({ key: "letter", t: "fin" }); out.push({ key: "val", t: "fin" }); }
    jrColsMemo = { jr, cfg: jrConf.cfg, cols: out };
    return out;
  };
  const jrColBy = (key) => jrCols().find((x) => x.key === key) || null;
  const jrSortKey = (col) => (col.key === "letter" || col.key === "val" ? "final" : col.key); // үнэлгээ, нэгдсэн — нийт хувийн дарааллаар
  const jrOutOfTxt = () => jrNum(jrConf.cfg?.out_of ?? 100, 1);
  const jrColLabel = (col) => !col ? "?" : col.t === "les" ? jrPos(col.l) : col.t === "man" ? col.col.short || col.col.title : col.t === "met" ? col.d.short || col.d.title
    : { name: "Суралцагч", group: "Бүлэг", done: "Дууссан", avg: jrOn() ? "Идэвх" : "Дундаж", rank: "Эрэмбэ", final: "Нийт %", letter: "Үнэлгээ", val: "Нэгдсэн /" + jrOutOfTxt() }[col.key];
  const jrColTitle = (col) => col.t === "les" ? `${jrPos(col.l)} · ${col.l.title}${col.l.hidden ? " (хаалттай)" : ""}` : col.t === "man" ? `${col.col.title} — гар дүн${col.col.kind === "pass" ? " (тэнцсэн/тэнцээгүй)" : `, дээд оноо ${jrNum(col.col.max)}`}${col.col.date ? " · " + col.col.date : ""}`
    : col.t === "met" ? `${col.d.title} — платформын хэмжүүр: ${col.d.hint || ""}${col.d.kind === "info" ? " · зөвхөн мэдээлэл" : col.d.count ? (col.d.kind === "penalty" ? " · нийт дүнгээс хасна" : " · нийт дүнд тооцно") : ""}${col.d.id === "collab" && col.d.applicable === false ? " · " + (jrMet()?.collab_note || "Энэ сургалтад хамтын ажиллагааг хэмжих үйл ажиллагаа алга") : ""}`
    : { name: "Суралцагч", group: "Бүлэг", done: "Дууссан хичээл", avg: "Идэвхийн дундаж оноо (хичээл бүрийн эрэмбийн оноо)", rank: "Эрэмбэ", final: "Нийт хувь (0–100)", letter: "Үнэлгээ", val: `Нэгдсэн хувь: нийт хувийг ${jrOutOfTxt()} хуваарьт шилжүүлсэн дүн` }[col.key];
  // Нүдний тоон утга (эрэмбэ, шүүлт, статистик, хуулахад) — сервертэй ижил: Т (AB) = 0, Ч (EX) = хоосон.
  const jrVal = (col, s) => {
    switch (col.key) { case "done": return s.done ?? 0; case "avg": return s.avg ?? 0; case "rank": return +s.rank?.points || 0; case "final": case "letter": return s.grade?.pct ?? null; case "val": return s.grade?.val ?? null; }
    if (col.t === "met") { if (jrMk(s.user_id, col.mid)?.m === "EX") return null; const v = jrMV(s.user_id)?.[col.i]; return typeof v === "number" ? v : null; } // Ч — хоосон (сервертэй адил)
    if (col.t !== "les" && col.t !== "man") return null;
    const mk = jrMk(s.user_id, col.mid);
    if (mk?.m === "AB") return 0;
    if (mk?.m === "EX") return null;
    if (col.t === "man") return mk?.v ?? null;
    const x = jrCellsOf(s.user_id)[col.l.id]; if (!x) return null;
    if (col.l.kind === "exam") return x.exam && x.exam.best >= 0 ? x.exam.best : null;
    if (col.l.kind === "assignment") return x.asg?.score ?? null;
    return x.viewed ? x.pts : null;
  };
  // Утгыг хувь болгоно («тэнцсэн» тоолоход); тэнцэх ойлголтгүй багана бол null.
  const jrPctOf = (col, v) => col.key === "avg" ? v : col.t === "met" ? (col.d.kind === "score" ? v : null) : col.t === "les" ? (col.l.kind === "assignment" ? (v / (col.l.max > 0 ? col.l.max : 100)) * 100 : v) : col.t === "man" ? (col.col.kind === "pass" ? v * 100 : (v / col.col.max) * 100) : null;
  // Хуулах, CSV-д гарах түүхий утга: тоо — тоогоор (78, «78%» биш), тэмдэг — Ч/Т, бусад — текст.
  const jrRaw = (col, s) => {
    if (col.key === "name") return s.name || "";
    if (col.key === "group") return s.group || "";
    if (col.key === "letter") return s.grade?.letter || "";
    if (col.key === "rank") return s.rank?.name || "";
    if (col.t === "met") { if (jrMk(s.user_id, col.mid)?.m === "EX") return "Ч"; const v = jrVal(col, s); return v == null ? "" : col.d.kind === "penalty" && v > 0 ? -v : v; } // хасалт — сөрөг тоогоор
    if (col.t === "les" || col.t === "man") {
      const mk = jrMk(s.user_id, col.mid);
      if (mk?.m === "EX") return "Ч";
      if (mk?.m === "AB") return "Т";
      if (col.t === "les") { const x = jrCellsOf(s.user_id)[col.l.id]; if (x?.asg && x.asg.score == null) return "✓"; if (x?.disq && !x.exam && !x.asg) return "⛔"; }
    }
    return jrVal(col, s) ?? "";
  };
  const jrBand = (g) => { const ch = (g.letter || "")[0]; return "ABCDF".includes(ch) && ch ? "jr-g" + ch : g.pass ? "jr-gA" : "jr-gF"; };
  const jrFlags = (g) => (g?.flags || []).map((f) => { const [k, n] = f.split(":"); return k === "ungraded" ? `дүгнээгүй даалгавар ${+n}` : k === "missing" ? `оруулаагүй (0 гэж тооцсон эсвэл хугацаа өнгөрсөн) ${+n}` : k === "penalty" ? `анхааруулгын хасалт −${jrNum(+n)}%` : ""; }).filter(Boolean).join(" · ");
  // Нүдний харагдац: [текст, класс, тайлбар]. Тэмдэг (Ч/Т) ямар ч утгыг дарж харагдана.
  // Хэмжүүрийн нүд хоосон («—») байгаа шалтгаан.
  const jrMetWhy = (col, uid) => {
    const M = jrMet();
    if (!M?.loaded) return "Хэмжилт тооцоолж байна — хэдэн секундийн дараа «Хэмжилт шинэчлэх» дарна уу";
    if (!jrMV(uid)) return "Энэ суралцагчийн хэмжилт алга (суралцсан бүртгэлгүй эсвэл өгөгдөл нь устгагдсан)";
    if (col.d.id === "collab" && col.d.applicable === false) return M.collab_note || "Энэ сургалтад хамтын ажиллагааг хэмжих үйл ажиллагаа алга";
    if (col.d.id === "integrity") return "Үнэлэгдсэн хичээл алга";
    if (col.d.id === "finish_days") return "Бүх хичээлээ бүрэн дуусгаагүй";
    if (col.d.id === "completion") return "Нээлттэй хичээл алга";
    if (col.d.id === "worktime" || col.d.id === "penalty") return "Суралцсан бүртгэл алга";
    if (col.d.kind === "info") return "Суралцсан бүртгэл алга";
    return "Өгөгдөл хангалтгүй";
  };
  // Хэмжүүрийн нүдний тайлбар: хамтын ажиллагаа — 5 хэсэг, суралцахуйн оноо — 8 хэмжүүр, бусад — томьёо.
  const jrMetTip = (col, uid) => {
    const id = col.d.id, tip = id === "collab" ? G.collabTip(jrMC(uid)) : id === "learn" ? G.dimsTip(G.dimsOf(jrMV(uid))) : "";
    return `${col.d.title}${tip ? ": " + tip : col.d.hint ? " — " + col.d.hint : ""}`;
  };
  const jrMetProv = (col, uid) => col.d.id === "collab" && jrMC(uid)?.[7] === 1;
  const jrCellView = (col, s) => {
    const uid = s.user_id;
    if (col.t === "met") {
      const mk = jrMk(uid, col.mid), cf = jrConfl[uid + "|" + col.mid], st = (jrPend.has(uid + "|" + col.mid) ? " jr-saving" : "") + (cf != null ? " jr-conf" : ""), v = jrMV(uid)?.[col.i];
      if (mk?.m === "EX") return ["Ч", "jr-x" + st, `Чөлөөтэй — нийт дүнд тооцохгүй${typeof v === "number" ? ` (хэмжүүр ${jrNum(v)})` : ""}`];
      if (typeof v !== "number") return ["—", "jr-na" + st, jrMetWhy(col, uid)];
      const prov = jrMetProv(col, uid), u = col.d.unit;
      if (col.d.kind === "penalty") return [v > 0 ? "−" + jrNum(v) : "0", (v > 0 ? "bad" : "ok") + st, jrMetTip(col, uid) + ` · −${jrNum(v)}%${col.d.count ? " нийт дүнгээс хасагдана" : ""}`];
      // Урьдчилсан хамтын ажиллагаа: тоо нь харагдана (CONTRACT §2.4), тайлбарын төгсгөлд collabTip «урьдчилсан … тооцогдохгүй» гэж нэмнэ.
      return [jrNum(v), (u === "pct" ? G.band(v) : "") + (prov ? " jr-prov" : "") + st, jrMetTip(col, uid) + (u === "days" ? ` · ${jrNum(v)} өдөр` : u === "hours" ? ` · ${jrNum(v)} цаг` : "")];
    }
    if (col.t === "les" || col.t === "man") {
      const mk = jrMk(uid, col.mid), cf = jrConfl[uid + "|" + col.mid], st = (jrPend.has(uid + "|" + col.mid) ? " jr-saving" : "") + (cf != null ? " jr-conf" : ""), ct = cf != null ? `Өөр багш өөрчилсөн: ${cf || "өөр багш"}` : "";
      if (mk?.m === "EX") return ["Ч", "jr-x" + st, ct || "Чөлөөтэй — нийт дүнд тооцохгүй"];
      if (mk?.m === "AB") return ["Т", "jr-x jr-xb" + st, ct || "Тасалсан — 0 гэж тооцно"];
      if (col.t === "les") { const [t, k] = jrCell(col.l, jrCellsOf(uid)[col.l.id]); return [t, k + st, ct]; }
      if (mk?.v == null) return ["", st.trim(), ct];
      if (col.col.kind === "pass") return mk.v > 0 ? ["✓", "ok" + st, ct || "Тэнцсэн"] : ["✗", "bad" + st, ct || "Тэнцээгүй"];
      return [jrNum(mk.v), ((mk.v / col.col.max) * 100 >= jrPass() ? "ok" : "bad") + st, ct || `${jrNum(mk.v)} / ${jrNum(col.col.max)}`];
    }
    const g = s.grade;
    switch (col.key) {
      case "done": return [`${s.done ?? 0}/${(jr?.lessons || []).filter((l) => !l.hidden).length}`, "", ""];
      case "avg": return [s.avg ? String(s.avg) : "—", "", ""];
      case "rank": return [`${s.rank?.insignia || ""} ${s.rank?.name || ""}`.trim(), "", `${+s.rank?.points || 0} оноо`];
      case "final": return g?.pct != null ? [jrNum(g.pct), g.pass ? "ok" : "bad", [g.pass ? "Тэнцсэн" : `Тэнцээгүй (босго ${jrNum(jrPass())}%)`, jrFlags(g)].filter(Boolean).join(" · ")] : ["—", "", "Тооцох дүн алга"];
      case "letter": return g?.letter ? [g.letter, jrBand(g), g.gpa != null ? `Голч ${jrNum(g.gpa)}` : ""] : ["—", "", ""];
      case "val": return g?.val != null ? [jrNum(g.val), g.pass ? "ok" : "bad", `Дундаж ${jrNum(g.pct)}% × ${jrNum(g.out_of, 1)}% = ${jrNum(g.val)}`] : ["—", "", "Тооцох дүн алга"];
    }
    return ["", "", ""];
  };
  const JR_BASE = { les: "jr-c", man: "jr-c jr-man", met: "jr-c jr-met", sum: "jr-sum", fin: "jr-sum jr-tot" };
  const jrTdClass = (col, k) => (col.key === "rank" ? "jr-rank" : col.key === "val" ? "jr-sum jr-tot jr-fin" : JR_BASE[col.t]) + (k ? " " + k : "");
  const jrTdHTML = (col, s) => { const [t, k, tip] = jrCellView(col, s); return `<td class="${jrTdClass(col, k)}" data-c="${esc(col.key)}"${col.t === "les" ? ` data-lid="${esc(col.l.id)}"` : ""} tabindex="-1"${tip ? ` title="${esc(tip)}"` : ""}>${esc(t)}</td>`; };
  // Эрэмбэ/шүүлт: "fail" | "ungraded" | "missing" | "empty:<key>" | "lt:<key>:<n>" | "gte:<key>:<n>" (сервертэй ижил бичлэг).
  const jrCondParse = (f) => {
    if (f === "fail" || f === "ungraded" || f === "missing") return { op: f };
    const i = f.indexOf(":"), op = f.slice(0, i), rest = f.slice(i + 1);
    if (op === "empty") return { op, key: rest };
    const j = rest.lastIndexOf(":");
    return (op === "lt" || op === "gte") && j > 0 ? { op, key: rest.slice(0, j), n: +rest.slice(j + 1) } : null;
  };
  const jrCondLabel = (f) => {
    const x = jrCondParse(f); if (!x) return f;
    if (x.op === "fail") return "Тэнцээгүй"; if (x.op === "ungraded") return "Дүгнээгүй"; if (x.op === "missing") return "Оруулаагүй дүнтэй";
    const lb = jrColLabel(jrColBy(x.key));
    return x.op === "empty" ? `${lb}: хоосон` : x.op === "gte" && x.n === 0 ? `${lb}: оруулсан` : `${lb} ${x.op === "lt" ? "<" : "≥"} ${jrNum(x.n)}`;
  };
  const jrCondOk = (x, s) => {
    const g = s.grade;
    if (x.op === "fail") return !jrOn() || (g?.pct != null && !g.pass);
    if (x.op === "missing") return !jrOn() || (g?.flags || []).some((f) => f.startsWith("missing:"));
    if (x.op === "ungraded") return Object.values(jrCellsOf(s.user_id)).some((cl) => cl.asg && cl.asg.score == null);
    const col = jrColBy(x.key); if (!col) return true;
    if (col.key === "group") return x.op !== "empty" || !s.group;
    if (col.key === "name") return true;
    const v = jrVal(col, s);
    return x.op === "empty" ? v == null : v != null && (x.op === "lt" ? v < x.n : v >= x.n);
  };
  // Одоогийн баганад байхгүй түлхүүртэй (устгасан багана, дүн унтарсан) эрэмбэ, шүүлтийг хаяна.
  const jrSFPrune = () => {
    const ok = (key) => key === "final" ? jrOn() : !!jrColBy(key);
    const sk = jrSF.sort.replace(/:(asc|desc)$/, "");
    let ch = false;
    if (jrSF.sort && !ok(sk)) { jrSF.sort = ""; ch = true; }
    const f = jrSF.f.filter((x) => { const y = jrCondParse(x); return y && (!y.key || ok(y.key)) && (jrOn() || (y.op !== "fail" && y.op !== "missing")); });
    if (f.length !== jrSF.f.length) { jrSF.f = f; ch = true; }
    if (ch) jrSFSave();
  };
  const jrSorted = (S) => {
    const m = /^(.*):(asc|desc)$/.exec(jrSF.sort), key = m ? m[1] : jrSF.sort, dir = m && m[2] === "desc" ? -1 : 1;
    const col = key === "final" ? { key: "final" } : jrColBy(key); if (!col) return S;
    const val = col.key === "name" ? (s) => s.name || "" : col.key === "group" ? (s) => s.group || null : (s) => jrVal(col, s);
    const text = col.key === "name" || col.key === "group";
    return S.map((s, i) => [val(s), i, s]).sort((a, b) => {
      if ((a[0] == null) !== (b[0] == null)) return a[0] == null ? 1 : -1; // хоосон нь үргэлж төгсгөлд
      const d = a[0] == null ? 0 : text ? a[0].localeCompare(b[0], "mn") : a[0] - b[0];
      return d * dir || a[1] - b[1];
    }).map((x) => x[2]);
  };
  const jrSFActive = () => !!jrSF.sort || jrSF.f.length > 0;
  // Одоогийн харагдацын өгөгдөл: бүгдийг ачаалсан бол шүүлтийг энд (drawJournal) хийнэ; хязгаарлагдсан бол серверээс.
  const jrViewData = async (q = "") => {
    q = q.trim();
    if (jrView.archived) { jrArc ||= await jrGet({ archived: true }); return capped() && (q || jrSFActive()) ? jrGet({ archived: true, q, sf: true }) : jrArc; }
    return capped() && (jrView.group || jrView.none || jrView.parent || q || jrSFActive()) ? jrGet({ group: jrView.group, none: jrView.none, parent: jrView.parent, q, sf: true }) : jrAll;
  };
  const loadJournal = async () => {
    if (!$("#journal")) return;
    const q = jrQ(), t = ++jrTok, had = !!$("#journal .jr-head");
    clearTimeout(jrClickT); jrEd = null; jrDirty = false;
    try {
      if (!G) { // хүснэгтийн сан (journal-grid.js) — app.js-тэй ижил хувилбарын дугаараар
        const v = document.querySelector('script[src*="/static/app.js"]')?.src.split("v=")[1] || "";
        await new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = "/static/journal-grid.js?v=" + v; sc.async = true; sc.onload = res; sc.onerror = () => { sc.remove(); rej(new Error("Журналын хүснэгт ачаалагдсангүй — интернэт холболтоо шалгаад хуудсаа сэргээнэ үү")); }; document.head.append(sc); });
        G = window.SGGrid;
        if (!G) throw new Error("Журналын хүснэгт ачаалагдсангүй — хуудсаа сэргээнэ үү");
      }
      if (t !== jrTok) return;
      const all = await jrGet(); if (t !== jrTok) return;
      jrAll = all; jrArc = null;
      // Алга болсон бүлэг, хоосорсон архив дээр байсан бол «Бүгд» рүү буцна.
      const gs = jrCnt?.groups || [], g = jrView.group && gs.find((x) => jrLow(x.name) === jrLow(jrView.group));
      if ((jrView.archived && !jrCnt?.archived) || (jrView.none && !gs.length) || (jrView.group && !g) || (jrView.parent && !jrParents().some((p) => jrLow(p.name) === jrLow(jrView.parent)))) jrView = { group: null, none: false, archived: false };
      else if (g) jrView.group = g.name;
      const d = await jrViewData(q); if (t !== jrTok) return;
      jr = d;
    } catch (e) {
      if (t !== jrTok) return;
      if (had) toast(e.message, true); else if ($("#journal")) $("#journal").innerHTML = `<p class="form-error">${esc(e.message)}</p>`;
      return;
    }
    drawJournal(q);
  };
  const jrInView = (s) => !!s.archived === jrView.archived && (jrView.archived || (jrView.none ? !s.group : jrView.group ? jrLow(s.group) === jrLow(jrView.group) : !jrView.parent || jrInParent(s.group, jrView.parent)));
  const jrMatch = (s, ql) => !ql || [s.name, s.account_name, s.username, s.alias].some((v) => jrLow(v).includes(ql));
  // Хоёр дахь мөр: @нэр, журналд өөр нэр өгсөн бол бүртгэлийн нэр, архивласан огноо.
  const jrSub = (s) => [s.enrolled ? (s.username ? "@" + s.username : "") : "элсээгүй · үнэгүй хичээл", s.alias && s.account_name && s.alias !== s.account_name ? s.account_name : "", s.archived && s.archived_at ? "архивласан " + fmtDay(s.archived_at) : ""].filter(Boolean).join(" · ");
  const jrNameHTML = (s) => `<span class="jr-who">${s.recent ? `<i class="jr-live" title="Сүүлийн 7 хоногт хичээллэсэн"></i>` : ""}${esc(s.name)}</span><small>${esc(jrSub(s))}</small>`;
  const jrRowHTML = (s, cols) => `<tr data-uid="${esc(s.user_id)}"><th class="jr-name" data-c="name" data-jr-student draggable="true" tabindex="-1" title="Нэрийг засах бол хоёр товшино уу · өөр бүлэгт оруулах бол бүлгийн мөр, товч руу чирнэ">${jrNameHTML(s)}</th><td class="jr-g" data-c="group" data-jr-group tabindex="-1" title="Бүлгийн нэрээ бичээд Enter дарна уу — дараагийн суралцагч руу шилжинэ">${esc(s.group || "")}</td>${cols.slice(2).map((col) => jrTdHTML(col, s)).join("")}</tr>`;
  const jrGrpHTML = (name, n, span) => `<tr class="jr-grp" data-jr-drop="${esc(name)}"${name ? ` draggable="true" data-jr-dragg="${esc(name)}"` : ""}><th class="jr-name" scope="rowgroup" title="${name ? "Суралцагчийг энд чирж оруулна · бүлгийг дээд бүлгийн товч руу чирнэ" : "Суралцагчийг энд чирвэл бүлгээс гарна"}">${name ? esc(jrSplit(name)[1]) : "Бүлэггүй"}<small>${n}</small></th><td colspan="${span}"></td></tr>`;
  const jrParHTML = (name, n, span) => `<tr class="jr-grp jr-par" data-jr-pdrop="${esc(name)}"><th class="jr-name" scope="rowgroup" title="Бүлгийг энд чирж оруулна">${esc(name)}<small>${n}</small></th><td colspan="${span}"></td></tr>`;
  // Шүүлтүүр: Бүгд, бүлэг бүр (идэвхтэйд нь нэр солих, тараах), Бүлэггүй (бүлэг байвал), Архив (архивласан байвал).
  const jrChipsHTML = () => {
    if (!jrCnt) return "";
    const v = jrView, gs = jrGroups(), hint = `<span class="muted small jr-hint">Анги, бүлгээр ялгах бол «Бүлэг» нүдэнд нэрийг нь бичээд Enter дарна уу — дараагийн суралцагч руу шилжинэ.</span>`;
    const ps = jrParents(), curP = v.archived ? "" : v.parent || (v.group ? jrSplit(v.group)[0] : "");
    const short = (name) => (curP ? jrSplit(name)[1] : name);
    const chip = (kind, label, n, on, g) => `<button type="button" class="jr-chip"${kind === "g" ? ` draggable="true" title="Суралцагчийг энд чирж оруулна · бүлгийг дээд бүлэг рүү чирнэ"` : ""}${g != null ? ` data-jr-g="${esc(g)}"` : ""} data-jr-chip="${kind}" aria-pressed="${on}">${label} <span>(${n})</span></button>`;
    const isOn = (name) => !v.archived && !!v.group && jrLow(v.group) === jrLow(name);
    const acts = (name) => `<button type="button" class="jr-chip-act" data-jr-grename title="Нэр солих" aria-label="«${esc(name)}» бүлгийн нэр солих">${ico("edit", 14)}<span>Нэр солих</span></button><button type="button" class="jr-chip-act" data-jr-gparent title="Дээд бүлэгт оруулах / гаргах" aria-label="«${esc(name)}» бүлгийг дээд бүлэгт оруулах">${ico("users", 14)}<span>Дээд бүлэг</span></button><button type="button" class="jr-chip-act" data-jr-gdel title="Бүлгийг тараах" aria-label="«${esc(name)}» бүлгийг тараах">${ico("x", 14)}<span>Бүлгийг тараах</span></button>`;
    const list = gs.filter((g) => !curP || jrInParent(g.name, curP)).map((g) => isOn(g.name) ? `<span class="jr-chip-on">${chip("g", esc(short(g.name)), g.count, true, g.name)}${acts(g.name)}</span>` : chip("g", esc(short(g.name)), g.count, false, g.name));
    const prow = gs.length ? `<div class="jr-parents"><span class="muted small">Дээд бүлэг:</span>${ps.map((p) => { const on = !!curP && jrLow(curP) === jrLow(p.name), b = `<button type="button" class="jr-chip jr-chip-p${on ? " has" : ""}" data-jr-chip="p" data-jr-p="${esc(p.name)}" aria-pressed="${on && !v.group}" title="Бүлгийг энд чирж оруулна">${esc(p.name)} <span>(${p.count})</span></button>`; return on ? `<span class="jr-chip-on">${b}<button type="button" class="jr-chip-act" data-jr-prename title="Дээд бүлгийн нэр солих / тараах" aria-label="«${esc(p.name)}» дээд бүлгийн нэр солих">${ico("edit", 14)}<span>Нэр солих</span></button></span>` : b; }).join("")}<button type="button" class="jr-chip jr-chip-new" data-jr-padd title="Бүлгийн товчийг энд чирж шинэ дээд бүлэг үүсгэнэ">+ Дээд бүлэг</button><span class="muted small">Суралцагчийг нэрээр нь бүлэг рүү, бүлгийг дээд бүлэг рүү чирж зөөнө (утсан дээр удаан дарж байгаад чирнэ).</span></div>` : "";
    if (v.group && !v.archived && !gs.some((g) => isOn(g.name))) list.push(`<span class="jr-chip-on">${chip("g", esc(v.group), 0, true, v.group)}</span>`); // сүүлчийн суралцагч нь гарсан бүлэг
    return `<div class="jr-chips" role="group" aria-label="Бүлгээр шүүх">${prow}${chip("all", "Бүгд", gs.reduce((n, g) => n + g.count, 0) + jrCnt.ungrouped, !v.archived && !v.group && !v.none)}${list.join("")}${gs.length ? chip("none", "Бүлэггүй", jrCnt.ungrouped, !v.archived && v.none) : ""}${jrCnt.archived || v.archived ? chip("arc", `${ico("files", 14)}Архив`, jrCnt.archived, v.archived) : ""}${gs.length ? "" : hint}</div>`;
  };
  // Дахин зурахад гол (focus) буцаж очих элемент: хайлт, нэр/бүлгийн нүд, шүүлтүүр, товч.
  const jrFocusSel = (a) => {
    if (a.closest(".jr-search")) return ".jr-search input";
    const tr = a.closest("tr[data-uid]");
    if (tr && a.matches("th.jr-name, td.jr-g")) return `tr[data-uid="${CSS.escape(tr.dataset.uid)}"] > ${a.matches("td") ? "td.jr-g" : "th.jr-name"}`;
    if (a.matches("[data-jr-outof]")) return "[data-jr-outof]";
    if (a.matches("[data-jr-stat]")) return "[data-jr-stat]";
    const k = ["data-jr-g", "data-jr-chip", "data-jr-sort", "data-jr-csv", "data-jr-grename", "data-jr-gdel", "data-jr-addcol", "data-jr-grading"].find((x) => a.hasAttribute(x));
    return k ? `[${k}="${CSS.escape(a.getAttribute(k))}"]` : null;
  };
  const jrEmpty = (ql) => ql ? "Хайлтад тохирох суралцагч алга." : jrView.archived ? "Архив хоосон байна." : jrView.none ? "Бүх суралцагч бүлэгт орсон байна ✓" : jrView.group ? "Энэ бүлэгт суралцагч алга." : "Одоогоор суралцагч алга.";
  // Хөлийн статистик: «Дууссан» (тоо), дундаж, медиан, бага–их, тэнцсэн %, оруулсан. Хуудас хязгаарлагдсан үед серверийн
  // stats (шүүсэн бүх мөрөөр), эс бөгөөс харуулж буй мөрөөр.
  const JR_STATS = [["done", "Дууссан"], ["avg", "Дундаж"], ["med", "Медиан"], ["range", "Бага–Их"], ["pass", "Тэнцсэн %"], ["n", "Оруулсан"]];
  const jrFootHTML = (S = jrShown) => {
    const cols = jrCols(), C = jr.cells || {}, mode = JR_STATS.some((x) => x[0] === jrSF.stat) ? jrSF.stat : "done", srv = jr.stats || null, total = srv ? jr.students_total : S.length;
    const cell = (col) => {
      if (mode === "done") {
        if (!S.length) return "";
        if (col.t === "les") { const l = col.l, n = S.filter((s) => { const x = C[s.user_id]?.[l.id]; return l.kind === "exam" ? x?.exam?.passed : l.kind === "assignment" ? x?.asg : x?.done; }).length; return n + "/" + S.length; }
        if (col.t === "man" || col.t === "met") return S.filter((s) => jrVal(col, s) != null).length + "/" + S.length;
        return "";
      }
      if (col.key === "letter" && mode !== "pass") return "";
      let st, pass = null;
      const k = col.key === "val" ? (jrConf.cfg?.out_of ?? 100) / 100 : 1; // серверийн final (хувь) → «Нэгдсэн» хуваарь
      if (srv) { const x = srv[jrSortKey(col)]; if (!x) return ""; const m = (v) => (v == null ? null : v * k); st = { n: x.n, avg: m(x.avg), med: m(x.med), min: m(x.min), max: m(x.max) }; pass = x.pass ?? null; }
      else {
        st = G.stats(S.map((s) => jrVal(col, s)));
        if (col.t === "fin") pass = S.filter((s) => s.grade?.pct != null && s.grade.pass).length;
        else if (jrPctOf(col, 0) != null) pass = S.filter((s) => { const v = jrVal(col, s); return v != null && jrPctOf(col, v) >= jrPass(); }).length;
      }
      if (!st.n) return mode === "n" && total ? "0/" + total : "";
      return mode === "avg" ? jrNum(st.avg, 1) : mode === "med" ? jrNum(st.med, 1) : mode === "range" ? jrNum(st.min, 1) + "–" + jrNum(st.max, 1) : mode === "pass" ? (pass == null ? "" : Math.round((pass / st.n) * 100) + "%") : st.n + "/" + total;
    };
    const note = mode === "done" ? "" : srv ? `шүүсэн бүх ${total} суралцагчаар` : `харуулж буй ${S.length} мөрөөр`;
    return `<tr><th class="jr-name"><select class="jr-stat" data-jr-stat aria-label="Хүснэгтийн хөлд харуулах статистик">${JR_STATS.map(([v, t]) => `<option value="${v}"${v === mode ? " selected" : ""}>${t}</option>`).join("")}</select>${note ? `<small>${note}</small>` : ""}</th><td></td>${cols.slice(2).map((col) => `<td${col.key === "val" ? ` class="jr-fin"` : ""}>${esc(cell(col))}</td>`).join("")}</tr>`;
  };
  const JR_HINT = "Нүдийг сонгоод Enter — дэлгэрэнгүй/засах · ? — товчлол";
  // Төлөвийн мөр: сонгосон нүднүүдийн тоо, нийлбэр, дундаж, бага, их.
  const jrSelInfo = () => {
    const el = $("#journal [data-jr-selinfo]"); if (!el) return;
    const s = jrGrid?.sel();
    if (!s || s.count < 2) { el.textContent = JR_HINT; return; }
    const vals = [], cs = s.cols.map(jrColBy).filter((x) => x && x.t !== "name" && x.t !== "group" && x.key !== "letter" && x.key !== "rank");
    for (const uid of s.rows) { const st = jrFind(uid); if (st) for (const col of cs) vals.push(jrVal(col, st)); }
    const x = G.stats(vals);
    el.textContent = `Сонгосон ${s.count} нүд` + (x.n ? ` · Тоо ${x.n} · Нийлбэр ${jrNum(x.sum)} · Дундаж ${jrNum(x.avg, 1)} · Бага ${jrNum(x.min)} · Их ${jrNum(x.max)}` : "");
  };
  let jrRowEls = new Map(), jrRowKeys = [];
  const jrGridInit = () => {
    jrRowEls = new Map($$("#journal tbody tr[data-uid]").map((tr) => [tr.dataset.uid, tr])); jrRowKeys = jrShown.map((s) => s.user_id);
    jrGrid ||= G.create({
      rows: () => jrRowKeys, cols: () => jrCols().map((x) => x.key), row: (uid) => jrRowEls.get(uid) || null, wrap: () => $("#journal .jr-wrap"),
      head: (key) => $(`#journal thead th[data-jr-col="${CSS.escape(key)}"]`),
      filled: (uid, key) => { const s = jrFind(uid), col = jrColBy(key); return !!s && !!col && jrRaw(col, s) !== ""; },
      onChange: () => jrSelInfo(),
    });
    jrGrid.paint(); jrSelInfo();
  };
  const drawJournal = (q = "", top = false) => {
    const box = $("#journal"); if (!box || !jr) return;
    jrSFPrune(); jrColMenuClose();
    // Дахин зурахад хүснэгтийн гүйлгэлт, гол (хайлт, нүд, шүүлтүүр) болон нээлттэй засварлагч хэвээр үлдэнэ.
    const a = document.activeElement, inGrid = !!(a && box.contains(a) && a.matches("tbody tr[data-uid] > [data-c]"));
    const fsel = a && a !== document.body && box.contains(a) && !inGrid ? jrFocusSel(a) : null;
    const caret = fsel && a.matches("input") ? [a.selectionStart, a.selectionEnd] : null, typed = fsel && a.matches("[data-jr-outof]") ? a.value : null;
    const w0 = $(".jr-wrap", box), sc = w0 && !top ? [w0.scrollTop, w0.scrollLeft] : null;
    const ed = jrEd && { uid: jrEd.uid, kind: jrEd.kind, value: jrEd.el.value, s0: jrEd.el.selectionStart, s1: jrEd.el.selectionEnd };
    if (jrEd) { jrEd.el._done = true; jrEd = null; }
    jrDirty = false; clearTimeout(jrRT);
    // Сервер идэвхтэй суралцагчдыг дээр нь эрэмбэлж өгнө. Бүгдийг ачаалсан бол хайлт, баганын шүүлт, эрэмбийг энд хийнэ;
    // хуудас хязгаарлагдсан (300) бол сервер хийсэн (jrViewData).
    const ql = jrLow(q.trim()), L = jr.lessons, cols = jrCols(), conds = jrSF.f.map(jrCondParse).filter(Boolean), cap = capped();
    const V = jr.students.filter(jrInView);
    let S = cap ? V.slice() : V.filter((s) => jrMatch(s, ql) && conds.every((x) => jrCondOk(x, s)));
    if (jrSF.sort && !cap) S = jrSorted(S);
    // Бүлэгтэй, шүүлтгүй үед бүлэг бүр толгой мөртэй (нэрээр), бүлэггүй нь хамгийн сүүлд (эрэмбэ бүлэг дотроо).
    const grouped = !!jrCnt?.groups.length && !jrView.archived && !jrView.group && !jrView.none, gl = new Map();
    if (grouped) {
      for (const g of jrCnt.groups) gl.set(jrLow(g.name), { name: g.name, n: g.count });
      for (const s of S) if (s.group && !gl.has(jrLow(s.group))) gl.set(jrLow(s.group), { name: s.group, n: S.filter((x) => jrLow(x.group) === jrLow(s.group)).length });
      const ord = new Map([...gl.entries()].sort((x, y) => (!jrSplit(x[1].name)[0] - !jrSplit(y[1].name)[0]) || x[1].name.localeCompare(y[1].name, "mn")).map(([k], i) => [k, i]));
      const at = (s) => (s.group ? ord.get(jrLow(s.group)) : ord.size);
      S.sort((x, y) => at(x) - at(y));
    }
    jrShown = S;
    const span = cols.length - 1, rows = []; let prev = null, prevP = null;
    for (const s of S) {
      if (grouped && jrLow(s.group) !== prev) { prev = jrLow(s.group); const g = gl.get(prev), gp = jrSplit(g?.name || "")[0]; if (jrLow(gp) !== prevP) { prevP = jrLow(gp); const pp = gp && jrParents().find((x) => jrLow(x.name) === prevP); if (gp) rows.push(jrParHTML(pp?.name || gp, pp?.count ?? "", span)); } rows.push(jrGrpHTML(g?.name || "", g ? g.n : jrCnt.ungrouped, span)); }
      rows.push(jrRowHTML(s, cols));
    }
    const nRecent = V.filter((s) => s.recent).length;
    // Толгой: бүлгийн (section) мөр (гар багана «after» хичээлийнхээ бүлэгт), багана бүрт цэс (эрэмбэ, шүүлт).
    const mid = cols.filter((x) => x.t === "les" || x.t === "man" || x.t === "met"), tail = cols.filter((x) => x.t === "sum" || x.t === "fin");
    const secs = []; for (const x of mid) { const k = x.sec || "", last = secs[secs.length - 1]; if (last && last.name === k) last.n++; else secs.push({ name: k, n: 1 }); }
    const hasSecs = secs.some((x) => x.name), rs = hasSecs ? ` rowspan="2"` : "";
    const noLesSecs = !mid.some((x) => x.t !== "met" && x.sec); // бүлэггүй сургалт: зөвхөн «Хэмжүүр» бүлэг бий болсон бол хичээлийн бүлгийг «Хичээл» гэнэ
    const sm = /^(.*):(asc|desc)$/.exec(jrSF.sort), sKey = sm ? sm[1] : jrSF.sort, sDesc = !!sm && sm[2] === "desc";
    const fKeys = new Set(conds.map((x) => x.key || (x.op === "ungraded" ? "" : "final")));
    const th = (col, span2) => {
      const sorted = !!sKey && (col.key === sKey || (sKey === "final" && col.t === "fin")), filt = fKeys.has(col.key) || (col.t === "fin" && fKeys.has("final"));
      const cls = (col.t === "name" ? "jr-name" : col.t === "group" ? "jr-gh" : col.t === "les" ? "jr-l" + (col.l.hidden ? " is-hidden" : "") : col.t === "man" ? "jr-l jr-man" : col.t === "met" ? "jr-l jr-met" + (col.d.count ? " jr-mcnt" : "") : col.key === "val" ? "jr-fin" : "") + (filt ? " jr-hf" : "");
      const lb = col.t === "les" ? jrPos(col.l) + (col.l.kind === "exam" ? `<i>${ico("exam", 14)}</i>` : col.l.kind === "assignment" ? "<i>📎</i>" : "") : esc(jrColLabel(col));
      return `<th class="${cls}" data-jr-col="${esc(col.key)}"${span2 ? rs : ""}${sorted ? ` aria-sort="${sDesc ? "descending" : "ascending"}"` : ""} title="${esc(jrColTitle(col))} — дарж эрэмбэлэх, шүүх"><span class="jr-hl">${lb}</span><button type="button" class="jr-hb" data-jr-menu tabindex="-1" aria-haspopup="menu" aria-label="${esc(jrColLabel(col))} — эрэмбэлэх, шүүх">${sorted ? (sDesc ? "▼" : "▲") : "▾"}</button></th>`;
    };
    const head = `<thead>${hasSecs ? `<tr class="jr-secs">${th(cols[0], true)}${th(cols[1], true)}${secs.map((x) => `<th colspan="${x.n}" title="${esc(x.name || "Бүлэггүй")}">${esc(x.name || (noLesSecs ? "Хичээл" : "—"))}</th>`).join("")}${tail.map((x) => th(x, true)).join("")}</tr>` : ""}
      <tr>${hasSecs ? "" : th(cols[0]) + th(cols[1])}${mid.map((x) => th(x)).join("")}${hasSecs ? "" : tail.map((x) => th(x)).join("")}</tr></thead>`;
    // Тоо: бүлэг/архивын тоолол (бүх суралцагчаар) байвал түүгээр; хуудас хязгаарлагдсан бол хэлнэ.
    const gc = jrView.group && jrGroups().find((g) => jrLow(g.name) === jrLow(jrView.group));
    const tot = !jrCnt ? jrAll?.students_total ?? jr.students.length : jrView.archived ? jrCnt.archived : jrView.none ? jrCnt.ungrouped : jrView.group ? gc?.count ?? V.length : jrView.parent ? jrParents().find((p) => jrLow(p.name) === jrLow(jrView.parent))?.count ?? V.length : jrCnt.groups.reduce((n, g) => n + g.count, 0) + jrCnt.ungrouped;
    const what = jrView.archived ? "архивласан суралцагч" : jrView.none ? "бүлэггүй суралцагч" : jrView.group ? `суралцагч «${esc(jrView.group)}» бүлэгт` : jrView.parent ? `суралцагч «${esc(jrView.parent)}» дээд бүлэгт` : "суралцагч";
    const more = (jr.students_total ?? 0) > jr.students.length && !ql;
    const nFilt = conds.length ? (cap ? jr.students_total ?? S.length : S.length) : null;
    const cfg = jrConf.cfg, uni = cfg?.on ? jrNum(cfg.out_of, 1) : "";
    const sortLb = sKey ? `${jrColLabel(sKey === "final" ? { key: "final" } : jrColBy(sKey))} ${sDesc ? "↓" : "↑"}` : "";
    const chips = jrSFActive() ? `<div class="jr-filters" role="group" aria-label="Идэвхтэй эрэмбэ, шүүлт">${sKey ? `<button type="button" class="jr-fchip" data-jr-sortdel title="Эрэмбийг арилгах">Эрэмбэ: ${esc(sortLb)} <b aria-hidden="true">✕</b></button>` : ""}${jrSF.f.map((f, i) => `<button type="button" class="jr-fchip" data-jr-fdel="${i}" title="Шүүлтийг арилгах">${esc(jrCondLabel(f))} <b aria-hidden="true">✕</b></button>`).join("")}${jrSF.f.length ? `<button type="button" class="jr-fclear" data-jr-fclear>Шүүлт арилгах</button><span class="muted small">${nFilt} суралцагч тохирлоо</span>` : ""}</div>` : "";
    // Платформын хэмжүүрийн мөр: хэзээ тооцсон, гараар шинэчлэх; давхар тооцооны сануулга (зөвхөн дүн асаалттай үед сервер өгнө).
    const M = jrMet(), mWait = !!(M?.wanted && !M.loaded), mws = M?.warnings || [];
    const mbar = M && jrConf.has && (M.wanted || cols.some((x) => x.t === "met")) ? `<div class="jr-mbar"><span class="muted small">${ico("target", 14)}Платформын хэмжүүр · ${M.loaded && M.built_at ? `тооцсон ${esc(fmtDate(M.built_at))}` : "тооцоолж байна…"} · 5 минут тутам шинэчлэгдэнэ${M.loaded && M.partial ? " · <b class=\"jr-warn\">хязгаарт хүрсэн тул дутуу</b>" : ""}</span><button type="button" class="btn btn-ghost btn-sm" data-jr-mref title="Хэмжилтийг яг одоо дахин тооцуулах">↻ Хэмжилт шинэчлэх</button></div>
      ${mws.length ? `<div class="jr-mwarn" role="status"><b>⚠ Давхар тооцоо</b><span>${esc(mws[0].text)}${mws.length > 1 ? ` <small>(+${mws.length - 1} сануулга)</small>` : ""}</span><button type="button" class="btn btn-glass btn-sm" data-jr-grading>Дүнгийн тохиргоо</button></div>` : ""}` : "";
    if (mWait && jrMRetry < 3) { clearTimeout(jrMRT); jrMRT = setTimeout(() => { jrMRetry++; if (!jrEd && !jrQBusy && $("#journal")) loadJournal(); }, 6000); } // сервер ар талд тооцоолсоор (CONTRACT §8)
    else if (!mWait) jrMRetry = 0;
    const tools = jrConf.has ? `<button class="btn btn-glass btn-sm" data-jr-addcol aria-haspopup="menu" title="Платформын хэмжүүрийг харуулах/нуух, гар дүнгийн багана нэмэх (ам шалгалт, ирц, цаасан даалгавар…)">${ico("plus", 15)}Багана</button><button class="btn btn-glass btn-sm" data-jr-grading title="Нийт дүнг хэрхэн тооцох: арга, жин, хуваарь">${ico("gear", 15)}${cfg ? "Дүнгийн тохиргоо" : "Нийт дүн тооцох"}</button>` : "";
    box.innerHTML = `<div class="jr-head"><div><h2>Журнал</h2><span class="muted small">${tot} ${what}${more ? ` (сүүлд идэвхтэй ${V.length}-г харуулж байна — бусдыг нэрээр хайна уу)` : ""}${nRecent ? ` · <b class="jr-live-n"><i class="jr-live"></i>${nRecent} идэвхтэй</b>` : ""} · ${L.length} хичээл</span></div>
        ${jrConf.has ? `<label class="jr-uni${cfg?.on ? " on" : ""}" title="Бүх хичээлийн дунджийг энэ хуваарьт шилжүүлж «Нэгдсэн» баганад тооцно. Жишээ: 70 гэвэл 80%-ийн дундаж 56 болно. Хоосон орхивол тооцохгүй."><span>Нэгдсэн хувь</span><span class="jr-uni-in"><input data-jr-outof inputmode="decimal" autocomplete="off" maxlength="6" placeholder="—" value="${esc(uni)}" aria-label="Нэгдсэн хувь" aria-describedby="jrUniErr"><i aria-hidden="true">%</i></span></label>` : ""}
        <div class="jr-sort" role="group" aria-label="Эрэмбэлэх"><button type="button" data-jr-sort="active" aria-pressed="${!jrSF.sort}">${ico("chart", 14)}Идэвхээр</button><button type="button" data-jr-sort="name" aria-pressed="${jrSF.sort === "name:asc"}">А–Я</button></div>
        <label class="rail-search jr-search">${ico("search", 15)}<input type="search" placeholder="Нэрээр шүүх…" value="${esc(q)}" aria-label="Нэрээр шүүх"></label>
        ${tools}<button class="btn btn-glass btn-sm" data-jr-csv>${ico("files", 15)}Excel</button></div>
      <p class="form-error jr-uni-err" id="jrUniErr" role="alert" hidden></p>
      ${jr.partial || jrAll?.partial ? `<p class="jr-partial" role="status">⚠ ${mWait ? "Платформын хэмжүүр тооцоологдож байна — хэдэн секундийн дараа автоматаар шинэчлэгдэнэ." : "Өгөгдөл бүрэн ачаалагдаагүй — дүн буруу байж болно. Түр хүлээгээд хуудсаа сэргээнэ үү."}</p>` : ""}
      ${mbar}
      ${jrChipsHTML()}${chips}
      ${jrView.archived ? `<p class="muted small jr-note">Архивласан суралцагч үндсэн журналд харагдахгүй ч өгөгдөл нь хадгалагдсан хэвээр. Нэр дээр нь дарж журналд сэргээнэ${shared ? "" : " эсвэл суралцахуйн өгөгдлийг нь бүрмөсөн устгана"}.</p>` : ""}
      <div class="jr-legend"><span class="jr-c ok">68</span>дууссан<span class="jr-c part">24</span>үзэж байна<span class="jr-c bad">40%</span>тэнцээгүй<span class="jr-c wait">✓</span>дүгнээгүй<span class="jr-c disq">⛔</span>хуулах оролдлого${jrConf.has ? `<span class="jr-c jr-x">Ч</span>чөлөөтэй<span class="jr-c jr-x jr-xb">Т</span>тасалсан` : ""}${cols.some((x) => x.t === "met") ? `<span class="jr-c jr-met ok">78</span>хэмжүүр 70+<span class="jr-c jr-met jr-prov">44</span>урьдчилсан<span class="jr-c jr-met jr-na">—</span>өгөгдөлгүй` : ""}</div>
      <datalist id="jrGroups">${jrGroupOpts()}</datalist>
      ${S.length ? `<div class="jr-wrap"><table class="jr-t${jrOn() ? " jr-on" : ""}">${head}<tbody>${rows.join("")}</tbody><tfoot>${jrFootHTML(S)}</tfoot></table></div>
      <div class="jr-status"><span data-jr-selinfo aria-live="polite">${JR_HINT}</span><span class="jr-savest" data-jr-savest aria-live="polite"></span></div>` : `<div class="empty">${conds.length && !ql ? "Шүүлтэд тохирох суралцагч алга." : jrEmpty(ql)}</div>`}`;
    const w1 = $(".jr-wrap", box); if (w1 && sc) { w1.scrollTop = sc[0]; w1.scrollLeft = sc[1]; }
    jrGridInit();
    if (!(ed && jrEdit(ed.uid, ed.kind, ed))) {
      if (inGrid) jrGrid.focus();
      else if (fsel) { const el = $(fsel, box); if (el) { if (typed != null) el.value = typed; el.focus({ preventScroll: true }); if (caret) try { el.setSelectionRange(caret[0], caret[1]); } catch {} } }
    }
    jrSaveState();
    const inp = $(".jr-search input", box);
    inp.oninput = () => {
      const v = inp.value;
      if (!capped()) return drawJournal(v);
      clearTimeout(jrFindT); // серверээс нэрээр хайна (одоогийн бүлэг/архив дотроо)
      jrFindT = setTimeout(async () => {
        const t = ++jrTok;
        try { const d = await jrViewData(v); if (t === jrTok) { jr = d; drawJournal(jrQ()); } } catch (e) { if (t === jrTok) toast(e.message, true); }
      }, 400);
    };
  };
  // Эрэмбэ, шүүлт өөрчлөгдсөн: хадгалаад, хуудас хязгаарлагдсан бол серверээс дахин авна.
  const jrSFChanged = () => { jrSFSave(); if (capped()) return jrSwitch({ ...jrView }); jrRedraw(); };
  const jrRedraw = () => drawJournal(jrQ());
  // Засвар дуусаад (гол өөр газар шилжсэн) — дарсан товчны үйлдлийг тасалдуулахгүйн тулд түр хүлээж дахин зурна.
  const jrRedrawSoon = () => { clearTimeout(jrRT); jrRT = setTimeout(() => { if (!jrEd && jrDirty) jrRedraw(); }, 400); };
  // Шүүлтүүр солих (бүлэг, бүлэггүй, архив) — хязгаарлагдсан бол серверээс шүүнэ.
  const jrSwitch = async (v) => {
    const prev = jrView, q = jrQ(), t = ++jrTok;
    jrView = { group: null, none: false, archived: false, ...v };
    $("#journal")?.classList.add("jr-busy");
    try { const d = await jrViewData(q); if (t !== jrTok) return; jr = d; drawJournal(q, true); }
    catch (e) { if (t === jrTok) { jrView = prev; toast(e.message, true); } }
    finally { if (t === jrTok) $("#journal")?.classList.remove("jr-busy"); }
  };
  // Хадгалсан суралцагчийг ачаалсан бүх жагсаалтад шинэчилнэ; архивлах/сэргээхэд нөгөө жагсаалтад нь (нүднийх нь хамт) нэмнэ.
  const jrPatch = (st) => {
    const fix = { alias: st.alias || "", group: st.group || "", archived: !!st.archived, archived_at: st.archived_at || "" }; // omitempty талбарууд
    if (st.name) fix.name = st.name;
    if (st.account_name) fix.account_name = st.account_name;
    let src = null;
    for (const d of [jr, jrAll, jrArc]) { const s = d?.students.find((x) => x.user_id === st.user_id); if (s) { Object.assign(s, fix); src ||= s; } }
    const home = fix.archived ? jrArc : jrAll;
    if (src && home && !home.students.some((x) => x.user_id === st.user_id)) {
      home.students.push({ ...src });
      const cl = jrCellsOf(st.user_id); if (Object.keys(cl).length) (home.cells ||= {})[st.user_id] = cl;
    }
  };
  // PUT …/journal/students/{uid} — {alias?, group?, archived?}. Хариугаар өгөгдөл, тоог шинэчилж, зурна (засварлаж байвал мөрийг л).
  const jrSave = async (uid, patch) => {
    const k = ++jrSeq; jrLast[uid] = k;
    try {
      const r = await api(`/api/me/courses/${c.id}/journal/students/${encodeURIComponent(uid)}`, { method: "PUT", body: patch });
      if (jrLast[uid] === k && r?.student) jrPatch(r.student);
      jrSetCnt(r, k);
      return r;
    } finally { jrRefresh(uid); }
  };
  const jrRefresh = (uid) => { if (jrEd) { jrPaintRow(uid); jrPaintChips(); jrDirty = true; } else jrRedraw(); };
  const jrPaintCell = (cell, kind, s, saving) => { cell.classList.remove("jr-editing"); cell.classList.toggle("jr-saving", !!saving); cell.innerHTML = kind === "alias" ? jrNameHTML(s) : esc(s.group || ""); };
  // Дүнгийн нүдийг (нэр, бүлгээс бусад) дахин будна: текст, класс, тайлбар — сонголт (.sel), идэвхтэй нүд (.jr-act) хэвээр.
  const jrPaintTd = (td, col, s) => {
    if (jrEd && td.contains(jrEd.el)) return;
    const [t, k, tip] = jrCellView(col, s), keep = ["sel", "jr-act", "jr-hx"].filter((x) => td.classList.contains(x)).join(" ");
    td.className = jrTdClass(col, k) + (keep ? " " + keep : ""); td.textContent = t;
    if (tip) td.title = tip; else td.removeAttribute("title");
  };
  // Засварлаж байх үед мөрүүд байрандаа үлдэнэ (хурдан оруулахад үсрэхгүй): зөвхөн нүд, шүүлтүүрийн тоо шинэчлэгдэнэ.
  const jrPaintRow = (uid) => {
    const s = jrFind(uid), tr = s && $(`#journal tr[data-uid="${CSS.escape(uid)}"]`); if (!tr) return;
    const nm = $(":scope > th.jr-name", tr), g = $(":scope > td.jr-g", tr);
    if (nm && !nm.contains(jrEd?.el || null)) jrPaintCell(nm, "alias", s, false);
    if (g && !g.contains(jrEd?.el || null)) jrPaintCell(g, "group", s, false);
    tr.classList.toggle("jr-gone", !jrInView(s)); // одоогийн шүүлтээс гарсан — засвар дуусахад алга болно
  };
  // Өгсөн суралцагчдын дүнгийн нүд, нийт дүн, хөлийн статистикийг дахин будна (бүтэн дахин зурахгүй).
  const jrPaintCells = (uids) => {
    const cols = jrCols();
    for (const uid of new Set(uids)) {
      const s = jrFind(uid), tr = jrRowEls.get(uid); if (!s || !tr || !tr.isConnected) continue;
      cols.forEach((col, i) => { if (i > 1 && tr.children[i]) jrPaintTd(tr.children[i], col, s); });
    }
    const tf = $("#journal tfoot"); if (tf && !tf.contains(document.activeElement)) tf.innerHTML = jrFootHTML();
    jrSelInfo();
  };
  const jrPaintChips = () => {
    const el = $("#journal .jr-chips"), html = jrChipsHTML();
    if (el && html) el.outerHTML = html; else if (html) $("#journal .jr-head")?.insertAdjacentHTML("afterend", html);
    const dl = $("#jrGroups"); if (dl) dl.innerHTML = jrGroupOpts();
  };

  /* ---- Гар дүн, тэмдэг: шууд харагдана (optimistic), багцаар хадгална (POST …/journal/marks). Засвар 400 мс тасрахад
     (эсвэл 50 нүд / 3 секунд хуримтлагдахад) илгээнэ, гэхдээ POST хооронд дор хаяж JR_GAP — хурдан бичихэд олон засвар нэг
     хүсэлтэд нийлнэ. Нэг удаад нэг хүсэлт; нүд бүрийн base нь сүүлд мэдсэн ver, before нь сервер дээрх (мэдэгдэж буй) төлөв —
     зөвхөн өөрчлөгдсөн талбарыг (v, m) илгээнэ. Зөрчил (өөр багш өөрчилсөн) бол одоогийн утгыг харуулж улбар шар хүрээгээр
     тэмдэглэнэ; сервер татгалзсан нүдийг буцаана. Сүлжээ, 429, 5xx алдаанд нүд хүлээгдэж буй хэвээр үлдэж, хүлээгээд
     (429 — серверийн retry_after, бусад — 2, 4, 8 … 60 сек) дахин илгээнэ. ---- */
  const JR_GAP = 1100; // мс — сервер: багш тус бүрт секундэд 2 багц (дараалан 120)
  let jrBat = [], jrQT = 0, jrQBusy = false, jrQMsg = "", jrUndoSt = null, jrRLT = 0, jrQLast = 0, jrQRetry = 0, jrQFail = 0;
  const jrU = () => (jrUndoSt ||= G.createUndo(100));
  const jrPendAdd = (k, d) => { const n = (jrPend.get(k) || 0) + d; if (n > 0) jrPend.set(k, n); else jrPend.delete(k); };
  const jrSaveState = () => { const el = $("#journal [data-jr-savest]"); if (el) el.textContent = jrQFail && jrBat.length && !jrQBusy ? jrQMsg : jrQBusy || jrBat.length ? "Хадгалж байна…" : jrQMsg; };
  // Хадгалагдаагүй (хүлээгдэж буй, илгээж буй) засвартай үед хуудас хаахаас өмнө сануулна. Сургалтын засварлагчаас гарсан
  // (cleanup) бол дараалал хоосорсны дараа сонсогчийг хасна (хуучин хаалт санах ойд үлдэхгүй).
  const jrUnload = (e) => { if (jrQBusy || jrBat.length || jrPend.size) { e.preventDefault(); e.returnValue = ""; } };
  addEventListener("beforeunload", jrUnload);
  let jrGone = false;
  const jrUnloadOff = () => { if (jrGone && !jrQBusy && !jrBat.length && !jrPend.size) removeEventListener("beforeunload", jrUnload); };
  const jrMarkSet = (uid, mid, st, ver) => { const row = (jrMarks[uid] ||= {}), cur = row[mid]; row[mid] = { v: st.v ?? null, m: st.m || "", ver: ver ?? cur?.ver ?? 0 }; };
  const jrSetGrade = (uid, g) => { for (const d of [jr, jrAll, jrArc]) { const s = d?.students.find((x) => x.user_id === uid); if (s) s.grade = g; } };
  const jrReloadSoon = () => { clearTimeout(jrRLT); jrRLT = setTimeout(() => { if (jrEd || jrQBusy || jrBat.length) jrReloadSoon(); else loadJournal(); }, 700); };
  // Дараагийн илгээлт: сүүлийн засвараас idle мс, өмнөх POST-оос JR_GAP, алдааны дараах хүлээлтээс эрт биш.
  const jrSchedule = (idle) => {
    clearTimeout(jrQT);
    if (jrQBusy || !jrBat.length) return;
    const now = Date.now(), at = Math.max(now + idle, jrQLast + JR_GAP, jrQRetry);
    jrQT = setTimeout(jrFlush, at - now);
  };
  // cells: [{uid, mid, v?, m?}] — v/m өгөөгүй бол хэвээр. Өөрчлөгдсөн нүдний тоог буцаана.
  const jrApply = (src, cells, noUndo) => {
    const rec = []; let batch = jrBat[jrBat.length - 1];
    for (const x of cells) {
      const cur = jrMk(x.uid, x.mid) || {}, before = { v: cur.v ?? null, m: cur.m || "" };
      const after = { v: (x.mid.startsWith("l:") || x.mid.startsWith("m:")) ? null : x.v === undefined ? before.v : x.v, m: x.m === undefined ? before.m : x.m };
      if (before.v === after.v && before.m === after.m) continue;
      const k = x.uid + "|" + x.mid;
      if (!batch || batch.src !== src || batch.cells.size >= 2000) jrBat.push((batch = { src, cells: new Map(), t: Date.now() }));
      if (!batch.cells.has(k)) { batch.cells.set(k, { uid: x.uid, col: x.mid, before }); jrPendAdd(k, 1); }
      jrMarkSet(x.uid, x.mid, after); delete jrConfl[k];
      rec.push({ uid: x.uid, col: x.mid, before, after });
    }
    if (!rec.length) return 0;
    if (!noUndo) jrU().push({ cells: rec });
    jrPaintCells(rec.map((x) => x.uid));
    const n = jrBat.reduce((a, b) => a + b.cells.size, 0);
    jrSchedule(n >= 50 || Date.now() - jrBat[0].t > 3000 ? 0 : 400);
    jrSaveState();
    return rec.length;
  };
  const jrFlush = async () => {
    clearTimeout(jrQT);
    if (jrQBusy || !jrBat.length) return;
    const now = Date.now();
    if (now < jrQLast + JR_GAP || now < jrQRetry) return jrSchedule(0);
    const b = jrBat.shift(), list = [...b.cells.values()];
    // Хойно хүлээгдэж буй багц дахь ижил нүд (шинэ засвар) — түүний before-ийг серверийн шинэ төлөвөөр солино.
    const next = (k) => { for (const x of jrBat) { const o = x.cells.get(k); if (o) return o; } return null; };
    const edits = [];
    for (const o of list) {
      const mk = jrMk(o.uid, o.col) || {}, v = mk.v ?? null, m = mk.m || "", e = { uid: o.uid, col: o.col, base: mk.ver || 0 };
      if (!o.col.startsWith("l:") && !o.col.startsWith("m:") && v !== o.before.v) e.v = v;
      if (m !== o.before.m) e.m = m;
      if ("v" in e || "m" in e) edits.push(e); // буцаад анхны утгаа авсан нүдийг илгээхгүй
    }
    let requeue = false;
    if (edits.length) {
      jrQBusy = true; jrQLast = now; jrSaveState();
      try {
        const r = await api(`/api/me/courses/${c.id}/journal/marks`, { method: "POST", body: { src: b.src, edits } });
        jrQFail = 0; jrQRetry = 0;
        for (const x of r.saved || []) {
          const k = x.uid + "|" + x.col, n = next(k), st = { v: x.v ?? null, m: x.m || "" };
          jrSavedSeq.set(k, jrSeq);
          if (n) { n.before = st; jrMarkSet(x.uid, x.col, jrMk(x.uid, x.col) || {}, x.ver); } // шинэ засвар хэвээр, ver л шинэчлэгдэнэ
          else jrMarkSet(x.uid, x.col, st, x.ver);
        }
        for (const x of r.conflicts || []) {
          const k = x.uid + "|" + x.col, n = next(k), cur = { v: x.cur?.v ?? null, m: x.cur?.m || "" };
          jrSavedSeq.set(k, jrSeq);
          if (n) { n.before = cur; jrMarkSet(x.uid, x.col, jrMk(x.uid, x.col) || {}, x.cur?.ver || 0); }
          else jrMarkSet(x.uid, x.col, cur, x.cur?.ver || 0);
          jrConfl[k] = x.cur?.by_name || "";
        }
        for (const x of r.rejected || []) {
          const k = x.uid + "|" + x.col, o = b.cells.get(k), n = next(k); if (!o) continue;
          if (n) n.before = o.before; else jrMarkSet(x.uid, x.col, o.before);
        }
        for (const uid in r.grades || {}) jrSetGrade(uid, r.grades[uid]);
        const nc = r.conflicts?.length || 0, nr = r.rejected?.length || 0;
        if (nc) toast(`${nc} нүдийг өөр багш өөрчилсөн байна — одоогийн утгыг харууллаа`, true);
        if (nr) toast(`${nr} нүд хадгалагдсангүй: ${r.rejected[0].reason}`, true);
        jrQMsg = nc || nr ? "" : "Хадгалагдлаа ✓";
      } catch (e) {
        const st = e.status;
        if (!st || st === 408 || st === 429 || st >= 500) {
          // Түр алдаа: засвар алдагдахгүй — багцыг дарааллын эхэнд буцааж, хүлээгээд дахин илгээнэ.
          requeue = true; jrQFail++;
          const ra = +e.data?.retry_after || 0, wait = st === 429 && ra > 0 ? Math.min(ra, 300) * 1000 : Math.min(60000, 2000 * 2 ** Math.min(jrQFail - 1, 5));
          jrQRetry = Date.now() + wait;
          jrQMsg = `Хадгалагдаагүй — ${Math.ceil(wait / 1000)} сек дараа дахин оролдоно…`;
          if (jrQFail === 1) toast(st === 429 ? `${e.message}. Засварууд хадгалагдаагүй байна — автоматаар дахин оролдоно.` : "Сүлжээний алдаа — засварууд хадгалагдаагүй байна, автоматаар дахин оролдоно. Хуудсаа хаахгүй байна уу.", true);
        } else {
          for (const o of list) { const n = next(o.uid + "|" + o.col); if (n) n.before = o.before; else jrMarkSet(o.uid, o.col, o.before); }
          toast(e.message || "Хадгалагдсангүй — дахин оролдоно уу", true); jrQMsg = "Хадгалагдсангүй";
        }
      }
    }
    if (requeue) jrBat.unshift(b);
    else for (const o of list) jrPendAdd(o.uid + "|" + o.col, -1);
    jrQBusy = false; jrPaintCells(list.map((x) => x.uid)); jrSaveState();
    jrSchedule(0); jrUnloadOff();
  };
  const jrUndoDo = (redo) => {
    const e = redo ? jrU().redo() : jrU().undo();
    if (!e) return toast(redo ? "Дахих зүйл алга" : "Буцаах зүйл алга");
    const n = jrApply("undo", e.cells.map((x) => ({ uid: x.uid, mid: x.col, ...(redo ? x.after : x.before) })), true);
    toast(redo ? `Дахин хийлээ (${n} нүд)` : `Буцаалаа (${n} нүд)`);
  };
  // Нүдэнд бичсэн текстийг гар дүн болгоно: тоо (0–дээд оноо, 2 хүртэлх орон), Ч/Т, хоосон (арилгана). Алдаа бол {err, why}.
  const jrParseMark = (col, raw) => {
    const t = jrNorm(raw), low = t.toLowerCase();
    if (!t) return { v: null, m: "" };
    if (low === "ч" || low === "ex") return { m: "EX" };
    if (col.t === "met") return low === "т" || low === "ab" ? { err: JR_MET_ONLY_EX, why: "«Т» — хэмжүүрийн нүдэнд болохгүй" } : { ro: true };
    if (low === "т" || low === "ab") return { m: "AB" };
    if (col.t === "les") return { ro: true };
    if (col.col.kind === "pass") {
      if (["1", "+", "✓", "тийм", "тэнцсэн"].includes(low)) return { v: 1, m: "" };
      if (["0", "-", "−", "✗", "үгүй", "тэнцээгүй"].includes(low)) return { v: 0, m: "" };
      return { err: "Тэнцсэн бол 1, тэнцээгүй бол 0 гэж бичнэ үү", why: `«${t.slice(0, 12)}» — 1 эсвэл 0` };
    }
    const n = G.parseNum(t), mx = col.col.max;
    if (n == null) return { err: `«${t.slice(0, 20)}» тоо биш байна — оноо, эсвэл Ч (чөлөөтэй), Т (тасалсан) гэж бичнэ үү`, why: `«${t.slice(0, 12)}» тоо биш` };
    if (n < 0 || n > mx) return { err: `Оноо 0–${jrNum(mx)} хооронд байх ёстой`, why: n < 0 ? `${jrNum(n)} < 0` : `${jrNum(n)} > ${jrNum(mx)}` };
    return { v: Math.round(n * 100) / 100, m: "" };
  };
  const jrMarkText = (mk) => (mk?.m === "EX" ? "Ч" : mk?.m === "AB" ? "Т" : mk?.v == null ? "" : jrNum(mk.v));
  // Даалгаврын оноог нүдэнд шууд засаж болох эсэх: рубрикгүй, хариу илгээсэн, тэмдэггүй нүд.
  const jrAsgInline = (col, uid) => col?.t === "les" && col.l.kind === "assignment" && !col.l.rubric && !!jrCellsOf(uid)[col.l.id]?.asg && !jrMk(uid, col.mid)?.m;
  const jrEdKind = (kind) => (kind === "alias" || kind === "group" ? kind : jrColBy(kind)?.t === "man" ? "mark" : "asg");
  // Сонголт дахь дүнгийн (хичээл, гар багана) нүднүүд.
  const jrSelCells = () => { const s = jrGrid?.sel(), out = []; if (!s) return out; const cs = s.cols.map(jrColBy).filter((x) => x && (x.t === "les" || x.t === "man" || x.t === "met")); for (const uid of s.rows) for (const col of cs) out.push({ uid, col }); return out; };
  const JR_MET_ONLY_EX = "Хэмжүүрийн нүдэнд зөвхөн «Ч» (чөлөөлөх) тэмдэг тавина";
  const jrSetMark = (m) => {
    const all = jrSelCells(), cells = m === "AB" ? all.filter((x) => x.col.t !== "met") : all; // хэмжүүрийн нүдэнд «Т» тавихгүй (CONTRACT §4.2)
    if (!cells.length) { if (all.length) toast(JR_MET_ONLY_EX, true); return; }
    const off = cells.length === 1 && jrMk(cells[0].uid, cells[0].col.mid)?.m === m; // нэг нүдэнд дахин дарвал арилна
    const n = jrApply("grid", cells.map(({ uid, col }) => ({ uid, mid: col.mid, m: off ? "" : m })));
    if (n > 1) toast(`${n} нүдэнд «${m === "EX" ? "Ч" : "Т"}» тэмдэг тавилаа — буцаах бол энд дарна уу`, false, () => jrUndoDo(false));
  };
  const jrClearSel = () => {
    const cells = jrSelCells().filter(({ uid, col }) => { const mk = jrMk(uid, col.mid); return mk && (mk.m || mk.v != null); });
    const n = jrApply("clear", cells.map(({ uid, col }) => ({ uid, mid: col.mid, v: null, m: "" })));
    if (n) toast(`${n} нүд цэвэрлэгдлээ — буцаах бол энд дарна уу`, false, () => jrUndoDo(false));
  };
  // Ctrl+D: сонголтын эхний мөрийн утгыг доош бөглөнө (гар багана — утга, тэмдэг; хичээлийн нүд — тэмдэг).
  const jrFillDown = () => {
    const s = jrGrid?.sel(); if (!s || s.rows.length < 2) return toast("Доош бөглөхийн тулд хэд хэдэн мөр сонгоно уу (Shift+↓)");
    const out = [];
    for (const col of s.cols.map(jrColBy)) {
      if (!col || (col.t !== "les" && col.t !== "man" && col.t !== "met")) continue;
      const src = jrMk(s.rows[0], col.mid) || {};
      for (const uid of s.rows.slice(1)) out.push({ uid, mid: col.mid, v: src.v ?? null, m: src.m || "" });
    }
    const n = jrApply("fill", out);
    toast(n ? `${n} нүд бөглөгдлөө` : "Бөглөх нүд алга");
  };
  // Хуулах: тоог түүхийгээр (78, «78%» биш) TSV + HTML хүснэгтээр — Excel-д шууд тоо болж бууна.
  const jrCopyRows = (heads) => {
    const s = jrGrid?.sel(); if (!s) return null;
    const cs = s.cols.map(jrColBy).filter(Boolean), rows = heads ? [cs.map((x) => (x.t === "les" ? `${jrPos(x.l)} ${x.l.title}` : x.t === "man" ? x.col.title : x.t === "met" ? x.d.title : jrColLabel(x)))] : [];
    for (const uid of s.rows) { const st = jrFind(uid); if (st) rows.push(cs.map((x) => jrRaw(x, st))); }
    return rows;
  };
  const jrInGrid = () => { const a = document.activeElement; return !!(jr && jrGrid && !jrEd && a?.matches?.("#journal tbody tr[data-uid] > [data-c]")); };
  const onJrCopy = (e) => {
    if (!jrInGrid() || !e.clipboardData) return;
    const rows = jrCopyRows(false); if (!rows?.length) return;
    e.clipboardData.setData("text/plain", G.toTSV(rows)); e.clipboardData.setData("text/html", G.toHTML(rows)); e.preventDefault();
    const n = rows.length * rows[0].length; if (n > 1) toast(`${n} нүд хуулагдлаа`);
  };
  const jrCopyHeads = async () => {
    const rows = jrCopyRows(true); if (!rows) return;
    try { await navigator.clipboard.writeText(G.toTSV(rows)); toast("Толгойтойгоо хуулагдлаа"); } catch { toast("Хуулж чадсангүй — хөтчийн зөвшөөрлийг шалгана уу", true); }
  };
  /* Буулгах (Excel, Sheets-ээс): идэвхтэй нүднээс эхлэн байрлалаар, ачаалсан мөрүүд дээр. Гар баганад оноо/Ч/Т, хичээлийн нүдэнд
     зөвхөн Ч/Т, «Бүлэг» баганад 50 хүртэл мөр. Нэгээс олон нүд бол эхлээд урьдчилан харуулна. */
  const jrPaste = (data) => {
    const at = jrGrid?.active(); if (!at || !data.length) return;
    const cols = jrCols(), r0 = jrRowKeys.indexOf(at.r), c0 = cols.findIndex((x) => x.key === at.c); if (r0 < 0 || c0 < 0) return;
    const ok = [], groups = [], bad = []; let ro = 0, same = 0;
    data.forEach((line, i) => line.forEach((raw, j) => {
      const uid = jrRowKeys[r0 + i], col = cols[c0 + j], s = uid && jrFind(uid);
      if (!s || !col) { ro++; return; }
      if (col.t === "group") { const g = jrNorm(raw).slice(0, 40); if (g === (s.group || "")) same++; else if (groups.length < 50) groups.push({ uid, group: g }); else ro++; return; }
      if (col.t !== "les" && col.t !== "man" && col.t !== "met") { ro++; return; }
      const r = jrParseMark(col, raw), cur = jrMk(uid, col.mid) || {};
      if (r.ro) { ro++; return; }
      if (r.err) { bad.push(r.why); return; }
      const v = col.t === "les" || col.t === "met" ? null : r.v === undefined ? cur.v ?? null : r.v, m = r.m === undefined ? cur.m || "" : r.m;
      if (v === (cur.v ?? null) && m === (cur.m || "")) { same++; return; }
      ok.push({ uid, mid: col.mid, v, m });
    }));
    const n = ok.length + groups.length, total = data.reduce((a, l) => a + l.length, 0);
    const run = async () => {
      const k = jrApply("paste", ok);
      for (const g of groups) { try { await jrSave(g.uid, { group: g.group }); } catch (e) { toast(e.message, true); break; } }
      toast(`${k + groups.length} нүд шинэчлэгдлээ` + (k ? " — буцаах бол энд дарна уу" : ""), false, k ? () => jrUndoDo(false) : undefined);
    };
    if (total === 1) { if (bad.length) return toast(`Буулгасангүй: ${bad[0]}`, true); if (ro) return toast("Энэ нүдэнд бичих боломжгүй", true); if (n) run(); return; }
    const m = jrModal(`<span class="eyebrow">Буулгах</span><h3 class="h3">${total} нүд буулгах гэж байна</h3>
      <p class="jr-paste-sum"><b>${n} нүд шинэчлэгдэнэ</b>${bad.length ? ` · <span class="an-bad">${bad.length} алдаатай (${esc(bad[0])}${bad.length > 1 ? " …" : ""})</span>` : ""}${ro ? ` · ${ro} бичих боломжгүй` : ""}${same ? ` · ${same} өөрчлөгдөхгүй` : ""}</p>
      <p class="muted small">Идэвхтэй нүднээс баруун, доош байрлалаар буулгана. Гар баганад оноо эсвэл Ч/Т, хичээлийн нүдэнд зөвхөн Ч/Т, платформын хэмжүүрийн нүдэнд зөвхөн Ч, «Бүлэг» баганад 50 хүртэл мөр бичигдэнэ. Алдаатай, бичих боломжгүй нүдийг алгасна.</p>
      <div class="jr-acts jr-acts-end"><button type="button" class="btn btn-ghost btn-sm" data-close>Болих</button><button type="button" class="btn btn-gold btn-sm" data-jr-paste-go${n ? "" : " disabled"}>Хэрэглэх</button></div>`, 520);
    $("[data-jr-paste-go]", m).addEventListener("click", () => { jrClose(m); run(); });
    $(n ? "[data-jr-paste-go]" : "[data-close]", m).focus();
  };
  const onJrPaste = (e) => {
    if (!jrInGrid() || !e.clipboardData) return;
    const text = e.clipboardData.getData("text/plain"); if (!text) return;
    e.preventDefault(); jrPaste(G.parseTSV(text).slice(0, 2000));
  };

  // Нүдэн дэх засварлагч: kind "alias" (журнал дахь нэр) | "group" (бүлэг) | баганын түлхүүр (гар дүн "c:…", даалгаврын оноо "l:…").
  // keep — дахин зурахын өмнөх утга, курсор.
  const jrEdit = (uid, kind, keep) => {
    if (jrEd) jrCommit(0);
    const tr = $(`#journal tr[data-uid="${CSS.escape(uid)}"]`), s = jrFind(uid), ek = jrEdKind(kind), col = ek === "mark" || ek === "asg" ? jrColBy(kind) : null, num = !!col;
    const cell = tr && (ek === "alias" ? $(":scope > th.jr-name", tr) : ek === "group" ? $(":scope > td.jr-g", tr) : $(`:scope > td[data-c="${CSS.escape(kind)}"]`, tr));
    if (!cell || !s || (ek === "asg" && !jrAsgInline(col, uid))) return false;
    clearTimeout(jrClickT); clearTimeout(jrRT);
    const asg = ek === "asg" ? jrCellsOf(uid)[col.l.id].asg : null;
    const orig = ek === "alias" ? s.name || "" : ek === "group" ? s.group || "" : ek === "mark" ? jrMarkText(jrMk(uid, col.mid)) : String(asg.score ?? ""), inp = document.createElement("input");
    Object.assign(inp, { className: "jr-edit" + (num ? " jr-edit-n" : ""), value: keep ? keep.value : orig, maxLength: ek === "alias" ? 80 : ek === "group" ? 40 : 8, autocomplete: "off", spellcheck: false, enterKeyHint: "next",
      placeholder: ek === "alias" ? s.account_name || s.name || "" : ek === "group" ? "Бүлгийн нэр…" : ek === "asg" ? "0–" + asg.max : col.col.kind === "pass" ? "1 / 0" : "0–" + jrNum(col.col.max) });
    if (ek === "group") inp.setAttribute("list", "jrGroups");
    if (num) inp.inputMode = "decimal";
    inp.setAttribute("aria-label", num ? `${s.name || ""} — ${ek === "asg" ? col.l.title + " (оноо)" : col.col.title} (Enter — хадгалж доош, Tab — баруун тийш, Esc — болих)` : `${s.name || ""} — ${ek === "alias" ? "журнал дахь нэр" : "бүлэг"} (Enter — хадгалж дараагийнх руу, Esc — болих)`);
    const who = ek === "alias" ? $(".jr-who", cell) : null;
    if (who) who.replaceWith(inp); else cell.replaceChildren(inp);
    cell.classList.add("jr-editing");
    jrEd = { uid, kind, ek, col, el: inp, cell, orig };
    const gk = ek === "alias" ? "name" : ek === "group" ? "group" : kind;
    if (jrGrid && !jrGrid.isActive(uid, gk)) jrGrid.setActive(uid, gk, { focus: false }); // сонголт хэвээр (Ctrl+Enter бөглөхөд)
    inp.addEventListener("keydown", (e) => {
      if (jrEd?.el !== inp || e.isComposing) return;
      if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); if ((e.ctrlKey || e.metaKey) && num) jrCommit(0, true); else jrCommit(e.shiftKey ? -1 : 1); }
      else if (e.key === "Tab" && num) { e.preventDefault(); e.stopPropagation(); jrCommit({ dc: e.shiftKey ? -1 : 1 }); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); jrCancel(); }
      else e.stopPropagation(); // хүснэгтийн товчлол (сум, Delete, ч/т) засварлагч дотор ажиллахгүй
    });
    // Өөр цонх руу шилжихэд (жагсаалтаас хуулах г.м.) засварлагч нээлттэй үлдэнэ; хуудсан дотор өөр газар дарвал хадгална.
    inp.addEventListener("blur", () => { if (!inp._done && jrEd?.el === inp && document.hasFocus()) jrCommit(0); });
    inp.focus({ preventScroll: !!keep });
    try { if (keep) inp.setSelectionRange(keep.s0, keep.s1); else inp.select(); } catch {}
    return true;
  };
  // Хадгалах (утга өөрчлөгдсөн бол): move 1/-1 — дараагийн/өмнөх мөр (Enter / Shift+Enter), {dc} — баруун/зүүн (Tab), 0 — гол өөр тийш.
  // fill — Ctrl+Enter: бичсэн утгаар сонгосон бүх нүдийг бөглөнө (гар дүн).
  const jrCommit = (move, fill) => {
    const ed = jrEd; if (!ed) return;
    const s = jrFind(ed.uid), v = jrNorm(ed.el.value), num = ed.ek === "mark" || ed.ek === "asg";
    let mark = null, score = null;
    const fail = (msg) => { toast(msg, true); if (!move && !fill) return jrCancel(true); ed.el.focus(); ed.el.select(); };
    if (s && ed.ek === "mark" && (v !== ed.orig || fill)) { mark = jrParseMark(ed.col, v); if (mark.err) return fail(mark.err); }
    if (s && ed.ek === "asg" && v !== ed.orig) {
      // Дээд оноо: хичээлийн max (сервер: max_score, 0 бол 100) — нүдний asg.max 0 байж болно («Оноо 0–0» биш).
      const n = G.parseNum(v), mx = +ed.col.l.max || +jrCellsOf(ed.uid)[ed.col.l.id]?.asg?.max || 100;
      if (n == null || !Number.isInteger(n) || n < 0 || n > mx) return fail(`Оноо 0–${mx} хооронд бүхэл тоо байх ёстой`);
      score = n;
    }
    ed.el._done = true; jrEd = null;
    if (num) {
      ed.cell.classList.remove("jr-editing");
      if (s) { ed.cell.textContent = ""; jrPaintTd(ed.cell, ed.col, s); }
      if (mark) {
        const cells = fill ? jrSelCells().filter((x) => x.col.t === "man" || mark.v === undefined) : [{ uid: ed.uid, col: ed.col }];
        jrApply(fill ? "fill" : "grid", cells.map((x) => ({ uid: x.uid, mid: x.col.mid, ...(x.col.t === "man" ? mark : { m: mark.m }) })));
      }
      if (score != null) jrAsgSave(ed.uid, ed.col, score);
      if (move || fill) { jrGrid?.setActive(ed.uid, ed.kind); if (move) jrGrid?.move(typeof move === "number" ? move : 0, move.dc || 0); }
      if (jrDirty) jrRedrawSoon();
      return;
    }
    let patch = null, view = s;
    if (s && ed.kind === "group" && v !== ed.orig) { patch = { group: v }; view = { ...s, group: v }; }
    if (s && ed.kind === "alias" && v !== ed.orig) {
      const acc = s.account_name || s.name, want = !v || v === acc ? "" : v; // хоосон эсвэл бүртгэлийн нэр — бүртгэлийн нэр рүүгээ буцна
      if (want !== (s.alias || "")) { patch = { alias: want }; view = { ...s, alias: want, name: want || acc }; }
    }
    const dl = $("#jrGroups"); // шинэ бүлгийг дараагийн мөрийн санал болголтод шууд нэмнэ
    if (patch?.group && dl && ![...dl.options].some((o) => jrLow(o.value) === jrLow(v))) dl.insertAdjacentHTML("beforeend", `<option value="${esc(v)}"></option>`);
    let next = null;
    if (move) { let r = ed.cell.closest("tr"); do r = move > 0 ? r.nextElementSibling : r.previousElementSibling; while (r && !r.dataset.uid); next = r?.dataset.uid; }
    if (s) jrPaintCell(ed.cell, ed.kind, view, !!patch); else jrDirty = true;
    if (patch) jrSave(ed.uid, patch).catch((e) => toast(e.message, true));
    if (next && jrEdit(next, ed.kind)) return;
    if (move) ed.cell.focus({ preventScroll: true }); // сүүлийн мөр — нүдэн дээрээ үлдэнэ
    if (jrDirty) { if (move) jrRedraw(); else jrRedrawSoon(); }
  };
  const jrCancel = (noFocus) => {
    const ed = jrEd; if (!ed) return;
    ed.el._done = true; jrEd = null;
    const s = jrFind(ed.uid);
    if (ed.col) { ed.cell.classList.remove("jr-editing"); if (s) { ed.cell.textContent = ""; jrPaintTd(ed.cell, ed.col, s); } }
    else if (s) jrPaintCell(ed.cell, ed.kind, s, false);
    if (!noFocus) ed.cell.focus({ preventScroll: true });
    if (jrDirty) jrRedraw();
  };
  // Даалгаврын оноог нүднээс шууд: PUT …/submissions/{uid} {score} — тайлбар (feedback) илгээхгүй тул хадгалагдсан нь хэвээр.
  const jrAsgSave = async (uid, col, score) => {
    const x = jrCellsOf(uid)[col.l.id]?.asg; if (!x) return;
    const old = x.score, k = uid + "|" + col.mid;
    x.score = score; jrPendAdd(k, 1); jrPaintCells([uid]);
    try { await api(`/api/courses/${c.id}/lessons/${col.l.id}/submissions/${encodeURIComponent(uid)}`, { method: "PUT", body: { score } }); jrQMsg = "Хадгалагдлаа ✓"; jrReloadSoon(); }
    catch (e) { if (old == null) delete x.score; else x.score = old; toast(e.message, true); }
    finally { jrPendAdd(k, -1); jrPaintCells([uid]); jrSaveState(); jrUnloadOff(); }
  };
  // Нүдийг нээх: detail (Space, хүрэлт) — дэлгэрэнгүй; эс бөгөөс (Enter, F2, хоёр товшилт) засах, уншихын нүд бол дэлгэрэнгүй.
  const jrOpen = (uid, col, detail) => {
    if (!col) return;
    if (col.t === "name") return detail ? jrStudentModal(uid, true) : jrEdit(uid, "alias");
    if (col.t === "group") return jrEdit(uid, "group");
    if (col.t === "man") return jrEdit(uid, col.key);
    if (col.t === "met") return jrMetCellMenu(uid, col);
    if (col.t === "les") return !detail && jrAsgInline(col, uid) ? jrEdit(uid, col.key) : jrCellModal(uid, col.l.id);
    if (col.t === "fin") return jrGradeModal(uid);
    return jrStudentModal(uid);
  };
  /* Гарнаас (хүснэгтийн нүдэн дээр, засварлагчийн гадна): сум — шилжих, Shift+сум — сонголт сунгах, Ctrl+сум — өгөгдлийн зах,
     Tab, Home/End, PageUp/Down, Enter/F2 — засах/дэлгэрэнгүй, Space — дэлгэрэнгүй, Shift/Ctrl+Space — мөр/багана, Ctrl+A,
     Delete — цэвэрлэх, Ctrl+Z/Y, Ctrl+D, Ctrl+F, Alt+↓ — баганын цэс, ч/т — тэмдэг, ? — товчлолын жагсаалт. */
  const jrKey = (e) => {
    if (e.target.matches?.("[data-jr-outof]")) { // «Нэгдсэн хувь»: Enter — хадгална (change), Esc — буцаана
      if (e.key === "Enter") { e.preventDefault(); e.target.blur(); return true; }
      if (e.key === "Escape") { e.target.value = jrOn() ? jrNum(jrConf.cfg.out_of, 1) : ""; jrUniErr(""); e.target.blur(); return true; }
      return false;
    }
    const cell = jr && jrGrid && e.target.matches?.("#journal tbody tr[data-uid] > [data-c]") ? e.target : null;
    if (!cell || e.isComposing) return false;
    const uid = cell.parentElement.dataset.uid, key = cell.dataset.c, col = jrColBy(key); if (!col) return false;
    if (!jrGrid.isActive(uid, key)) jrGrid.setActive(uid, key, { focus: false, scroll: false });
    const k = e.key, ctrl = e.ctrlKey || e.metaKey, sh = e.shiftKey, hit = () => { e.preventDefault(); return true; };
    const arrow = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[k];
    if (arrow) {
      if (e.altKey) { if (k !== "ArrowDown") return false; jrColMenu(key); return hit(); }
      jrGrid.move(arrow[0], arrow[1], { extend: sh, jump: ctrl }); return hit();
    }
    if (e.altKey) return false;
    if (k === "Tab") return !ctrl && jrGrid.move(0, sh ? -1 : 1) ? hit() : false;
    if (k === "Home" || k === "End") { jrGrid.edge(ctrl ? (k === "Home" ? "first" : "last") : k === "Home" ? "rowStart" : "rowEnd", sh); return hit(); }
    if (k === "PageUp" || k === "PageDown") { jrGrid.page(k === "PageUp" ? -1 : 1, sh); return hit(); }
    if (ctrl) {
      switch (e.code) {
        case "KeyA": jrGrid.selectAll(); return hit();
        case "KeyZ": jrUndoDo(sh); return hit();
        case "KeyY": jrUndoDo(true); return hit();
        case "KeyD": jrFillDown(); return hit();
        case "KeyF": { const i = $("#journal .jr-search input"); if (!i) return false; i.focus(); i.select(); return hit(); }
        case "KeyC": if (!sh) return false; jrCopyHeads(); return hit();
        case "Space": jrGrid.selectCol(); return hit();
      }
      return false;
    }
    if (k === " ") { if (sh) jrGrid.selectRow(); else jrOpen(uid, col, true); return hit(); }
    if (k === "Enter" || k === "F2") { jrOpen(uid, col, false); return hit(); }
    if (k === "Escape") return jrGrid.collapse() ? hit() : false;
    if (k === "Delete" || k === "Backspace") { jrClearSel(); return hit(); }
    if (k === "?") { jrHelp(); return hit(); }
    if (k.length === 1 && !e.repeat) {
      const low = k.toLowerCase(), grade = col.t === "les" || col.t === "man" || col.t === "met";
      if (grade && jrConf.has && (low === "ч" || low === "т")) { jrSetMark(low === "ч" ? "EX" : "AB"); return hit(); }
      if (col.t === "group") { jrEdit(uid, "group", { value: k, s0: 1, s1: 1 }); return hit(); } // бүлгийн нүдэнд шууд бичиж эхэлнэ (Excel шиг)
      if (col.t === "man" || (/\d/.test(k) && jrAsgInline(col, uid))) { jrEdit(uid, key, { value: k, s0: 1, s1: 1 }); return hit(); }
    }
    return false;
  };
  // Хоёр товшилт: нэр дээр — журнал дахь нэрийг засна (нэг товшилтын дэлгэрэнгүй цонхыг цуцална); дүнгийн нүд дээр — засах/дэлгэрэнгүй.
  const onJrDblClick = (e) => {
    if (!jr || e.target.closest(".jr-edit")) return;
    const nm = e.target.closest("#journal tbody th.jr-name[data-jr-student]");
    if (nm) {
      clearTimeout(jrClickT); jrClickT = 0; getSelection()?.removeAllRanges();
      jrEdit(nm.closest("tr").dataset.uid, "alias");
      return;
    }
    const td = e.target.closest("#journal tbody tr[data-uid] > td[data-c]"); if (!td || td.dataset.c === "group") return;
    getSelection()?.removeAllRanges(); jrOpen(td.parentElement.dataset.uid, jrColBy(td.dataset.c), false);
  };
  // Хулгана: дарж сонгоно, Shift+дарж эсвэл чирж муж сонгоно (нэрийн нүдийг чирэх нь бүлэгт зөөх хэвээр).
  const JR_FINE = matchMedia("(pointer:fine)");
  let jrDragSel = false;
  const jrCellAt = (t) => t.closest?.("#journal tbody tr[data-uid] > [data-c]");
  const onJrMouseDown = (e) => {
    if (!jr || !jrGrid || e.button !== 0 || e.target.closest(".jr-edit")) return;
    const cell = jrCellAt(e.target); if (!cell) return;
    const uid = cell.parentElement.dataset.uid, key = cell.dataset.c;
    if (e.shiftKey && jrGrid.active()) { e.preventDefault(); jrGrid.extendTo(uid, key, { scroll: false }); return; }
    jrGrid.setActive(uid, key, { focus: false, scroll: false });
    if (cell.tagName === "TD") { jrDragSel = true; window.addEventListener("mouseup", () => { jrDragSel = false; }, { once: true }); }
  };
  // Хэмжүүрийн нүдэн дээр баруун товч — нүдний цэс («Яаж бодогдсон бэ?», «Чөлөөлөх (Ч)»).
  const onJrCtx = (e) => {
    const td = jr && e.target.closest?.("#journal tbody tr[data-uid] > td[data-c^='m:']"); if (!td) return;
    const col = jrColBy(td.dataset.c); if (!col || col.t !== "met") return;
    e.preventDefault(); jrGrid?.setActive(td.parentElement.dataset.uid, col.key, { focus: false, scroll: false }); jrMetCellMenu(td.parentElement.dataset.uid, col);
  };
  const onJrMouseOver = (e) => {
    if (!jrDragSel || !(e.buttons & 1) || jrEd) return;
    const cell = jrCellAt(e.target); if (!cell || jrGrid.sel()?.count === 1 && jrGrid.isActive(cell.parentElement.dataset.uid, cell.dataset.c)) return;
    jrGrid.extendTo(cell.parentElement.dataset.uid, cell.dataset.c, { focus: false, scroll: false });
  };

  /* ---- Дүнгийн тохиргоо (PUT …/journal/config): «Нэгдсэн хувь», гар баганууд, тооцох арга, жин, хуваарь ---- */
  const JR_CATS = [{ id: "exam", name: "Шалгалт", w: 40 }, { id: "asg", name: "Даалгавар", w: 30 }, { id: "manual", name: "Гар дүн", w: 20 }, { id: "lesson", name: "Хичээл (идэвх)", w: 10 }];
  const jrDefCfg = (outOf = 100, on = false) => ({ v: 1, on, mode: "avg", out_of: outOf, cats: JR_CATS.map((x) => ({ ...x })), lesson_cat: {}, cols: [], scale: { preset: "pct" }, pass: 60, missing: "zero", round: 1 });
  // Одоогийн тохиргоонд (байхгүй бол анхдагч) ганц өөрчлөлт (mut) хийж хадгална. 409 (өөр багш өөрчилсөн) бол шинэ тохиргоонд
  // дахин хэрэглэж нэг удаа давтана. dry — юу ч хадгалахгүй, үнэлгээ өөрчлөгдөх суралцагчдыг буцаана.
  const jrCfgPut = async (mut, dry) => {
    const send = (base, ver) => { const cfg = base ? JSON.parse(JSON.stringify(base)) : jrDefCfg(); mut(cfg); return api(`/api/me/courses/${c.id}/journal/config${dry ? "?dry_run=1" : ""}`, { method: "PUT", body: { ver, config: cfg } }); };
    let r;
    try { r = await send(jrConf.cfg, jrConf.ver); }
    catch (e) { if (e.status !== 409 || dry) throw e; r = await send(e.data?.config || null, +e.data?.ver || 0); }
    if (!dry) { jrConf = { cfg: r.config, ver: +r.ver || 0, has: true }; jrConfSeq = ++jrSeq; }
    return r;
  };
  const jrUniErr = (msg) => { const el = $("#journal .jr-uni-err"), inp = $("#journal [data-jr-outof]"); if (el) { el.textContent = msg; el.hidden = !msg; } if (inp) inp.setAttribute("aria-invalid", String(!!msg)); };
  // «Нэгдсэн хувь»: утга → тохиргоо асаж out_of солигдоно (тохиргоогүй бол анхдагчаар үүснэ); хоосон → унтарна (жин, багана хэвээр).
  let jrUniBusy = false;
  const jrOutOf = async (inp) => {
    if (jrUniBusy) return;
    const raw = inp.value.trim(), cur = jrOn() ? jrConf.cfg.out_of : null;
    let x = null;
    if (raw) {
      const n = G.parseNum(raw);
      if (n == null || n <= 0 || n > 100) return jrUniErr("Нэгдсэн хувь 0-ээс их, 100-аас ихгүй тоо байх ёстой (жишээ нь 70)");
      x = Math.round(n * 10) / 10;
      if (x <= 0) return jrUniErr("Нэгдсэн хувь 0-ээс их, 100-аас ихгүй тоо байх ёстой (жишээ нь 70)");
    }
    jrUniErr("");
    if (x === cur) { inp.value = x == null ? "" : jrNum(x, 1); return; }
    jrUniBusy = true; inp.disabled = true;
    try {
      await jrCfgPut((cfg) => { if (x == null) cfg.on = false; else { cfg.on = true; cfg.out_of = x; } });
      toast(x == null ? "Нэгдсэн хувь унтарлаа — тохиргоо, гар баганууд хэвээр" : `Нэгдсэн хувь ${jrNum(x, 1)}% — бүх хичээлийн дунджийг ${jrNum(x, 1)} хуваарьт тооцлоо ✓`);
      await loadJournal();
    } catch (e) { inp.disabled = false; jrUniErr(e.message); }
    finally { jrUniBusy = false; const i = $("#journal [data-jr-outof]"); if (i) i.disabled = false; }
  };
  const jrCatList = () => (jrConf.cfg?.cats?.length ? jrConf.cfg.cats : JR_CATS);
  // Гар багана нэмэх / засах.
  const jrColModal = (old) => {
    const x = old || { title: "", short: "", kind: "num", max: 10, cat: "", after: "", date: "" }, sel = (a, b) => (a === b ? " selected" : "");
    const m = jrModal(`<span class="eyebrow">Гар дүн</span><h3 class="h3">${old ? "Багана засах" : "Шинэ багана"}</h3>
      <p class="muted small">Платформоос гадуурх дүнг (ам шалгалт, цаасан даалгавар, идэвх, ирц) гараар оруулах багана. Нүдэнд оноогоо бичнэ; Ч — чөлөөтэй (тооцохгүй), Т — тасалсан (0).</p>
      <form class="jr-meta jr-colf" novalidate>
        <div class="jr-meta-f"><label>Нэр<input name="title" maxlength="40" value="${esc(x.title)}" placeholder="Ам шалгалт" autocomplete="off" required></label>
          <label>Товч нэр (толгойд)<input name="short" maxlength="8" value="${esc(x.short || "")}" placeholder="Ам1" autocomplete="off"></label></div>
        <div class="jr-meta-f"><label>Төрөл<select name="kind"><option value="num"${sel(x.kind, "num")}>Оноо</option><option value="pass"${sel(x.kind, "pass")}>Тэнцсэн/Тэнцээгүй</option></select></label>
          <label data-jr-max>Дээд оноо<input name="max" inputmode="decimal" maxlength="7" value="${esc(jrNum(x.max))}" autocomplete="off"></label></div>
        <div class="jr-meta-f"><label>Ангилал<select name="cat"><option value="">Гар дүн (анхдагч)</option>${jrCatList().filter((k) => k.id !== "manual").map((k) => `<option value="${esc(k.id)}"${sel(x.cat, k.id)}>${esc(k.name)}</option>`).join("")}</select></label>
          <label>Огноо<input name="date" type="date" value="${esc(x.date || "")}"></label></div>
        <label>Байрлал<select name="after"><option value="">Төгсгөлд (бүх хичээлийн ард)</option>${jr.lessons.map((l) => `<option value="${esc(l.id)}"${sel(x.after, l.id)}>${jrPos(l)} · ${esc(l.title)} — ард нь</option>`).join("")}</select></label>
        <p class="muted small">Ангилал нь «Ангиллын жинтэй» аргаар тооцоход хэрэглэгдэнэ. Огноо нь «Хугацаа өнгөрсөн бол 0» тооцоонд хугацаа болно.</p>
        <p class="form-error" role="alert"></p>
        <div class="jr-acts jr-acts-end">${old ? `<button type="button" class="btn btn-danger btn-sm" data-jr-coldel>${ico("trash", 15)}Устгах</button>` : ""}<button type="button" class="btn btn-ghost btn-sm" data-close>Болих</button><button class="btn btn-gold btn-sm">Хадгалах</button></div></form>`, 560);
    const f = $("form", m), F = f.elements, err = $(".form-error", f), mx = $("[data-jr-max]", f);
    const kindSync = () => { mx.hidden = F.kind.value === "pass"; }; kindSync();
    F.kind.addEventListener("change", kindSync);
    f.addEventListener("submit", async (e) => {
      e.preventDefault(); err.textContent = "";
      const v = { title: jrNorm(F.title.value), short: jrNorm(F.short.value), kind: F.kind.value, max: F.kind.value === "pass" ? 1 : G.parseNum(F.max.value), cat: F.cat.value, after: F.after.value, date: F.date.value };
      if (!v.title) { err.textContent = "Баганын нэрээ бичнэ үү"; return F.title.focus(); }
      if (v.max == null || v.max < 1 || v.max > 1000) { err.textContent = "Дээд оноо 1–1000 байх ёстой"; return F.max.focus(); }
      v.max = Math.round(v.max * 100) / 100;
      const b = $("button.btn-gold", f); b.disabled = true;
      try {
        await jrCfgPut((cfg) => {
          const y = { ...v }; if (y.cat && !cfg.cats.some((k) => k.id === y.cat)) y.cat = "";
          const cur = old && cfg.cols.find((z) => z.id === old.id);
          if (cur) Object.assign(cur, y); else cfg.cols.push({ id: "", ...y, deleted: false });
        });
        jrClose(m); toast(old ? "Багана хадгалагдлаа ✓" : `«${v.title}» багана нэмэгдлээ — нүдэнд оноогоо бичээд Enter дарна уу`);
        await loadJournal();
      } catch (x2) { err.textContent = x2.message; b.disabled = false; }
    });
    $("[data-jr-coldel]", f)?.addEventListener("click", () => { jrClose(m); jrColDel(old); });
    F.title.focus();
  };
  const jrColDel = async (col) => {
    if (!col || !confirm(`«${col.title}» баганыг устгах уу?\nОруулсан дүн нь журналд харагдахаа больж, нийт дүнд тооцогдохгүй.`)) return;
    try { await jrCfgPut((cfg) => { const y = cfg.cols.find((z) => z.id === col.id); if (y) y.deleted = true; }); toast(`«${col.title}» багана устлаа`); await loadJournal(); }
    catch (e) { toast(e.message, true); }
  };
  // «Дүнгийн тохиргоо»: Нэгдсэн хувь, тооцох арга (энгийн дундаж ↔ ангиллын жинтэй), ангилал ба жин, хичээл → ангилал,
  // хуваарь, хоосон дүн. Хадгалахын өмнө dry_run — хэдэн суралцагчийн үнэлгээ өөрчлөгдөхийг асууна.
  const JR_SCALES = [["pct", "Хувиар"], ["mn", "МУИС 12 шатлал (A … F)"], ["af", "A–F"], ["pass", "Тэнцсэн/Тэнцээгүй"]];
  const jrGradingModal = () => {
    const cfg = jrConf.cfg, st = JSON.parse(JSON.stringify(cfg || jrDefCfg(100, true))), L = jr.lessons;
    st.lesson_cat ||= {}; st.cats ||= [];
    const kindCat = { exam: "exam", assignment: "asg", lesson: "lesson" }, kindName = { exam: "шалгалт", assignment: "даалгавар", lesson: "хичээл" };
    const opt = (v, t, cur) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(t)}</option>`;
    const scales = st.scale?.preset === "custom" ? [...JR_SCALES, ["custom", "Өөрийн хуваарь"]] : JR_SCALES;
    const m = jrModal(`<span class="eyebrow">Журнал</span><h3 class="h3">Дүнгийн тохиргоо</h3>
      <form class="jr-gradef" novalidate>
        <div class="jr-gsec jr-gtop"><label class="jr-gout">Нэгдсэн хувь<span class="jr-uni-in"><input name="out_of" inputmode="decimal" maxlength="6" placeholder="—" value="${cfg && !cfg.on ? "" : esc(jrNum(st.out_of, 1))}" autocomplete="off"><i aria-hidden="true">%</i></span>
            <small class="muted">Нийт хувийг энэ хуваарьт шилжүүлнэ: 70 гэвэл 80%-ийн дундаж 56 болно. Хоосон орхивол нийт дүн тооцохгүй.</small></label>
          <fieldset class="jr-gmode"><legend>Тооцох арга</legend>
            <label class="check"><input type="radio" name="mode" value="avg"${st.mode !== "weighted" ? " checked" : ""}> Бүх хичээлийн энгийн дундаж</label>
            <label class="check"><input type="radio" name="mode" value="weighted"${st.mode === "weighted" ? " checked" : ""}> Ангиллын жинтэй</label></fieldset></div>
        <div class="jr-gsec" data-jr-cats></div>
        <div class="jr-gsec" data-jr-lc></div>
        <div class="jr-gsec jr-msec" data-jr-met hidden></div>
        <div class="jr-gsec"><h4>Дүнгийн хуваарь</h4><div class="jr-meta-f jr-g3"><label>Хуваарь<select name="preset">${scales.map(([v, t]) => opt(v, t, st.scale?.preset || "pct")).join("")}</select></label>
          <label>Тэнцэх босго, %<input name="pass" inputmode="decimal" maxlength="5" value="${esc(jrNum(st.pass))}" autocomplete="off"></label>
          <label>Бутархайн орон<select name="round">${[0, 1, 2].map((v) => opt(String(v), String(v), String(st.round ?? 1))).join("")}</select></label></div></div>
        <div class="jr-gsec"><h4>Хоосон дүн</h4><label>Үзээгүй хичээл, өгөөгүй шалгалт/даалгавар, оруулаагүй гар дүнг<select name="missing">${[["zero", "0 гэж тооцно"], ["zero_due", "Хугацаа өнгөрсөн бол 0"], ["skip", "Тооцохгүй"]].map(([v, t]) => opt(v, t, st.missing || "zero")).join("")}</select></label>
          <p class="muted small">Ч (чөлөөтэй) тэмдэгтэй нүд хэзээ ч тооцогдохгүй, Т (тасалсан) үргэлж 0.</p></div>
        <p class="form-error" role="alert"></p>
        <div class="jr-acts jr-acts-end" data-jr-step1><button type="button" class="btn btn-ghost btn-sm" data-close>Болих</button><button class="btn btn-gold btn-sm">Хадгалах</button></div>
        <div class="jr-dry" data-jr-dry hidden></div></form>`, 720);
    const f = $("form", m), F = f.elements, err = $(".form-error", f), catsBox = $("[data-jr-cats]", f), lcBox = $("[data-jr-lc]", f), metBox = $("[data-jr-met]", f), dry = $("[data-jr-dry]", f), step1 = $("[data-jr-step1]", f);
    const mode = () => (F.mode.value === "weighted" ? "weighted" : "avg");
    const draw = () => {
      const w = mode() === "weighted", sum = st.cats.reduce((a, k) => a + (+k.w || 0), 0);
      catsBox.hidden = !w;
      catsBox.innerHTML = `<h4>Ангилал ба жин</h4>${st.cats.map((k, i) => `<div class="jr-cat" data-i="${i}"><input data-cn maxlength="40" value="${esc(k.name)}" aria-label="Ангиллын нэр" autocomplete="off"><span class="jr-uni-in"><input data-cw inputmode="decimal" maxlength="5" value="${esc(jrNum(k.w))}" aria-label="«${esc(k.name)}» ангиллын жин" autocomplete="off"><i aria-hidden="true">%</i></span><button type="button" class="icon-btn" data-cat-del title="Ангиллыг хасах" aria-label="«${esc(k.name)}» ангиллыг хасах">${ico("x", 15)}</button></div>`).join("")}
        <div class="jr-acts"><button type="button" class="btn btn-glass btn-sm" data-cat-add${st.cats.length >= 12 ? " disabled" : ""}>${ico("plus", 14)}Ангилал</button><button type="button" class="btn btn-ghost btn-sm" data-cat-preset>Санал болгох: Шалгалт 40 · Даалгавар 30 · Гар дүн 20 · Хичээл 10</button></div>
        <p class="small ${Math.abs(sum - 100) > 1e-6 ? "jr-warn" : "muted"}" data-jr-wsum>${Math.abs(sum - 100) > 1e-6 ? `Жингийн нийлбэр ${jrNum(sum)} — 100 биш тул харьцаагаар тооцно.` : "Жингийн нийлбэр 100."} Дүнгүй ангилал тооцоонд орохгүй.</p>`;
      lcBox.innerHTML = `<h4>${w ? "Хичээл → ангилал" : "Нийт дүнд тооцох хичээл"}</h4><div class="jr-lc">${L.map((l) => { const v = st.lesson_cat[l.id], def = st.cats.find((k) => k.id === kindCat[l.kind]);
        return `<label class="jr-lc-r${w ? "" : " check"}">${w ? "" : `<input type="checkbox" data-lc="${esc(l.id)}"${v === "" ? "" : " checked"}>`}<span>${jrPos(l)} · ${esc(l.title)} <small class="muted">${kindName[l.kind] || ""}</small></span>${w ? `<select data-lc="${esc(l.id)}" aria-label="${esc(l.title)} — ангилал">${opt("__d", `Анхдагч (${def ? def.name : "ангилалгүй"})`, v === undefined ? "__d" : "")}${st.cats.map((k) => opt(k.id, k.name, v)).join("")}${opt("__x", "Тооцохгүй", v === "" ? "__x" : "")}</select>` : ""}</label>`; }).join("") || `<p class="muted small">Хичээл алга.</p>`}</div>
        ${jrManCols().length ? `<p class="muted small">Гар баганууд (${jrManCols().map((x) => esc(x.short || x.title)).join(", ")}) үргэлж тооцогдоно — ангиллыг нь баганын цэснээс «Багана засах»-аар солино.</p>` : ""}`;
      drawMet();
    };
    /* «Платформын хэмжүүр»: Харуулах / Дүнд тооцох / Ангилал (жинтэй аргад). Мэдээллийн хэмжүүрийг тооцохгүй. Засварлах бүрт
       dry_run-аар серверийн давхар тооцооны сануулгыг авна (хадгалалтыг хорихгүй); тодорхой засвартай сануулгад «Засах». */
    const MD = jrMetDefs(), mById = new Map(MD.map((d) => [d.id, d]));
    const catIds = () => new Set(st.cats.map((k) => k.id));
    st.mets = MD.map((d) => ({ id: d.id, show: !!d.show, count: jrMetCnt(d) && !!d.count, cat: d.cat && catIds().has(d.cat) ? d.cat : "" }));
    const penNum = (v, def) => (v > 0 ? v : def);
    const metOf = (id) => st.mets.find((x) => x.id === id);
    let mws = [], mwSeq = 0, mwT = 0, mwBusy = false;
    const drawMet = () => {
      metBox.hidden = !MD.length; if (!MD.length) return;
      const w = mode() === "weighted";
      const row = (x) => { const d = mById.get(x.id), info = !jrMetCnt(d), pen = d.kind === "penalty", dc = st.cats.find((k) => k.id === jrMetCatDef(x.id));
        const penIn = pen ? `<span class="jr-pen">Анхааруулга бүрт −<input data-pp inputmode="decimal" maxlength="4" value="${esc(jrNum(penNum(st.penalty_per, 2)))}" aria-label="Анхааруулга бүрт хасах хувь" autocomplete="off">%, дээд тал −<input data-pm inputmode="decimal" maxlength="5" value="${esc(jrNum(penNum(st.penalty_max, 20)))}" aria-label="Хамгийн ихдээ хасах хувь" autocomplete="off">%</span>` : "";
        return `<div class="jr-mrow${w ? " w" : ""}"><span class="jr-mname"><b>${esc(d.title)}</b><small class="muted">${esc(pen ? "Анхааруулга (таб солих, хуулах г.м. хамгаалалтын зөрчил) бүрт хувь хасна — «Дүнд тооцох» бол нийт дүнгээс хасагдана, ангилалд орохгүй." : d.hint || "")}</small>${penIn}</span>
          <label class="check"><input type="checkbox" data-ms="${esc(x.id)}"${x.show ? " checked" : ""}> Харуулах</label>
          <label class="check"${info ? ` title="Зөвхөн мэдээллийн зориулалттай — нийт дүнд тооцох боломжгүй"` : ""}><input type="checkbox" data-mc="${esc(x.id)}"${x.count && !info ? " checked" : ""}${info ? " disabled" : ""}> Дүнд тооцох</label>
          ${w && !info && !pen ? `<select data-mk="${esc(x.id)}" aria-label="${esc(d.title)} — ангилал"${x.count ? "" : " disabled"}>${opt("", `Анхдагч (${dc ? dc.name : JR_MCAT[jrMetCatDef(x.id)] + " — алга"})`, x.cat)}${st.cats.map((k) => opt(k.id, k.name, x.cat)).join("")}</select>` : w ? `<span></span>` : ""}</div>`; };
      metBox.innerHTML = `<h4>Платформын хэмжүүр</h4>
        <p class="jr-mrule"><b>Нэгдсэн оноо ЭСВЭЛ тусдаа хэмжүүрийг тооцно — хоёуланг нь биш.</b> «Суралцахуйн оноо» нь 8 хэмжүүрийн дундаж; «Үр дүн», «Хэрэглээ» нь шалгалт, даалгаврын оноог аль хэдийн агуулдаг.</p>
        <div class="jr-mlist">${JR_MGROUPS.map(([g, ids]) => `<b class="jr-mgrp">${g}</b>` + ids.map(metOf).filter(Boolean).map(row).join("")).join("")}</div>
        <p class="muted small">Хоосон, урьдчилсан, «Ч» тэмдэгтэй хэмжүүр нийт дүнд 0 болж орохгүй — тооцоонд орохгүй. ${w ? "Хэмжүүр өөрийн ангилалдаа (анхдагч: «Хамтын ажиллагаа» эсвэл «Суралцахуй») жинтэй орно." : "Тооцох хэмжүүр бүр нэг багана болж энгийн дунджид орно."}</p>
        <div class="jr-acts"><button type="button" class="btn btn-glass btn-sm" data-met-preset>Зөвлөмжийн тохиргоо</button><small class="muted">Жинтэй: Шалгалт 40 · Даалгавар 30 · Гар дүн 10 · Хичээл (идэвх) 10 · Хамтын ажиллагаа 10; зөвхөн «Хамтын ажиллагаа»-г тооцно, 8 хэмжүүр харагдана.</small></div>
        <div class="jr-mws" data-jr-mws aria-live="polite"></div>`;
      drawMws();
    };
    const MW_FIX = { outcome_with_exams: "uncount", application_with_asg: "uncount", collab_not_applicable: "uncount", metric_cat_missing: "cat" };
    const drawMws = () => {
      const box = $("[data-jr-mws]", metBox); if (!box) return;
      box.innerHTML = mws.length ? `<b class="jr-mws-h">Сануулга${mwBusy ? " · шалгаж байна…" : ""}</b><ul>${mws.map((x) => {
        const ids = (x.ids || []).join(","), fx = x.code === "learn_with_dims" ? `<button type="button" class="btn btn-ghost btn-sm" data-mfix="nolearn">Засах: нэгдсэн оноог тооцохгүй</button><button type="button" class="btn btn-ghost btn-sm" data-mfix="nodims">Засах: тусдаа хэмжүүрийг тооцохгүй</button>`
          : MW_FIX[x.code] === "uncount" ? `<button type="button" class="btn btn-ghost btn-sm" data-mfix="uncount:${esc(ids)}">Засах: тооцохгүй болгох</button>`
          : MW_FIX[x.code] === "cat" ? `<button type="button" class="btn btn-ghost btn-sm" data-mfix="cat:${esc(ids)}">Засах: ангилалд 10 жин өгөх</button>` : "";
        return `<li class="jr-mw-${esc(x.level || "info")}"><span>${esc(x.text)}</span>${fx ? `<span class="jr-acts">${fx}</span>` : ""}</li>`; }).join("")}</ul>` : mwBusy ? `<small class="muted">Давхар тооцоог шалгаж байна…</small>` : "";
    };
    // Одоогийн маягтаар dry_run (хадгалахгүй) — зөвхөн сануулгыг авна. Хэт олон хүсэлт (429) бол чимээгүй алгасна.
    const chk = (now) => {
      if (!MD.length) return;
      clearTimeout(mwT);
      mwT = setTimeout(async () => {
        if (!m.isConnected || !dry.hidden) return;
        pull();
        const raw = F.out_of.value.trim(), n = raw ? G.parseNum(raw) : null, p = G.parseNum(F.pass.value);
        if ((raw && (n == null || n <= 0 || n > 100)) || p == null || p < 0 || p > 100 || st.cats.some((k) => !(k.w >= 0 && k.w <= 100))) return;
        const k = ++mwSeq; mwBusy = true; drawMws();
        try { const r = await jrCfgPut(mutFor(n == null ? null : Math.round(n * 10) / 10, p), true); if (k === mwSeq) mws = r.warnings || []; }
        catch { /* 429, сүлжээ — дараагийн засвараар дахин */ }
        finally { if (k === mwSeq) { mwBusy = false; drawMws(); } }
      }, now ? 0 : 1000); // dry_run нь тохиргоо хадгалахтай нэг хязгаарлагчийг (2 с тутам 1, 20 нөөц) хуваалцана — ойр ойрхон бүү илгээ
    };
    const pullMet = () => {
      $$("[data-ms]", metBox).forEach((el) => { const x = metOf(el.dataset.ms); if (x) x.show = el.checked; });
      $$("[data-mc]", metBox).forEach((el) => { const x = metOf(el.dataset.mc); if (x) x.count = !el.disabled && el.checked; });
      $$("[data-mk]", metBox).forEach((el) => { const x = metOf(el.dataset.mk); if (x) x.cat = el.value; });
      const pp = $("[data-pp]", metBox), pm = $("[data-pm]", metBox), num = (el, hi) => { const n = el ? G.parseNum(el.value) : null; return n == null || !(n >= 0) ? 0 : Math.min(hi, Math.round(n * 100) / 100); };
      if (pp) st.penalty_per = num(pp, 50);
      if (pm) st.penalty_max = num(pm, 100);
    };
    // Жинтэй аргад тооцох болгосон хэмжүүрийн ангилал алга бол 0 жинтэй анхдагч ангилал нэмнэ (CONTRACT §1 — клиент нэмнэ).
    const autoCats = new Set(); // ensureCats нэмсэн 0 жинтэй ангилал — хэрэглэгдэхгүй бол хадгалахгүй
    const ensureCats = () => {
      if (mode() !== "weighted") return false;
      let ch = false;
      for (const x of st.mets) { if (!x.count || mById.get(x.id)?.kind === "penalty") continue; const id = x.cat || jrMetCatDef(x.id); if (!st.cats.some((k) => k.id === id) && st.cats.length < 12) { st.cats.push({ id, name: JR_MCAT[id] || "Хэмжүүр", w: 0 }); autoCats.add(id); ch = true; } }
      return ch;
    };
    const metFix = (a) => {
      pull();
      if (a === "nolearn") { const x = metOf("learn"); if (x) x.count = false; }
      else if (a === "nodims") { for (const x of st.mets) if (x.id !== "learn" && mById.get(x.id)?.kind === "score") x.count = false; }
      else if (a.startsWith("uncount:")) { for (const id of a.slice(8).split(",")) { const x = metOf(id); if (x) x.count = false; } }
      else if (a.startsWith("cat:")) {
        for (const id of a.slice(4).split(",")) {
          const x = metOf(id); if (!x) continue; const cid = x.cat || jrMetCatDef(id), k = st.cats.find((y) => y.id === cid);
          if (k) { if (!(k.w > 0)) k.w = 10; } else if (st.cats.length < 12) st.cats.push({ id: cid, name: JR_MCAT[cid] || "Хэмжүүр", w: 10 });
        }
      }
      draw(); chk(true);
    };
    // «Зөвлөмжийн тохиргоо» (SPEC §4.8): жинтэй; Шалгалт 40, Даалгавар 30, Гар дүн 10, Хичээл (идэвх) 10, Хамтын ажиллагаа 10;
    // зөвхөн «Хамтын ажиллагаа» тооцогдоно, суралцахуйн оноо ба 8 хэмжүүр харагдана. Одоогийн жинг дарах бол асууна.
    const JR_PRESET = [{ id: "exam", name: "Шалгалт", w: 40 }, { id: "asg", name: "Даалгавар", w: 30 }, { id: "manual", name: "Гар дүн", w: 10 }, { id: "lesson", name: "Хичээл (идэвх)", w: 10 }, { id: "collab", name: "Хамтын ажиллагаа", w: 10 }];
    const metPreset = () => {
      pull();
      const same = st.mode === "weighted" && JR_PRESET.every((d) => st.cats.find((k) => k.id === d.id)?.w === d.w) && st.cats.every((k) => JR_PRESET.some((d) => d.id === k.id) || !(k.w > 0));
      // Тооцох арга (энгийн дундаж → жинтэй), жин, тооцох хэмжүүр өөрчлөгдөх, эсвэл «Нэгдсэн хувь» хоосон (нийт дүн унтраатай)
      // бол асууна — багш юу өөрчлөгдөхийг мэдэж байж зөвшөөрнө.
      const turnOn = !F.out_of.value.trim();
      const sameMets = st.mets.every((x) => x.count === (x.id === "collab"));
      if ((!same || !sameMets || turnOn) && !confirm("Зөвлөмжийн тохиргоог тавих уу?\n• Тооцох арга — ангиллын жинтэй: Шалгалт 40 · Даалгавар 30 · Гар дүн 10 · Хичээл (идэвх) 10 · Хамтын ажиллагаа 10 (бусад ангиллын жин 0).\n• Дүнд зөвхөн «Хамтын ажиллагаа» тооцогдоно; «Суралцахуйн оноо» ба 8 хэмжүүрийн багана журналд харагдана.\n" + (turnOn ? "• «Нэгдсэн хувь» хоосон байгаа тул 100 болгож нийт дүнг асаана.\n" : "") + "(«Хадгалах» дарах хүртэл хадгалагдахгүй.)")) return;
      F.mode.value = "weighted"; st.mode = "weighted";
      for (const d of JR_PRESET) { const k = st.cats.find((y) => y.id === d.id); if (k) k.w = d.w; else st.cats.push({ ...d }); }
      for (const k of st.cats) if (!JR_PRESET.some((d) => d.id === k.id)) k.w = 0;
      for (const x of st.mets) { const d = mById.get(x.id); if (d.kind !== "score") continue; x.show = true; x.count = x.id === "collab"; if (x.id === "collab") x.cat = "collab"; }
      if (turnOn) F.out_of.value = "100"; // нийт дүн тооцогдохын тулд (асуултад дурдсан)
      draw(); chk(true);
      toast("Зөвлөмжийн тохиргоог тавилаа" + (turnOn ? " («Нэгдсэн хувь» 100 — нийт дүн асна)" : "") + " — шалгаад «Хадгалах» дарна уу");
    };
    // Маягтаас st руу (дахин зурахын өмнө, хадгалахын өмнө).
    const pull = () => {
      st.mode = mode();
      $$(".jr-cat", catsBox).forEach((row) => { const k = st.cats[+row.dataset.i]; if (!k) return; k.name = jrNorm($("[data-cn]", row).value); const w = G.parseNum($("[data-cw]", row).value); k.w = w == null ? NaN : w; });
      $$("[data-lc]", lcBox).forEach((el) => {
        const lid = el.dataset.lc;
        if (el.type === "checkbox") { if (!el.checked) st.lesson_cat[lid] = ""; else if (st.lesson_cat[lid] === "") delete st.lesson_cat[lid]; }
        else if (el.value === "__d") delete st.lesson_cat[lid]; else st.lesson_cat[lid] = el.value === "__x" ? "" : el.value;
      });
      pullMet();
    };
    draw(); chk(true);
    f.addEventListener("change", (e) => {
      if (e.target.closest?.("[data-jr-met]")) { pull(); if (e.target.matches("[data-mc]")) { ensureCats(); const id = e.target.dataset.mc; draw(); $(`[data-mc="${CSS.escape(id)}"]`, metBox)?.focus(); } }
      else if (e.target.name === "mode") ensureCats();
      chk();
    });
    f.addEventListener("change", (e) => { if (e.target.name === "mode") { pull(); ensureCats(); draw(); } else if (e.target.matches("[data-cw]")) { pull(); const k = document.activeElement; draw(); if (k?.matches?.("[data-cw],[data-cn]")) $(`.jr-cat[data-i="${k.closest(".jr-cat")?.dataset.i}"] ${k.matches("[data-cw]") ? "[data-cw]" : "[data-cn]"}`, catsBox)?.focus(); } });
    f.addEventListener("click", (e) => {
      const del = e.target.closest("[data-cat-del]");
      if (del) { pull(); const [k] = st.cats.splice(+del.closest(".jr-cat").dataset.i, 1); for (const lid in st.lesson_cat) if (st.lesson_cat[lid] === k.id) delete st.lesson_cat[lid]; return draw(); }
      if (e.target.closest("[data-cat-add]")) { pull(); st.cats.push({ id: "k" + Math.random().toString(36).slice(2, 8), name: "Шинэ ангилал", w: 0 }); draw(); const i = $$("[data-cn]", catsBox).pop(); i?.focus(); i?.select(); return; }
      if (e.target.closest("[data-cat-preset]")) { pull(); for (const d of JR_CATS) { const k = st.cats.find((y) => y.id === d.id); if (k) k.w = d.w; else st.cats.push({ ...d }); } for (const k of st.cats) if (!JR_CATS.some((d) => d.id === k.id)) k.w = 0; return draw(); }
      if (e.target.closest("[data-met-preset]")) return metPreset();
      const fx = e.target.closest("[data-mfix]"); if (fx) return metFix(fx.dataset.mfix);
      if (e.target.closest("[data-cat-del], [data-cat-add], [data-cat-preset]")) chk();
      if (e.target.closest("[data-jr-dry-back]")) { dry.hidden = true; step1.hidden = false; return; }
      if (e.target.closest("[data-jr-dry-go]")) return save(e.target.closest("button"));
    });
    let outOf = null, pass = 60;
    const mut = (c2) => mutFor(outOf, pass)(c2);
    const mutFor = (outOf, pass) => (c2) => {
      c2.on = outOf != null; if (outOf != null) c2.out_of = outOf;
      const used = (id) => st.mets.some((x) => x.count && mById.get(x.id)?.kind !== "penalty" && (x.cat || jrMetCatDef(x.id)) === id);
      c2.mode = st.mode; c2.cats = st.cats.filter((k) => !(autoCats.has(k.id) && !(k.w > 0) && !used(k.id))).map((k) => ({ id: k.id, name: k.name, w: k.w }));
      const ids = new Set(c2.cats.map((k) => k.id));
      c2.lesson_cat = {}; for (const lid in st.lesson_cat) if (st.lesson_cat[lid] === "" || ids.has(st.lesson_cat[lid])) c2.lesson_cat[lid] = st.lesson_cat[lid];
      for (const x of c2.cols || []) if (x.cat && !ids.has(x.cat)) x.cat = "";
      c2.scale = F.preset.value === "custom" ? { preset: "custom", bands: c2.scale?.bands || st.scale?.bands || [] } : { preset: F.preset.value };
      c2.pass = pass; c2.missing = F.missing.value; c2.round = +F.round.value || 0;
      if (MD.length) c2.metrics = st.mets.map((x) => { const y = { id: x.id, show: !!x.show, count: jrMetCnt(mById.get(x.id)) && !!x.count }; if (x.cat && ids.has(x.cat)) y.cat = x.cat; return y; });
      if (MD.length) { c2.penalty_per = st.penalty_per > 0 ? st.penalty_per : 0; c2.penalty_max = st.penalty_max > 0 ? st.penalty_max : 0; } // 0 = анхдагч (−2%, −20%)
    };
    const save = async (b) => {
      b.disabled = true; err.textContent = "";
      try { await jrCfgPut(mut); jrClose(m); toast("Дүнгийн тохиргоо хадгалагдлаа ✓"); await loadJournal(); }
      catch (x) { err.textContent = x.message; b.disabled = false; }
    };
    f.addEventListener("submit", async (e) => {
      e.preventDefault(); if (!dry.hidden) return;
      pull(); err.textContent = "";
      const raw = F.out_of.value.trim(), n = raw ? G.parseNum(raw) : null;
      if (raw && (n == null || n <= 0 || n > 100)) { err.textContent = "Нэгдсэн хувь 0-ээс их, 100-аас ихгүй тоо байх ёстой (жишээ нь 70)"; return F.out_of.focus(); }
      outOf = n == null ? null : Math.round(n * 10) / 10;
      const p = G.parseNum(F.pass.value);
      if (p == null || p < 0 || p > 100) { err.textContent = "Тэнцэх босго 0–100 байх ёстой"; return F.pass.focus(); }
      pass = p;
      if (st.cats.some((k) => !k.name)) { err.textContent = "Ангиллын нэр хоосон байна"; return; }
      if (st.cats.some((k) => !(k.w >= 0 && k.w <= 100))) { err.textContent = "Ангиллын жин 0–100 байх ёстой"; return; }
      if (st.mode === "weighted" && !st.cats.some((k) => k.w > 0)) { err.textContent = "Дор хаяж нэг ангилалд жин өгнө үү"; return; }
      const b = $("button.btn-gold", step1); b.disabled = true;
      try {
        const r = await jrCfgPut(mut, true);
        if (!r.count) return await save(b);
        const list = (r.changes || []).slice(0, 10).map((x) => `<li><b>${esc(x.name)}</b>: ${esc(x.from ?? "—")} → ${esc(x.to ?? "—")}</li>`).join("");
        dry.innerHTML = `<p><b>${+r.count} суралцагчийн үнэлгээ өөрчлөгдөнө. Хадгалах уу?</b></p><ul class="jr-dry-l">${list}${r.count > 10 ? `<li class="muted">… ба бусад ${r.count - 10}</li>` : ""}</ul>
          <div class="jr-acts jr-acts-end"><button type="button" class="btn btn-ghost btn-sm" data-jr-dry-back>Буцах</button><button type="button" class="btn btn-gold btn-sm" data-jr-dry-go>Хадгалах</button></div>`;
        dry.hidden = false; step1.hidden = true; $("[data-jr-dry-go]", dry).focus();
      } catch (x) { err.textContent = x.message; }
      finally { b.disabled = false; }
    });
  };
  // Суралцагчийн нийт дүнгийн задаргаа (Нийт %, Нэгдсэн, Үнэлгээ нүднээс).
  const jrGradeModal = (uid) => {
    const s = jrFind(uid), g = s?.grade, cfg = jrConf.cfg; if (!s || !g || !cfg) return;
    const rows = [["Нийт хувь", g.pct != null ? `<b>${jrNum(g.pct)}%</b>` : "— (тооцох дүн алга)"]];
    if (g.val != null) rows.push([`Нэгдсэн /${esc(jrNum(g.out_of, 1))}`, `Дундаж ${jrNum(g.pct)}% × ${jrNum(g.out_of, 1)}% = <b>${jrNum(g.val)}</b>`]);
    if (g.letter) rows.push(["Үнэлгээ", `<span class="jr-c ${jrBand(g)}">${esc(g.letter)}</span>${g.gpa != null ? ` · голч ${jrNum(g.gpa)}` : ""}`]);
    if (g.pct != null) rows.push(["Төлөв", g.pass ? "✓ Тэнцсэн" : `Тэнцээгүй (босго ${jrNum(cfg.pass)}%)`]);
    rows.push(["Тооцсон арга", cfg.mode === "weighted" ? "Ангиллын жинтэй" : "Бүх хичээлийн энгийн дундаж"]);
    const fl = jrFlags(g); if (fl) rows.push(["Анхаарах", esc(fl)]);
    const cats = (cfg.cats || []).filter((k) => g.cats && k.id in g.cats);
    jrModal(`<span class="eyebrow">Нийт дүн</span><h3 class="h3">${esc(s.name)}</h3>
      <dl class="jr-dl">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>
      ${cats.length ? `<h4 class="jr-rb-h">Ангиллаар</h4><table class="tbl"><thead><tr><th>Ангилал</th>${cfg.mode === "weighted" ? "<th>Жин</th>" : ""}<th>Дундаж хувь</th></tr></thead><tbody>${cats.map((k) => `<tr><td>${esc(k.name)}</td>${cfg.mode === "weighted" ? `<td>${jrNum(k.w)}%</td>` : ""}<td>${g.cats[k.id] == null ? `<span class="muted">дүнгүй</span>` : `<b>${jrNum(g.cats[k.id])}%</b>`}</td></tr>`).join("")}</tbody></table>` : ""}
      <p class="muted small" style="margin:12px 0 0">Тооцоог сервер хийнэ. Арга, жин, хуваарийг «Дүнгийн тохиргоо»-ноос өөрчилнө.</p>`, 560);
  };
  const jrHelp = () => {
    const K = [["← ↑ → ↓", "Нүд хооронд шилжих"], ["Shift + сум", "Сонголтыг сунгах"], ["Ctrl + сум", "Өгөгдлийн зах руу үсрэх"], ["Tab / Shift+Tab", "Баруун / зүүн нүд"], ["Home / End", "Мөрийн эхлэл / төгсгөл"], ["Ctrl+Home / Ctrl+End", "Хүснэгтийн эхлэл / төгсгөл"], ["PageUp / PageDown", "Дэлгэцээр дээш / доош"],
      ["Enter / F2", "Засах (уншихын нүдэнд — дэлгэрэнгүй)"], ["Тоо, үсэг", "Гар баганад шууд бичиж эхлэх"], ["ч / т", "Ч — чөлөөтэй, Т — тасалсан тэмдэг (дахин дарвал арилна)"], ["Space", "Дэлгэрэнгүй"], ["Shift+Space / Ctrl+Space", "Мөр / баганыг сонгох"], ["Ctrl+A", "Бүгдийг сонгох"],
      ["Delete", "Сонгосон гар дүн, тэмдгийг цэвэрлэх"], ["Ctrl+C / Ctrl+Shift+C", "Хуулах / толгойтой нь хуулах"], ["Ctrl+V", "Excel-ээс буулгах"], ["Ctrl+D", "Эхний мөрийн утгаар доош бөглөх"], ["Ctrl+Enter", "Бичсэн утгаар сонголтыг бөглөх (засварлагч дотор)"], ["Ctrl+Z / Ctrl+Y", "Буцаах / дахих"], ["Ctrl+F", "Нэрээр хайх"], ["Alt+↓", "Баганын цэс (эрэмбэ, шүүлт)"], ["Esc", "Сонголтыг арилгах / засварыг болих"]];
    jrModal(`<span class="eyebrow">Журнал</span><h3 class="h3">Гарын товчлол</h3><table class="tbl jr-keys"><tbody>${K.map(([k, v]) => `<tr><td><kbd>${esc(k)}</kbd></td><td>${esc(v)}</td></tr>`).join("")}</tbody></table>
      <p class="muted small" style="margin:12px 0 0">Засварлагч дотор: Enter / Shift+Enter — хадгалж доош / дээш, Tab — хадгалж баруун тийш, Esc — болих.</p>`, 560);
  };
  // Баганын цэс: эрэмбэ, шүүлт (сервертэй ижил түлхүүр), гар баганад засах/устгах.
  let jrMenuEl = null;
  const jrColMenuClose = (refocus) => { const m = jrMenuEl; if (!m) return; jrMenuEl = null; m._kill(); if (refocus) jrGrid?.focus(); };
  const jrColMenu = (key, anchor) => {
    jrColMenuClose();
    const col = jrColBy(key); if (!col) return;
    anchor ||= $(`#journal thead th[data-jr-col="${CSS.escape(key)}"]`); if (!anchor) return;
    const sk = jrSortKey(col), has = (f) => jrSF.f.includes(f), num = col.t !== "name" && col.t !== "group" && col.key !== "letter";
    const it = (act, label, on) => `<button type="button" role="menuitemcheckbox" aria-checked="${!!on}" data-act="${esc(act)}">${label}</button>`;
    let h = `<b class="jr-menu-h">${esc(col.t === "les" ? `${jrPos(col.l)} · ${col.l.title}` : col.t === "man" ? col.col.title : jrColLabel(col))}</b>`
      + it("sort:asc", "↑ Өсөхөөр эрэмбэлэх", jrSF.sort === sk + ":asc") + it("sort:desc", "↓ Буурахаар эрэмбэлэх", jrSF.sort === sk + ":desc");
    if (col.t !== "name") h += "<hr>" + it("f:empty:" + sk, "Шүүх: хоосон", has("empty:" + sk));
    if (num) h += it(`f:gte:${sk}:0`, "Шүүх: оруулсан", has(`gte:${sk}:0`))
      + `<label class="jr-menu-n">Шүүх: &lt; <input inputmode="decimal" maxlength="7" data-n="lt" placeholder="60" aria-label="Үүнээс бага"></label><label class="jr-menu-n">Шүүх: ≥ <input inputmode="decimal" maxlength="7" data-n="gte" placeholder="60" aria-label="Үүнээс их буюу тэнцүү"></label>`;
    if (col.t === "fin") h += "<hr>" + it("f:fail", "Тэнцээгүй", has("fail")) + it("f:missing", "Оруулаагүй дүнтэй", has("missing"));
    if (col.t === "fin" || (col.t === "les" && col.l.kind === "assignment")) h += it("f:ungraded", "Дүгнээгүй", has("ungraded"));
    if (col.t === "les" && col.l.kind === "assignment") h += "<hr>" + it("grade", "Хариунуудыг дүгнэх…");
    if (col.t === "man") h += "<hr>" + it("coledit", "Багана засах…") + it("coldel", "Багана устгах");
    if (col.t === "fin") h += "<hr>" + it("grading", "Дүнгийн тохиргоо…");
    if (col.t === "met") h += "<hr>" + it("mhow", "Яаж бодогдсон бэ?") + it("mhide", "Баганыг нуух") + it("mcols", "Платформын хэмжүүр сонгох…");
    const m = jrPopup(anchor, key, h, "Баганын цэс");
    const done = () => { jrColMenuClose(); jrSFChanged(); jrGrid?.focus(); };
    const run = (a) => {
      if (a.startsWith("sort:")) { const v = sk + a.slice(4); jrSF.sort = jrSF.sort === v ? "" : v; return done(); }
      if (a.startsWith("f:")) { const x = a.slice(2); jrSF.f = has(x) ? jrSF.f.filter((y) => y !== x) : [...jrSF.f, x].slice(-20); return done(); }
      jrColMenuClose();
      if (a === "grade") return gradeModal(col.l.id);
      if (a === "coledit") return jrColModal(col.col);
      if (a === "coldel") return jrColDel(col.col);
      if (a === "grading") return jrGradingModal();
      if (a === "mhow") return jrMetHow(col.d);
      if (a === "mhide") return jrMetSave({ [col.d.id]: false });
      if (a === "mcols") return jrColsMenu($("#journal [data-jr-addcol]") || anchor);
    };
    jrPopupKeys(m, run, () => {
      const items = $$("button, input", m), i = items.indexOf(document.activeElement);
      return { items, i };
    }, (ev) => {
      if (ev.key === "Enter" && ev.target.matches("input[data-n]")) {
        ev.preventDefault();
        const n = G.parseNum(ev.target.value); if (n == null) { ev.target.select(); return true; }
        const op = ev.target.dataset.n; jrSF.f = [...jrSF.f.filter((y) => !y.startsWith(`${op}:${sk}:`)), `${op}:${sk}:${n}`].slice(-20); done(); return true;
      }
      return false;
    });
    $("button", m)?.focus();
  };
  // Цэсний цонх (.jr-menu): толгой, нүд, «Багана» товчны доор. Гадна дарах, гүйлгэх, Esc — хаагдана. key — нээсэн газрын түлхүүр.
  const jrPopup = (anchor, key, h, label, cls = "") => {
    const m = document.createElement("div"); m.className = "jr-menu" + (cls ? " " + cls : ""); m.dataset.key = key; m.setAttribute("role", "menu"); m.setAttribute("aria-label", label); m.innerHTML = h;
    document.body.append(m);
    const place = () => { const r = anchor.getBoundingClientRect(), w = m.offsetWidth; m.style.top = Math.max(8, Math.min(r.bottom + 4, innerHeight - m.offsetHeight - 8)) + "px"; m.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + "px"; };
    place();
    const out = (ev) => { if (!m.contains(ev.target) && !ev.target.closest?.("thead th[data-jr-col]") && !anchor.contains(ev.target)) jrColMenuClose(); };
    const onScroll = (ev) => { if (!m.contains(ev.target)) jrColMenuClose(); };
    m._kill = () => { m.remove(); m._onKill?.(); document.removeEventListener("pointerdown", out, true); removeEventListener("scroll", onScroll, true); removeEventListener("resize", place); };
    setTimeout(() => { if (jrMenuEl === m) { document.addEventListener("pointerdown", out, true); addEventListener("scroll", onScroll, true); addEventListener("resize", place); } }, 0);
    jrMenuEl = m;
    return m;
  };
  // Цэсний гар, хулгана: [data-act] дарахад run; сум — шилжих; Esc/Tab — хаах; extra(ev) — нэмэлт товч (true бол боловсруулсан).
  const jrPopupKeys = (m, run, nav, extra) => {
    m.addEventListener("click", (ev) => { const b = ev.target.closest("[data-act]"); if (b) run(b.dataset.act, b); });
    m.addEventListener("keydown", (ev) => {
      const { items, i } = nav();
      if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); jrColMenuClose(true); }
      else if (ev.key === "ArrowDown" || ev.key === "ArrowUp") { ev.preventDefault(); items[(i + (ev.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus(); }
      else if (extra && extra(ev)) return;
      else if (ev.key === "Tab") { jrColMenuClose(true); }
    });
  };

  /* ---- Платформын хэмжүүр: «Багана» цэс (бүлэглэсэн жагсаалт), нүдний цэс, «Яаж бодогдсон бэ?», «Бүрэн хэмжилт» ---- */
  // Харуулах эсэхийг хадгална (PUT …/journal/config, metrics — 14-үүлээ; тохиргоогүй бол дүн унтраатай анхдагчаар үүснэ — CONTRACT §3).
  // Суурь нь ИЛГЭЭХ гэж буй тохиргооны metrics (409-ийн дараа серверийн шинэ тохиргоо) — журналын хуучирсан defs биш: өөр багшийн
  // «дүнд тооцох»/ангиллын өөрчлөлтийг дарж бичихгүй. metrics түлхүүргүй бол серверийн анхдагч (learn, collab харагдана, юу ч тооцохгүй).
  const jrMetList = (cfg, show = {}, defs = jrMetDefs()) => {
    const ids = new Set((cfg.cats || []).map((k) => k.id)), cur = Array.isArray(cfg.metrics) && cfg.metrics.length ? new Map(cfg.metrics.map((m) => [m.id, m])) : null;
    return defs.map((d) => {
      const m = cur ? cur.get(d.id) : null, base = cur ? !!m?.show : d.id === "learn" || d.id === "collab";
      const x = { id: d.id, show: d.id in show ? !!show[d.id] : base, count: jrMetCnt(d) && !!m?.count };
      if (m?.cat && ids.has(m.cat)) x.cat = m.cat;
      return x;
    });
  };
  const jrMetSave = async (show) => {
    if (!jrMetDefs().length) return;
    try {
      await jrCfgPut((cfg) => { cfg.metrics = jrMetList(cfg, show); });
      const on = Object.values(show).filter(Boolean).length, off = Object.keys(show).length - on;
      toast(on && !off ? `${on} хэмжүүр журналд нэмэгдлээ ✓` : off && !on ? `${off} хэмжүүр нуугдлаа` : "Хэмжүүрийн багана шинэчлэгдлээ ✓");
      await loadJournal();
    } catch (e) { toast(e.message, true); }
  };
  // «Багана» товч: гар дүнгийн багана нэмэх + платформын хэмжүүрийг «Нэгдсэн», «8 хэмжүүр», «Зуршил ба шударга байдал» бүлгээр
  // харуулах/нуух. Сонголт цэс хаагдахад нэг дор хадгалагдана.
  const jrColsMenu = (anchor) => {
    jrColMenuClose();
    if (!jrMetDefs().length) return jrColModal(); // хэмжүүргүй (хуучин) сервер — шууд гар багана
    const defs = jrMetDefs(), by = new Map(defs.map((d) => [d.id, d])), cur = {}, pend = {};
    for (const d of defs) cur[d.id] = !!d.show;
    const it = (d) => `<button type="button" role="menuitemcheckbox" aria-checked="${cur[d.id]}" data-act="m:${esc(d.id)}" title="${esc(d.hint || "")}">${esc(d.title)}${d.count ? ` <small class="jr-mtag">дүнд</small>` : ""}${d.kind === "info" ? ` <small class="jr-mtag i">мэдээлэл</small>` : d.kind === "penalty" ? ` <small class="jr-mtag i">хасалт</small>` : ""}</button>`;
    let h = `<button type="button" role="menuitem" data-act="man">${ico("plus", 14)} Гар дүнгийн багана…</button>`;
    if (defs.length) h += `<hr><b class="jr-menu-h">Платформын хэмжүүр</b>` + JR_MGROUPS.map(([g, ids]) => `<b class="jr-menu-g">${g}</b>` + ids.map((id) => by.get(id)).filter(Boolean).map(it).join("")).join("")
      + `<p class="jr-menu-p">Хэмжүүрийн нүд зөвхөн уншина — тооцоог платформ хийнэ. Нийт дүнд тооцохыг «Дүнгийн тохиргоо»-ноос сонгоно.</p><button type="button" class="jr-menu-ok" data-act="ok">Болсон</button>`;
    const m = jrPopup(anchor, "cols", h, "Багана", "jr-menu-cols");
    const flush = () => { if (Object.keys(pend).length) jrMetSave({ ...pend }); };
    m._onKill = flush;
    jrPopupKeys(m, (a, b) => {
      if (a === "man") { delete m._onKill; jrColMenuClose(); flush(); return jrColModal(); }
      if (a === "ok") return jrColMenuClose(true);
      if (a.startsWith("m:")) { const id = a.slice(2); cur[id] = !cur[id]; if (cur[id] === !!by.get(id)?.show) delete pend[id]; else pend[id] = cur[id]; b.setAttribute("aria-checked", String(cur[id])); }
    }, () => { const items = $$("button", m); return { items, i: items.indexOf(document.activeElement) }; });
    $("button", m)?.focus();
  };
  // Хэмжүүрийн нүдний цэс: «Яаж бодогдсон бэ?», «Чөлөөлөх (Ч)», «Бүрэн хэмжилт».
  const jrMetCellMenu = (uid, col) => {
    const s = jrFind(uid), td = $(`#journal tr[data-uid="${CSS.escape(uid)}"] > td[data-c="${CSS.escape(col.key)}"]`); if (!s || !td) return;
    jrColMenuClose();
    const ex = jrMk(uid, col.mid)?.m === "EX", v = jrMV(uid)?.[col.i];
    const h = `<b class="jr-menu-h">${esc(s.name)} · ${esc(col.d.title)}${typeof v === "number" ? ` — ${esc(jrNum(v))}` : ""}</b>`
      + `<button type="button" role="menuitem" data-act="how">Яаж бодогдсон бэ?</button>`
      + (jrConf.has ? `<button type="button" role="menuitemcheckbox" aria-checked="${ex}" data-act="ex">Чөлөөлөх (Ч)</button>` : "")
      + `<button type="button" role="menuitem" data-act="full">Бүрэн хэмжилт…</button>`;
    const m = jrPopup(td, "cell:" + uid + "|" + col.key, h, "Нүдний цэс");
    jrPopupKeys(m, (a) => {
      jrColMenuClose(a === "ex");
      if (a === "how") return jrMetHow(col.d, uid);
      if (a === "ex") return jrApply("grid", [{ uid, mid: col.mid, m: ex ? "" : "EX" }]);
      if (a === "full") return jrMeasureModal(uid);
    }, () => { const items = $$("button", m); return { items, i: items.indexOf(document.activeElement) }; });
    $("button", m)?.focus();
  };
  // «Яаж бодогдсон бэ?» — баганын (uid-гүй) эсвэл нүдний тайлбар: томьёо, задаргаа, нийт дүнд хэрхэн орох.
  const jrMetHow = (d, uid) => {
    const s = uid && jrFind(uid), col = jrColBy("m:" + d.id) || { d, i: jrMetDefs().indexOf(d), mid: "m:" + d.id }, v = uid ? jrMV(uid)?.[col.i] : null;
    const mk = uid && jrMk(uid, "m:" + d.id)?.m === "EX", cat = (jrConf.cfg?.cats || []).find((k) => k.id === d.cat);
    const rows = [["Томьёо", esc(d.hint || "—")]];
    if (s) rows.unshift(["Утга", typeof v === "number" ? `<b>${esc(jrNum(v))}</b>${d.unit === "days" ? " өдөр" : d.unit === "hours" ? " цаг" : d.kind === "penalty" ? "% хасалт" : ""}${jrMetProv(col, uid) ? " · урьдчилсан" : ""}` : `— <span class="muted">(${esc(jrMetWhy(col, uid))})</span>`]);
    if (s && d.id === "collab" && jrMC(uid)) rows.push(["Задаргаа", esc(G.collabTip(jrMC(uid)))]);
    if (s && d.id === "learn") rows.push(["8 хэмжүүр", esc(G.dimsTip(G.dimsOf(jrMV(uid))))]);
    if (d.id === "collab") rows.push(["Жин", "Оролцоо 20 · Хувь нэмэр 20 · Харилцаа 20 · Найзуудын үнэлгээ 30 · Үнэлэгчийн хариуцлага 10 — хамаарах хэсгүүдийн жигнэсэн дундаж; хамаарах жин 40-өөс бага бол «Өгөгдөл хангалтгүй», 7 хоногоос бага хугацаатай бол урьдчилсан."]);
    rows.push(["Нийт дүнд", d.kind === "info" ? "Тооцохгүй — зөвхөн мэдээллийн зориулалттай" : !d.count ? "Тооцохгүй («Дүнгийн тохиргоо»-ноос сонгоно)" : mk ? "Энэ нүд «Ч» — тооцохгүй" : d.kind === "penalty" ? "Тооцсон нийт хувиас энэ хувийг хасна (0-ээс доош болохгүй); ангилалд орохгүй" : jrConf.cfg?.mode === "weighted" ? `Тооцно — «${esc(cat?.name || JR_MCAT[jrMetCatDef(d.id)])}» ангилалд${cat ? "" : " (ангилал алга тул одоогоор тооцогдохгүй)"}` : "Тооцно — нэг багана болж энгийн дунджид орно"]);
    const M = jrMet();
    const m = jrModal(`<span class="eyebrow">Платформын хэмжүүр${s ? " · " + esc(s.name) : ""}</span><h3 class="h3">${esc(d.title)} — яаж бодогдсон бэ?</h3>
      <dl class="jr-dl">${rows.map(([k, x]) => `<dt>${k}</dt><dd>${x}</dd>`).join("")}</dl>
      <p class="muted small" style="margin:12px 0 0">Сургалтын бүх хугацааны өгөгдлөөр тооцно (хяналтын хуудасны 7/30/90 хоногоос ялгаатай байж болно). Өгөгдөлгүй, урьдчилсан, «Ч» тэмдэгтэй нүд нийт дүнд хэзээ ч 0 болж орохгүй — тооцоонд орохгүй.${M?.built_at ? ` Тооцсон: ${esc(fmtDate(M.built_at))}.` : ""}</p>
      ${s ? `<div class="jr-acts jr-acts-end"><button type="button" class="btn btn-gold btn-sm" data-jr-full>${ico("target", 15)}Бүрэн хэмжилт</button></div>` : ""}`, 600);
    $("[data-jr-full]", m)?.addEventListener("click", () => jrMeasureModal(uid));
  };
  // «Бүрэн хэмжилт» (GET …/journal/students/{uid}/measure): хавтан, ангийн дундажтай radar, хамтын ажиллагааны карт, ангийн түвшний
  // тархалт, «Яаж бодогдсон бэ?». 503 (тооцоолж байна) бол Retry-After-ийн дараа автоматаар (3 удаа хүртэл) дахин оролдоно.
  const jrMeasureModal = (uid, tries = 0) => {
    const s = jrFind(uid);
    const m = jrModal(`<span class="eyebrow">Бүрэн хэмжилт</span><h3 class="h3">${esc(s?.name || "Суралцагч")}</h3><div class="jr-meas" aria-live="polite"><div class="loader"></div></div>`, 900);
    const box = $(".jr-meas", m);
    const go = async (n) => {
      let r;
      try { r = await api(`/api/me/courses/${c.id}/journal/students/${encodeURIComponent(uid)}/measure`); }
      catch (e) {
        if (!m.isConnected) return;
        const wait = e.status === 503;
        box.innerHTML = `<p class="${wait ? "jr-partial" : "form-error"}">${esc(e.message)}</p><div class="jr-acts"><button type="button" class="btn btn-glass btn-sm" data-jr-mretry>Дахин оролдох</button></div>`;
        $("[data-jr-mretry]", box).addEventListener("click", () => { box.innerHTML = `<div class="loader"></div>`; go(0); });
        if (wait && n < 3) setTimeout(() => { if (m.isConnected && $("[data-jr-mretry]", box)) { box.innerHTML = `<div class="loader"></div>`; go(n + 1); } }, 5000);
        return;
      }
      if (!m.isConnected) return;
      box.innerHTML = measureHTML(r);
    };
    go(tries);
  };


  // Идэвхтэй бүлгийн нэр солих (өөр байгаа бүлгийн нэр бол нэгтгэнэ) эсвэл тараах — PUT …/journal/groups {from, to}.
  const jrGroupOp = async (dissolve) => {
    const from = jrView.group; if (!from) return;
    const n = jrGroups().find((g) => jrLow(g.name) === jrLow(from))?.count ?? 0;
    let to = "";
    if (!dissolve) {
      const v = prompt(`«${from}» бүлгийн шинэ нэр:`, from); if (v == null) return;
      to = jrNorm(v); if (to === from) return;
      if (!to) dissolve = true;
      else {
        const ex = jrGroups().find((g) => g.name !== from && jrLow(g.name) === jrLow(to));
        if (ex && !confirm(`«${ex.name}» бүлэг аль хэдийн байна. «${from}» бүлгийн ${n} суралцагчийг «${ex.name}» бүлэгт нэгтгэх үү?`)) return;
      }
    }
    if (dissolve && !confirm(`«${from}» бүлгийг тараах уу? ${n} суралцагч бүлэггүй болно — өгөгдөл устахгүй.`)) return;
    try {
      const k = ++jrSeq, r = await api(`/api/me/courses/${c.id}/journal/groups`, { method: "PUT", body: { from, to } });
      jrSetCnt(r, k);
      const ng = to && (r?.groups || []).find((g) => jrLow(g.name) === jrLow(to));
      jrView = { group: ng ? ng.name : null, none: false, archived: false };
      toast(dissolve ? `«${from}» бүлэг тарлаа — суралцагчид бүлэггүй боллоо` : `Бүлгийн нэр «${ng?.name || to}» боллоо ✓`);
    } catch (e) { toast(e.message, true); if (e.status !== 404) return; }
    loadJournal();
  };
  // Бүлгийг дээд бүлэгт оруулах/гаргах: нэрийг нь «Дээд / Бүлэг» болгож солино (PUT …/journal/groups). parent == null бол асууна.
  const jrGroupRename = async (from, to) => { const k = ++jrSeq, r = await api(`/api/me/courses/${c.id}/journal/groups`, { method: "PUT", body: { from, to } }); jrSetCnt(r, k); return r; };
  const jrParentName = (v) => jrNorm(String(v).replaceAll("/", " "));
  const jrGroupParent = async (from, parent) => {
    if (!from) return;
    const [p0, short] = jrSplit(from);
    if (parent == null) { const v = prompt(`«${short}» бүлгийг аль дээд бүлэгт оруулах вэ? (жишээ: 10-р анги)\nХоосон үлдээвэл дээд бүлгээс гарна.`, p0); if (v == null) return; parent = v; }
    parent = jrParentName(parent);
    const ex = jrParents().find((p) => jrLow(p.name) === jrLow(parent)); if (ex) parent = ex.name;
    const to = parent ? parent + JR_SEP + short : short;
    if (to === from) return;
    if (jrGroups().some((g) => g.name !== from && jrLow(g.name) === jrLow(to)) && !confirm(`«${to}» бүлэг аль хэдийн байна. Хоёр бүлгийг нэгтгэх үү?`)) return;
    try {
      await jrGroupRename(from, to);
      if (jrView.group) jrView = { group: to, none: false, archived: false };
      toast(parent ? `«${short}» бүлэг «${parent}» дээд бүлэгт орлоо ✓` : `«${short}» бүлэг дээд бүлгээс гарлаа`);
    } catch (e) { toast(e.message, true); if (e.status !== 404) return; }
    loadJournal();
  };
  const jrParentRename = async () => {
    const cur = jrView.parent || jrSplit(jrView.group || "")[0], p = jrParents().find((x) => jrLow(x.name) === jrLow(cur)); if (!p) return;
    const v = prompt(`«${p.name}» дээд бүлгийн шинэ нэр:\nХоосон үлдээвэл дээд бүлэг тарж, бүлгүүд нь хэвээр үлдэнэ.`, p.name); if (v == null) return;
    const to = jrParentName(v); if (to === p.name) return;
    try {
      for (const g of p.groups) await jrGroupRename(g, to ? to + JR_SEP + jrSplit(g)[1] : jrSplit(g)[1]);
      jrView = { group: null, none: false, archived: false, parent: to || null };
      toast(to ? `Дээд бүлгийн нэр «${to}» боллоо ✓` : `«${p.name}» дээд бүлэг тарлаа — бүлгүүд хэвээр`);
    } catch (e) { toast(e.message, true); }
    loadJournal();
  };
  // Чирж зөөх: суралцагчийн нэр → бүлгийн мөр/товч (бүлэг нь солигдоно; «Бүлэггүй» рүү бол гарна); бүлгийн мөр/товч → дээд бүлгийн товч/мөр.
  let jrDrag = null;
  const jrDropAt = (t) => {
    if (!jrDrag || !t?.closest) return null;
    if (jrDrag.uid) {
      const r = t.closest("#journal tr[data-jr-drop]"); if (r) return { el: r, group: r.dataset.jrDrop };
      const ch = t.closest('#journal [data-jr-g], #journal [data-jr-chip="none"]'); return ch ? { el: ch, group: ch.dataset.jrG || "" } : null;
    }
    const p = t.closest("#journal [data-jr-p], #journal tr[data-jr-pdrop], #journal [data-jr-padd]");
    return p ? { el: p, parent: p.dataset.jrP ?? p.dataset.jrPdrop ?? null } : null;
  };
  const jrDragClear = () => $$("#journal .jr-over").forEach((x) => x.classList.remove("jr-over"));
  const onDragStart = (e) => {
    const t = e.target; if (!t.closest?.("#journal") || jrEd) return;
    const th = t.closest("th[data-jr-student]"), g = t.closest("[data-jr-dragg], .jr-chip[data-jr-g]");
    jrDrag = th ? { uid: th.closest("tr").dataset.uid } : g ? { group: g.dataset.jrDragg || g.dataset.jrG } : null;
    if (!jrDrag) return;
    e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", jrDrag.uid || jrDrag.group);
    $("#journal").classList.add(jrDrag.uid ? "jr-drag-s" : "jr-drag-g");
  };
  const onDragOver = (e) => { if (!jrDrag) return; const d = jrDropAt(e.target); jrDragClear(); if (!d) return; e.preventDefault(); e.dataTransfer.dropEffect = "move"; d.el.classList.add("jr-over"); };
  const onDragEnd = () => { if (!jrDrag) return; jrDragClear(); $("#journal")?.classList.remove("jr-drag-s", "jr-drag-g"); jrDrag = null; };
  const onDrop = (e) => {
    const d = jrDropAt(e.target), drag = jrDrag; onDragEnd(); if (!d || !drag) return; e.preventDefault();
    jrDropDo(drag, d);
  };
  // Хуруугаар (утас, таблет): нэр эсвэл бүлэг дээр удаан дарж байгаад чирнэ (богино хөдөлгөөн бол гүйлгэлт хэвээр).
  let jrTouch = null;
  const jrTouchEnd = () => { clearTimeout(jrTouch?.t); if (jrTouch?.on) onDragEnd(); jrTouch = null; };
  const onTouchStart = (e) => {
    jrTouchEnd(); const t = e.target; if (e.touches.length !== 1 || !t.closest?.("#journal") || jrEd) return;
    const th = t.closest("th[data-jr-student]"), g = t.closest("[data-jr-dragg], .jr-chip[data-jr-g]"); if (!th && !g) return;
    const drag = th ? { uid: th.closest("tr").dataset.uid } : { group: g.dataset.jrDragg || g.dataset.jrG }, p = e.touches[0];
    jrTouch = { x: p.clientX, y: p.clientY, on: false, t: setTimeout(() => { if (!jrTouch) return; jrTouch.on = true; jrDrag = drag; $("#journal")?.classList.add(drag.uid ? "jr-drag-s" : "jr-drag-g"); navigator.vibrate?.(15); toast(drag.uid ? "Бүлгийн мөр эсвэл товч руу чирнэ үү" : "Дээд бүлгийн товч руу чирнэ үү"); }, 380) };
  };
  const onTouchMove = (e) => {
    if (!jrTouch) return; const p = e.touches[0];
    if (!jrTouch.on) { if (Math.hypot(p.clientX - jrTouch.x, p.clientY - jrTouch.y) > 10) jrTouchEnd(); return; }
    e.preventDefault(); jrTouch.x = p.clientX; jrTouch.y = p.clientY;
    const d = jrDropAt(document.elementFromPoint(p.clientX, p.clientY)); jrDragClear(); d?.el.classList.add("jr-over");
  };
  const onTouchUp = (e) => {
    if (!jrTouch?.on) return jrTouchEnd();
    const d = jrDropAt(document.elementFromPoint(jrTouch.x, jrTouch.y)), drag = jrDrag; jrTouchEnd(); e.preventDefault();
    if (d && drag) jrDropDo(drag, d);
  };
  const jrDropDo = (drag, d) => {
    if (!drag.uid) return jrGroupParent(drag.group, d.parent);
    const s = jrFind(drag.uid); if (!s || jrLow(s.group) === jrLow(d.group)) return;
    jrSave(drag.uid, { group: d.group }).then(() => toast(d.group ? `${s.name} → «${jrSplit(d.group)[1]}» бүлэг ✓` : `${s.name} бүлгээс гарлаа`)).catch((x) => toast(x.message, true));
  };
  const jrCellModal = (uid, lid) => {
    const s = jrFind(uid), l = jr.lessons.find((x) => x.id === lid), x = jrCellsOf(uid)[lid] || {};
    if (!s || !l) return;
    const rows = [];
    rows.push(["Төлөв", (x.disq ? "⛔ Зөрчилтэй (хуулах оролдлого / хичээлээс гарч зогссон) — оноо тооцогдоогүй · дахин 10-аас дээш минут судалбал тооцогдоно" : x.done ? "✓ Дууссан" : x.viewed ? "Үзэж байна" : "Үзээгүй") + (x.improved ? " · ↻ дахин судалж сайжруулсан" : "")]);
    if (x.viewed) rows.push(["Нэгдсэн эрэмбэд нэмсэн оноо", x.disq ? "0" : "+" + x.pts]);
    if (x.viewed) rows.push(["Идэвхтэй хугацаа", `${dur2(x.active)}${x.total ? ` (нийт ${dur2(x.total)}, ${x.sessions || 0} удаа)` : ""}`]);
    if (x.q_n) rows.push(["Асуулт", `${x.q_ok}/${x.q_n} зөв`]);
    if (x.has_video) rows.push(["Видео үзэлт", x.video + "%"]);
    if (x.viewed) rows.push(["Дүгнэлт", x.refl ? "✍️ Бичсэн" : "Бичээгүй"]);
    if (x.tabs) rows.push(["Таб солилт", x.tabs + " удаа"]);
    if (x.exam) rows.push(["Шалгалт", `Шилдэг ${x.exam.best}% · ${x.exam.passed ? "✓ тэнцсэн" : "тэнцээгүй"} · ${x.exam.tries} оролдлого${x.exam.terminated ? ` · ⛔ ${x.exam.terminated} хаагдсан` : ""}`]);
    if (x.asg) rows.push(["Даалгавар", `${x.asg.score != null ? `Дүн ${x.asg.score}/${x.asg.max}${l.rubric ? " · рубрикаар" : ""}` : "Илгээсэн — дүгнээгүй"}${x.asg.late ? " · хоцорсон" : ""} · ${fmtDate(x.asg.at)}${x.asg.feedback ? ` · «${esc(x.asg.feedback)}»` : ""}`]);
    if (x.last) rows.push(["Сүүлд", fmtDate(x.last)]);
    jrModal(`<span class="eyebrow">${String(l.position).padStart(2, "0")} · ${esc(l.title)}</span><h3 class="h3">${esc(s.name)}</h3>
      <dl class="jr-dl">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>
      ${x.reasons?.length ? `<p class="muted small" style="margin:10px 0 0">Үндэслэл: ${x.reasons.map(esc).join(", ")}</p>` : ""}
      ${l.rubric && x.asg?.rubric ? `<h4 class="jr-rb-h">Рубрикийн дүн</h4>${SG.rubricView(l.rubric, x.asg.rubric)}` : ""}
      ${l.kind === "assignment" && x.asg ? `<div class="hero-cta" style="margin:14px 0 0"><button class="btn btn-gold btn-sm" data-jr-grade="${esc(l.id)}">${ico("users", 15)}Дүгнэх</button></div>` : ""}
      ${l.kind === "exam" && x.exam ? `<div class="hero-cta jr-reopen" style="margin:14px 0 0"><button class="btn btn-gold btn-sm" data-reopen-exam="${esc(l.id)}" data-reopen-user="${esc(uid)}">🔓 Шалгалтыг дахин нээх (+1 оролдлого)</button><span class="muted small">${x.exam.terminated ? "Хаагдсан шалгалтыг" : "Оролдлого дууссан ч"} дахин өгөх боломж олгоно — суралцагчид мэдэгдэл очно.</span></div>` : ""}
      ${jrConf.has ? (() => { const mk = jrMk(uid, "l:" + l.id)?.m || ""; return `<div class="jr-mkrow"><span class="muted small">Тэмдэг${mk ? `: <b>${mk === "EX" ? "Ч — чөлөөтэй (нийт дүнд тооцохгүй)" : "Т — тасалсан (0 гэж тооцно)"}</b>` : ""}</span><button type="button" class="btn btn-glass btn-sm" data-jr-mk="EX" data-uid="${esc(uid)}" data-lid="${esc(l.id)}" aria-pressed="${mk === "EX"}">Ч · Чөлөөтэй</button><button type="button" class="btn btn-glass btn-sm" data-jr-mk="AB" data-uid="${esc(uid)}" data-lid="${esc(l.id)}" aria-pressed="${mk === "AB"}">Т · Тасалсан</button>${mk ? `<button type="button" class="btn btn-ghost btn-sm" data-jr-mk="" data-uid="${esc(uid)}" data-lid="${esc(l.id)}">Тэмдэг арилгах</button>` : ""}</div>`; })() : ""}`, l.rubric && x.asg?.rubric ? 900 : 640);
  };
  // Суралцагчийн цонх (хүрэлтээр засах зам): журнал дахь нэр, бүлэг; архивлах эсвэл (архивт) сэргээх, бүрмөсөн устгах.
  const jrStudentModal = (uid, kbd) => {
    const s = jrFind(uid); if (!s) return;
    const row = jrCellsOf(uid), acc = s.account_name || s.name || "", nVis = jr.lessons.filter((l) => !l.hidden).length;
    const m = jrModal(`<span class="eyebrow">${s.archived ? "Архивласан суралцагч" : "Суралцагч"}</span><h3 class="h3">${esc(s.name)}</h3>
      ${s.alias || s.username ? `<p class="muted small jr-acc">${esc([s.alias ? "Бүртгэлийн нэр: " + acc : "", s.username ? "@" + s.username : ""].filter(Boolean).join(" · "))}</p>` : ""}
      <form class="jr-meta" novalidate>
        <div class="jr-meta-f"><label>Журнал дахь нэр<input name="alias" maxlength="80" value="${esc(s.name)}" placeholder="${esc(acc)}" autocomplete="off"></label>
          <label>Бүлэг<input name="group" maxlength="40" list="jrGroupsM" value="${esc(s.group || "")}" placeholder="Бүлгийн нэр…" autocomplete="off"></label></div>
        <datalist id="jrGroupsM">${jrGroupOpts()}</datalist>
        <p class="muted small">Нэр зөвхөн энэ журналд харагдана — суралцагчийн бүртгэлийн нэр өөрчлөгдөхгүй. Хоосон орхивол бүртгэлийн нэр нь харагдана.</p>
        <div class="jr-acts"><button class="btn btn-gold btn-sm">Хадгалах</button>${s.archived
          ? `<button type="button" class="btn btn-glass btn-sm" data-jr-restore>${ico("undo", 15)}Сэргээх</button>${shared ? "" : `<button type="button" class="btn btn-danger btn-sm" data-jr-wipe>${ico("trash", 15)}Бүрмөсөн устгах</button>`}`
          : `<button type="button" class="btn btn-ghost btn-sm" data-jr-archive>${ico("files", 15)}Архивлах</button>`}</div>
        <p class="form-error" aria-live="polite"></p></form>
      ${jrMet() ? `<div class="jr-acts jr-fullrow"><button type="button" class="btn btn-gold btn-sm" data-jr-full>${ico("target", 15)}Бүрэн хэмжилт</button><span class="muted small">Платформын бүх хэмжүүр, хамтын ажиллагааны задаргаа, ангийн дундажтай харьцуулалт</span></div>` : ""}
      <div class="an-tiles"><div class="an-tile"><small>Эрэмбэ</small><b>${esc(s.rank?.insignia || "")} ${esc(s.rank?.name || "—")}</b><span class="muted small">${+s.rank?.points || 0} оноо</span></div>
        <div class="an-tile"><small>Дууссан</small><b>${s.done ?? 0}/${nVis}</b></div>
        <div class="an-tile"><small>Дундаж оноо</small><b>${s.avg || "—"}</b></div>
        <div class="an-tile"><small>Идэвхтэй</small><b>${dur2(s.active)}</b>${s.last ? `<span class="muted small">сүүлд ${fmtDate(s.last)}</span>` : ""}</div>
        ${s.grade?.pct != null ? `<div class="an-tile"><small>Нийт · Нэгдсэн /${esc(jrNum(s.grade.out_of, 1))}</small><b>${jrNum(s.grade.pct)}% · ${jrNum(s.grade.val)}</b>${s.grade.letter ? `<span class="muted small">үнэлгээ ${esc(s.grade.letter)}</span>` : ""}</div>` : ""}</div>
      <table class="tbl"><thead><tr><th>Хичээл</th><th>Төлөв</th><th>Оноо / дүн</th></tr></thead><tbody>${jr.lessons.map((l) => { const x = row[l.id], [t, k] = jrCell(l, x);
        return `<tr><td>${String(l.position).padStart(2, "0")} · ${esc(l.title)}</td><td>${!x ? `<span class="muted">Үзээгүй</span>` : x.disq ? "⛔ Зөрчилтэй" : x.done || x.exam?.passed ? "✓ Дууссан" : x.asg ? "Илгээсэн" : "Үзэж байна"}</td><td><span class="jr-c ${k}">${t || "—"}</span></td></tr>`; }).join("")}</tbody></table>`);
    const f = $("form.jr-meta", m), F = f.elements, err = $(".form-error", f);
    // Зөвхөн өөрчилсөн талбарыг илгээнэ; архивлах/сэргээхэд бичсэн нэр, бүлэг хамт хадгалагдана.
    const patchOf = () => {
      const p = {}, a = jrNorm(F.alias.value), g = jrNorm(F.group.value), want = !a || a === acc ? "" : a;
      if (want !== (s.alias || "")) p.alias = want;
      if (g !== (s.group || "")) p.group = g;
      return p;
    };
    const run = async (b, extra, msg) => {
      const p = { ...patchOf(), ...extra };
      if (!Object.keys(p).length) return jrClose(m);
      b.disabled = true; err.textContent = "";
      try { await jrSave(uid, p); jrClose(m); toast(msg); } catch (x) { err.textContent = x.message; b.disabled = false; }
    };
    f.addEventListener("submit", (e) => { e.preventDefault(); run($("button.btn-gold", f), {}, "Хадгалагдлаа ✓"); });
    f.addEventListener("click", (e) => {
      const b = e.target.closest("button[type=button]"); if (!b || b.disabled) return;
      if (b.hasAttribute("data-jr-archive")) run(b, { archived: true }, "Архивлагдлаа — «Архив» хэсгээс сэргээж болно");
      else if (b.hasAttribute("data-jr-restore")) run(b, { archived: false }, "Журналд сэргээлээ ✓");
      else if (b.hasAttribute("data-jr-wipe")) jrWipeModal(uid);
    });
    $("[data-jr-full]", m)?.addEventListener("click", () => jrMeasureModal(uid));
    if (kbd) F.alias.focus();
    return m;
  };
  // Архивласан суралцагчийн энэ сургалт дахь суралцахуйн өгөгдлийг бүрмөсөн устгах (зөвхөн эзэмшигч; сервер дахин шалгана).
  const jrWipeModal = (uid) => {
    const s = jrFind(uid); if (!s) return;
    const nVis = jr.lessons.filter((l) => !l.hidden).length;
    // Журнал дахь нэрээр өөр хүүхдийн нэрийг дуурайж болох тул нэр өгсөн бол бүртгэлийн нэр, @нэрийг заавал хамт харуулна.
    const idn = [s.account_name, s.username ? "@" + s.username : ""].filter(Boolean).join(", ");
    const who = s.alias ? `«${esc(s.alias)}»${idn ? ` (${esc(idn)})` : ""}` : `«${esc(s.name)}»`;
    const m = jrModal(`<span class="eyebrow">Архив · ${esc(c.title)}</span><h3 class="h3">Суралцахуйн өгөгдлийг бүрмөсөн устгах уу?</h3>
      <p class="jr-wipe-txt">${who}-ийн энэ сургалт дахь явц, оноо, үзсэн хугацаа, асуултын хариу, шалгалтын оролдлого, даалгаврын хариу ба дүн, дүгнэлт, тэмдэглэл бүгд устана. <b>Сэргээх боломжгүй.</b> Элсэлт, төлбөр, худалдаж авсан хичээл хэвээр үлдэнэ — дахин ороход бүгд эхнээсээ эхэлнэ.</p>
      <dl class="jr-dl"><dt>Суралцагч</dt><dd>${esc(s.name)}${s.alias && s.account_name ? ` <small class="muted">(${esc(s.account_name)})</small>` : ""}${s.username ? ` <small class="muted">@${esc(s.username)}</small>` : ""}</dd>
        <dt>Сүүлд идэвхтэй</dt><dd>${s.last ? fmtDate(s.last) : "—"}</dd>
        <dt>Явц</dt><dd>${s.done ?? 0}/${nVis} дууссан · ${dur2(s.active)} идэвхтэй · ${+s.rank?.points || 0} оноо</dd></dl>
      <div class="jr-wipe-save"><button type="button" class="btn btn-glass btn-sm" data-jr-xls>${ico("files", 15)}Excel-ээр хадгалах</button><span class="muted small">Устгахаас өмнө энэ суралцагчийн журналын мөрийг хадгалж авна уу.</span></div>
      <label class="check jr-wipe-ok"><input type="checkbox" data-jr-ok> Сэргээх боломжгүйг ойлголоо</label>
      <p class="form-error" aria-live="polite"></p>
      <div class="jr-acts jr-acts-end"><button type="button" class="btn btn-ghost btn-sm" data-close>Болих</button><button type="button" class="btn btn-sm jr-wipe-go" data-jr-go disabled>${ico("trash", 15)}Бүрмөсөн устгах</button></div>`, 560);
    const ok = $("[data-jr-ok]", m), go = $("[data-jr-go]", m), err = $(".form-error", m);
    ok.addEventListener("change", () => { go.disabled = !ok.checked; });
    m.addEventListener("click", async (e) => {
      if (e.target.closest("[data-jr-xls]")) return jrCSV([s], s.name);
      if (!e.target.closest("[data-jr-go]") || go.disabled || !ok.checked) return;
      const label = go.innerHTML;
      go.disabled = true; ok.disabled = true; err.textContent = ""; go.textContent = "Устгаж байна…"; m.setAttribute("aria-busy", "true");
      try {
        const k = ++jrSeq, r = await api(`/api/me/courses/${c.id}/journal/students/${encodeURIComponent(uid)}/reset`, { method: "POST", body: { confirm: true } });
        jrSetCnt(r, k); jrClose(m);
        toast("Өгөгдөл устлаа — суралцагч журналд шинээр эхэлсэн байдлаар харагдана");
        loadJournal();
      } catch (x) {
        // 429 (түр хүлээх), 503 (дутуу устсан — дахин оролдоно) г.м.: серверийн мессеж; суралцагч архивт хэвээр, товч дахин идэвхтэй.
        err.textContent = x.message; go.innerHTML = label; ok.disabled = false; go.disabled = !ok.checked; m.removeAttribute("aria-busy");
      }
    });
  };
  const jrModal = (html, w = 640) => {
    $("#jrModal")?.remove(); // Esc-ээр хаагдаад DOM-д үлдсэн (эсвэл одоо нээлттэй) өмнөх цонх
    document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="jrModal"><div class="modal-card" style="width:min(${w}px,100%)"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>${html}</div></div>`);
    const m = $("#jrModal"); SG.openModal(m);
    m.addEventListener("click", (e) => {
      const g = e.target.closest("[data-jr-grade]"); if (g) { jrClose(m); return gradeModal(g.dataset.jrGrade); }
      const mk = e.target.closest("[data-jr-mk]"); if (mk) { jrClose(m); return jrApply("grid", [{ uid: mk.dataset.uid, mid: "l:" + mk.dataset.lid, m: mk.dataset.jrMk }]); }
      const ro = e.target.closest("[data-reopen-exam]"); if (ro) return reopenExam(ro, loadJournal);
      if (e.target === m || e.target.closest("[data-close]")) jrClose(m);
    });
    return m;
  };
  const jrClose = (m) => { SG.closeModal(m); setTimeout(() => m.remove(), 300); };
  // CSV (Excel): одоо харагдаж буй мөрүүд (эсвэл өгсөн суралцагчид). Тоо — түүхий тоогоор (78, «78%» биш), тэмдэг — Ч/Т.
  // Гар баганууд, дүн асаалттай бол «Нийт %», «Үнэлгээ», «Нэгдсэн /X». Томьёо болж ажиллахаас сэргийлж = + - @ | (таб, CR,
  // бүтэн өргөний ＝＋－＠)-ээр эхэлсэн текст нүдний өмнө ' залгана.
  const jrCSV = (list = jrShown, tag = jrView.archived ? "архив" : jrView.none ? "бүлэггүй" : jrView.group || jrView.parent || "") => {
    const n = jr.lessons.filter((l) => !l.hidden).length, cols = jrCols().filter((x) => x.t === "les" || x.t === "man" || x.t === "met"), fin = jrCols().filter((x) => x.t === "fin");
    const cell = (v) => { if (typeof v === "number") return Number.isFinite(v) ? String(v) : '""'; let x = String(v ?? ""); if (/^[=+\-@\t\r|＝＋－＠]/.test(x)) x = "'" + x; return `"${x.replace(/"/g, '""')}"`; };
    const finName = { final: "Нийт %", letter: "Үнэлгээ", val: "Нэгдсэн /" + jrOutOfTxt() };
    // «@»-ээр эхэлсэн гарчгийг Excel томьёо гэж уншдаг тул «Хэрэглэгчийн @нэр».
    const lines = [["Суралцагч", "Бүлэг", "Бүртгэлийн нэр", "Хэрэглэгчийн @нэр", ...cols.map((x) => (x.t === "les" ? `${jrPos(x.l)} ${x.l.title}` : x.t === "met" ? `${x.d.title} (${JR_MUNIT[x.d.unit] || x.d.unit})` : x.col.title + (x.col.kind === "pass" ? " (1/0)" : ` (/${jrNum(x.col.max)})`))), "Дууссан", "Идэвхийн дундаж", "Эрэмбэ", "Оноо", ...fin.map((x) => finName[x.key])].map(cell).join(",")];
    for (const s of list) {
      const g = s.grade;
      lines.push([s.name, s.group || "", s.account_name || s.name, s.username || "", ...cols.map((x) => jrRaw(x, s)), `${s.done ?? 0}/${n}`, s.avg ?? "", s.rank?.name || "", s.rank?.points ?? "",
        ...fin.map((x) => (x.key === "final" ? g?.pct ?? "" : x.key === "val" ? g?.val ?? "" : g?.letter || ""))].map(cell).join(","));
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" }));
    a.download = `zhurnal-${(c.title + (tag ? "-" + tag : "")).replace(/[\\/:*?"<>|]+/g, "_")}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  // Даалгаврын хариунууд: багш оноо, тайлбар өгнө.
  // Багш хооронд хуваалцах (lesson_share.go): сургалт (l=null) эсвэл хичээлийг багшийн имэйл/@нэрээр — «Харах, хадгалах»
  // эсвэл (сургалтаар, эзэмшигч) «Хамт хөгжүүлэх». Доор нь одоогийн хуваалцалтууд, буцаах товчтой.
  const shareDialog = async (l) => {
    $("#shareModal")?.remove();
    const lid = l?.id || "", kind = l ? (l.exam ? "шалгалтыг" : l.assignment ? "даалгаврыг" : "хичээлийг") : "сургалтыг";
    document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="shareModal"><div class="modal-card" style="width:min(600px,100%)"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>
      <h3>${ico(l ? "link" : "users", 20)} ${l ? "Хичээл хуваалцах" : "Хамтарч ажиллах"}</h3><p class="muted small">«${esc(l ? l.title : c.title)}» ${kind} өөр багштай хуваалцана. Багш нь surgalt.mn-д бүртгэлтэй байх ёстой.</p>
      <form id="shareForm" class="form"><label>Багшийн имэйл эсвэл @нэр<input name="who" required maxlength="120" placeholder="bagsh@gmail.com" autocomplete="off"></label>
        ${l || shared ? `<input type="hidden" name="mode" value="view">` : `<div class="seg share-seg" role="radiogroup" aria-label="Эрх">
          <label><input type="radio" name="mode" value="view" checked><span>${ico("eye", 15)}Харах, хадгалах</span></label>
          <label><input type="radio" name="mode" value="edit"><span>${ico("edit", 15)}Хамт хөгжүүлэх</span></label></div>`}
        <p class="muted small share-hint">${l ? "Багш хичээлийг студидээ урьдчилан харж, өөрийн сургалтад хуулбарлан хадгална (файлууд өөрийнх нь файлын сан руу хуулагдана)." : "«Харах, хадгалах» — сургалтын хичээлүүдийг харж, өөрийн сургалтад хуулбарлан хадгална. «Хамт хөгжүүлэх» — энэ сургалтыг студидээ нээж, хичээл оруулж засна (үнэ, нийтлэх эрх, орлого танд хэвээр үлдэнэ)."}</p>
        <div class="dr-acts"><button class="btn btn-gold btn-sm">${ico("send", 15)}Хуваалцах</button></div><p class="form-error" aria-live="polite"></p></form>
      <div class="share-list" id="shareList"><p class="muted small">Ачаалж байна…</p></div></div></div>`);
    const m = $("#shareModal"); SG.openModal(m);
    const close = () => { SG.closeModal(m); setTimeout(() => m.remove(), 300); };
    m.addEventListener("click", async (e) => {
      if (e.target.closest("[data-close]") || e.target === m) return close();
      const rm = e.target.closest("[data-share-rm]"); if (!rm) return;
      rm.disabled = true;
      try { await api(`/api/courses/${c.id}/shares/${rm.dataset.shareRm}`, { method: "DELETE" }); toast("Хуваалцалт буцаагдлаа"); drawList(); if (!l) reload(); } catch (x) { toast(x.message, true); rm.disabled = false; }
    });
    const drawList = async () => {
      let d; try { d = await api(`/api/courses/${c.id}/shares`); } catch (x) { $("#shareList", m).innerHTML = `<p class="form-error">${esc(x.message)}</p>`; return; }
      const rows = d.shares.filter((x) => (x.lesson_id || "") === lid);
      $("#shareList", m).innerHTML = rows.length ? `<h4 class="share-h">Хуваалцсан багш нар <span class="chip">${rows.length}</span></h4><ul class="share-rows">${rows.map((x) => `<li><span class="avatar avatar-sm" style="--h:${hueOfName(x.to.display_name)}">${x.to.avatar_url ? `<img src="${esc(x.to.avatar_url)}" alt="">` : esc((x.to.display_name || "?")[0])}</span>
        <span class="grow"><b>${esc(x.to.display_name)}</b><small class="muted">@${esc(x.to.username)} · ${x.mode === "edit" ? "хамт хөгжүүлэх" : "харах, хадгалах"} · ${fmtDate(x.created_at)}</small></span>
        <button type="button" class="btn btn-ghost btn-sm" data-share-rm="${esc(x.id)}">Буцаах</button></li>`).join("")}</ul>` : `<p class="muted small">Одоогоор хэнтэй ч хуваалцаагүй.</p>`;
    };
    drawList();
    $("#shareForm", m).onsubmit = async (e) => {
      e.preventDefault(); const f = e.target, b = $("button.btn-gold", f), err = $(".form-error", f); b.disabled = true; err.textContent = "";
      try {
        const x = await api(`/api/courses/${c.id}/share`, { method: "POST", body: { who: f.who.value.trim(), mode: f.mode.value, lesson_id: lid } });
        toast(`«${x.to.display_name}» багшид хуваалцлаа ✓`); f.who.value = ""; drawList(); if (x.mode === "edit") reload();
      } catch (x) { err.textContent = x.message; }
      b.disabled = false;
    };
  };
  const gradeModal = async (lid) => {
    const d = await api(`/api/courses/${c.id}/lessons/${lid}/submissions`);
    const max = d.assignment?.max_score || 100, rub = d.assignment?.grading === "rubric" && d.assignment.rubric;
    // Рубрикаар: мөр бүрээс нэг нүд сонгоно — нийт оноо шууд бодогдоно.
    const rbForm = (s) => `<form class="sub-grade sub-grade-rb"><div class="rb-wrap"><table class="rb-grade"><thead><tr><th>Шалгуур</th>${rub.levels.map((lv) => `<th>${esc(lv)}</th>`).join("")}</tr></thead>
      <tbody>${rub.criteria.map((cr) => `<tr><th>${esc(cr.name)}</th>${rub.levels.map((_, j) => `<td><label class="rb-cell ${s.rubric?.[cr.id] === j ? "on" : ""}"><input type="radio" name="rb_${esc(cr.id)}" value="${j}" ${s.rubric?.[cr.id] === j ? "checked" : ""} required><b>${cr.points[j]} оноо</b>${cr.desc[j] ? `<small>${esc(cr.desc[j])}</small>` : ""}</label></td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <div class="rb-grade-foot"><span class="rb-total">Нийт <b>${s.score ?? 0}</b>/${max}</span><label class="grow">Эргэх холбоо<input name="feedback" maxlength="5000" value="${esc(s.feedback || "")}" placeholder="Юу сайн болсон, юуг сайжруулах вэ?"></label><button class="btn btn-gold btn-sm">${s.graded_at ? "Шинэчлэх" : "Дүгнэх"}</button></div></form>`;
    const row = (s) => `<article class="sub-item" data-uid="${esc(s.user_id)}"><header><b>${esc(s.user_name)}</b><small class="muted">${fmtDate(s.submitted_at)}${s.late ? ` · <span class="an-bad">хоцорсон</span>` : ""}${s.tab_switches ? ` · <span class="${s.tab_switches > 3 ? "an-bad" : "an-warn"}" title="Хариу бичих явцад таб/цонх сольсон тоо">↔ таб ${s.tab_switches} удаа</span>` : ""}${s.text ? ` · ${(s.text.trim().match(/\S+/g) || []).length} үг` : ""}</small></header>
      ${s.html ? `<div class="sub-text rb-text">${s.html}</div>` : s.text ? `<p class="sub-text">${SG.linkify(s.text)}</p>` : ""}${s.links?.length ? `<p class="sub-files">${s.links.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">🔗 ${esc(u.replace(/^https?:\/\//, "").slice(0, 70))}</a>`).join("<br>")}</p>` : ""}${s.files?.length ? `<p class="sub-files">${s.files.map((f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${ico("doc", 14)} ${esc(f.name)}</a>`).join(" ")}</p>` : ""}
      ${s.peers?.length ? `<details class="sub-peers"><summary>👥 Найзуудын үнэлгээ: дундаж <b>${s.peer_avg}/${max}</b> (${s.peers.length})</summary>${s.peers.map((p) => `<p><b>${esc(p.reviewer || "Суралцагч")}</b> — ${p.score}/${max}: ${esc(p.comment)}</p>`).join("")}</details>` : ""}
      ${rub ? rbForm(s) : `<form class="sub-grade"><label>Оноо (0-${max})<input name="score" type="number" min="0" max="${max}" value="${s.score ?? ""}" required></label><label class="grow">Эргэх холбоо<input name="feedback" maxlength="5000" value="${esc(s.feedback || "")}" placeholder="Юу сайн болсон, юуг сайжруулах вэ?"></label><button class="btn btn-gold btn-sm">${s.graded_at ? "Шинэчлэх" : "Дүгнэх"}</button>${s.graded_at ? `<small class="muted">✓ ${fmtDate(s.graded_at)}</small>` : ""}</form>`}</article>`;
    document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="gradeModal"><div class="modal-card" style="width:min(820px,100%)"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>
      <h3 class="h3">${esc(d.lesson)} — хариунууд (${d.total ?? d.submissions.length})</h3>${d.assignment?.due?.at || d.assignment?.due?.start_at ? `<p class="muted small">${d.assignment.due.start_at ? `Эхлэх: ${fmtDate(d.assignment.due.start_at)} · ` : ""}${d.assignment.due.at ? `Дуусах: ${fmtDate(d.assignment.due.at)} · хоцорвол ${d.assignment.due.late === "paid" ? money(d.assignment.due.late_fee) : d.assignment.due.late === "closed" ? "хаалттай" : "төлбөргүй"}` : ""}${d.assignment.due.fee ? ` · оролцооны төлбөр ${money(d.assignment.due.fee)}` : ""}</p>` : ""}
      <div class="sub-list">${d.submissions.map(row).join("") || `<p class="muted">Хариу ирээгүй байна.</p>`}</div>${(d.total ?? 0) > d.submissions.length ? `<button type="button" class="btn btn-ghost btn-sm btn-block" data-sub-more>Цааш ачаалах (${d.total - d.submissions.length} үлдсэн)</button>` : ""}</div></div>`);
    const m = $("#gradeModal"); SG.openModal(m);
    let shown = d.submissions.length; // дүгнээгүй нь эхэнд; олон мянган хариутай үед 200-аар нэмж ачаална
    m.addEventListener("click", async (e) => {
      const more = e.target.closest("[data-sub-more]"); if (!more) return;
      more.disabled = true;
      try {
        const n = await api(`/api/courses/${c.id}/lessons/${lid}/submissions?offset=${shown}`);
        $(".sub-list", m).insertAdjacentHTML("beforeend", n.submissions.map(row).join("")); shown += n.submissions.length;
        if (shown >= (n.total ?? shown)) more.remove(); else { more.disabled = false; more.textContent = `Цааш ачаалах (${n.total - shown} үлдсэн)`; }
      } catch (x) { toast(x.message, true); more.disabled = false; }
    });
    m.addEventListener("click", (e) => { if (e.target === m || e.target.closest("[data-close]")) { SG.closeModal(m); setTimeout(() => m.remove(), 300); } });
    m.addEventListener("change", (e) => { // рубрик: сонгосон нүд тодорч, нийт оноо шууд бодогдоно
      const r = e.target.closest(".rb-cell input"); if (!r || !rub) return;
      const f = r.closest("form");
      $$(`input[name="${CSS.escape(r.name)}"]`, f).forEach((x) => x.closest(".rb-cell").classList.toggle("on", x.checked));
      $(".rb-total b", f).textContent = rub.criteria.reduce((a, cr) => { const v = f.querySelector(`input[name="rb_${CSS.escape(cr.id)}"]:checked`); return a + (v ? cr.points[+v.value] : 0); }, 0);
    });
    m.addEventListener("submit", async (e) => {
      const f = e.target.closest(".sub-grade"); if (!f) return; e.preventDefault();
      const uid = f.closest("[data-uid]").dataset.uid, b = $("button", f); b.disabled = true;
      const body = rub ? { feedback: f.feedback.value, rubric: Object.fromEntries(rub.criteria.map((cr) => [cr.id, +(f.querySelector(`input[name="rb_${CSS.escape(cr.id)}"]:checked`)?.value ?? -1)])) }
        : { score: +f.score.value, feedback: f.feedback.value };
      try {
        const r = await api(`/api/courses/${c.id}/lessons/${lid}/submissions/${uid}`, { method: "PUT", body });
        toast(`Дүгнэлээ ✓ ${r.score}/${max} — дүн суралцагчид болон журналд харагдана`); b.textContent = "Шинэчлэх";
        if ($("#journal")) loadJournal(); // журнал автоматаар шинэчлэгдэнэ
      } catch (err) { toast(err.message, true); } finally { b.disabled = false; }
    });
  };
  const saveCourse = async (body) => { c = { ...c, ...(await api(`/api/courses/${c.id}`, { method: "PUT", body })) }; searchCourses = null; };
  // Одоогийн тохиргоог хэвээр нь, нэг талбарыг солих (толгойн зураг г.м.). Нийтийн courseBody(f) формоос уншдаг — нэр давхцуулахгүй.
  const coursePatch = (extra) => ({ title: c.title, description: c.description, price: c.price, published: !!c.published, drip: !!c.drip, unlock_all_paid: !!c.unlock_all_paid, certificate: !!c.certificate, camera: c.camera || "optional", max_warnings: c.max_warnings || 0, block_hours: c.block_hours || 0, block_minutes: c.block_minutes || 0, ...extra });
  // Толгойн зургийн загвар: 120 SVG (салбар бүрээр 100 + хөдөлгөөнт 20, /static/covers) эсвэл өнгөт градиент — нийтлэг цонх (app.js).
  const coverPicker = () => SG.coverPicker({ title: "Толгойн зураг", lead: "Сургалтын хуудас, картын толгойд харагдана. 120 загвараас (салбар бүрээр, абстракт, хөдөлгөөнт) сонгох, компьютерээсээ зураг оруулах эсвэл зургийн холбоос, embed (YouTube, Canva, Google Slides…) ашиглаж болно.", current: c.cover || "", allowNone: true, hue: hueOfName(c.title), sources: true,
    onPick: async (id) => { await saveCourse(coursePatch({ cover: id })); toast(id ? "Толгойн зураг солигдлоо ✓" : "Градиент болгов ✓"); render(); } });
  const lessonBody = (f, l) => {
    const isFree = f.mode.value === "free";
    const blocks = f._be.collect();
    const kind = f.kind.value;
    const due = (pfx) => { const iso = (v) => (v ? new Date(v).toISOString() : null), late = f[pfx + "_late"].value; return { start_at: iso(f[pfx + "_start"].value), at: iso(f[pfx + "_due"].value), late, late_fee: late === "paid" ? +f[pfx + "_fee"].value || 0 : 0, fee: +f[pfx + "_entry"].value || 0 }; };
    const exLv = $$('input[name="ex_lv"]', f).filter((i) => i.checked).map((i) => i.value);
    const exam = kind === "exam" ? { time_min: +f.ex_time.value || 0, attempts: +f.ex_attempts.value || 0, pass_pct: +f.ex_pass.value || 0, shuffle: f.ex_shuffle.checked, shuffle_options: f.ex_shuffle_opts.checked,
      pick: Math.max(0, Math.min(120, +f.ex_pick.value || 0)), levels: exLv.length === 3 ? [] : exLv, show_answers: f.ex_show.checked, due: due("ex") } : null;
    if (exam && !exLv.length) throw new Error("Шалгалтад оруулах дор хаяж нэг түвшин сонгоно уу");
    if (exam && exLv.length < 3 && !blocks.some((b) => b.type === "quiz" && exLv.includes(b.quiz?.level)))
      throw new Error("Сонгосон түвшинд асуулт алга — асуултуудад түвшин тавих эсвэл бүх түвшнийг сонгоно уу");
    const grading = kind === "assignment" && f.asg_grading?.value === "rubric" ? "rubric" : "";
    if (grading) f._rb?.check();
    const assignment = kind === "assignment" ? { due: due("asg"), max_score: +f.asg_max.value || 100, allow_files: false, grading, rubric: grading ? f._rb?.value() : null, words: Math.max(0, Math.min(5000, +f.asg_words?.value || 0)), resubmit: !!f.asg_resubmit?.checked, peer_n: +f.asg_peer?.value || 0 } : null;
    if (exam && !blocks.some((b) => b.type === "quiz")) throw new Error("Шалгалтад дор хаяж нэг асуулт нэмнэ үү");
    for (const d of [exam?.due, assignment?.due]) {
      if (d?.late === "paid" && !d.late_fee) throw new Error("Хоцролтын төлбөрийг оруулна уу");
      if (d?.start_at && d?.at && d.at <= d.start_at) throw new Error("Дуусах цаг эхлэх цагаас хойш байх ёстой");
    }
    return { title: f.title.value, content: blocksSummary(blocks), video_url: "", blocks, active_min: +f.active_min.value || 0, exam, assignment, is_free: isFree, price: isFree ? 0 : +f.price.value || 0,
      unlock_after_h: f.unlock_after_h ? +f.unlock_after_h.value || 0 : l?.unlock_after_h || 0, always_open: f.always_open ? f.always_open.checked : !!l?.always_open,
      format: f.format.value, mode: f.mode_kind.value, section: sectionOf(f), discussion: f.discussion.checked,
      unlock_rule: f.querySelector("input[name=unlock_rule]:checked")?.value ?? l?.unlock_rule ?? "", hidden: !l && !!f.hidden_new?.checked };
  };
  const sectionOf = (f) => (f.section_pick.value === "__new" ? f.section_new.value : f.section_pick.value).trim();
  const lessonPut = (l, patch) => api(`/api/courses/${c.id}/lessons/${l.id}`, { method: "PUT", body: { title: l.title, content: l.content, video_url: stripSig(l.video_url), is_free: l.is_free, price: l.price || 0, unlock_after_h: l.unlock_after_h || 0, always_open: !!l.always_open, format: l.format || "", mode: l.mode || "", section: l.section || "", blocks: (l.blocks || []).map((b) => (b.url ? { ...b, url: stripQ(b.url) } : b.quiz?.image ? { ...b, quiz: { ...b.quiz, image: stripQ(b.quiz.image) } } : b)), active_min: l.active_min || 0, exam: l.exam || null, assignment: l.assignment || null, discussion: !!l.discussion, unlock_rule: l.unlock_rule || "", ...patch } });
  const reload = async () => { const d = await api(`/api/me/courses/${id}`); c = d.course; lessons = d.lessons; commentCounts = d.comments || {}; const rp = await apiList(rosterURL(id)).catch(() => null); if (rp) { roster = rp.items; rosterTotal = rp.total; } render(); };

  // Засварлах маягт + блок засварлагч.
  const putEditor = (box, l, preset, kind) => { box.innerHTML = editorHTML(l, preset, kind); const pf = $(".post-editor", box); pf.dataset.course = c.id; mountBlockEditor(pf, lessonBlocks(l)); examLevelCounts(pf); };
  // Шалгалтын тохиргоо: түвшин бүрт хэдэн асуулт байгааг засварлагчийн асуултуудаас шууд тоолно.
  const examLevelCounts = (pf) => {
    if (!$("[data-lv-count]", pf)) return;
    let raf = 0;
    const upd = () => { raf = 0;
      const n = { "": 0, easy: 0, medium: 0, hard: 0 }; $$(".be-level", pf).forEach((s) => { n[s.value] = (n[s.value] || 0) + 1; });
      $$("[data-lv-count]", pf).forEach((x) => (x.textContent = `(${n[x.dataset.lvCount]})`));
      const note = $("[data-lv-note]", pf); if (note) note.textContent = n[""] ? `${n[""]} асуулт түвшингүй — түвшнээр шүүхэд орохгүй` : "Асуулт бүрийн түвшинг асуултын засварлагч дээр сонгоно"; };
    const later = () => { raf ||= requestAnimationFrame(upd); };
    pf.addEventListener("change", later);
    const be = $("[data-be]", pf); if (be) new MutationObserver(later).observe(be, { childList: true, subtree: true });
    upd();
  };
  // ---- Хөтөлбөрийн DOM → хадгалах ----
  const domSecs = () => $$("#olSecs > .ol-sec");
  const domNames = () => domSecs().map((x) => x.dataset.sec);
  const domItems = () => domSecs().flatMap((x) => $$(":scope > .ol-list > .ol-row", x).map((r) => ({ id: r.dataset.lid, section: x.dataset.sec })));
  const saveOutline = async (msg = "Хөтөлбөр хадгалагдлаа ✓", focusLid) => {
    const names = domNames(), items = domItems();
    pending = names.map((name, at) => ({ name, at })).filter((p) => p.name && !items.some((it) => it.section === p.name));
    const before = [...lessons].sort((a, b) => a.position - b.position).map((l) => l.id + "|" + (l.section || "")).join(",");
    if (items.map((it) => it.id + "|" + it.section).join(",") === before) return render();
    try { lessons = await api(`/api/courses/${c.id}/lesson-order`, { method: "PUT", body: { items } }); toast(msg); }
    catch (err) { toast(err.message, true); await reload(); return; }
    render();
    if (focusLid) $(`.ol-row[data-lid="${CSS.escape(focusLid)}"] .ol-handle`)?.focus();
  };
  // Шинэ хичээлийг сонгосон бүлгийнхээ төгсгөлд байрлуулна (бүлэг хөтөлбөрийн дунд байсан ч).
  const placeNew = async (lid, name) => {
    const gs = groupsModel(), ti = gs.findIndex((g) => g.name === name);
    if (ti < 0) return;
    const items = [];
    gs.forEach((g, i) => { g.items.filter((l) => l.id !== lid).forEach((l) => items.push({ id: l.id, section: g.name })); if (i === ti) items.push({ id: lid, section: name }); });
    if (items.length !== lessons.length) return;
    lessons = await api(`/api/courses/${c.id}/lesson-order`, { method: "PUT", body: { items } }).catch(() => lessons);
  };
  const renameSection2 = async (secEl, input) => {
    const to = input.value.replace(/\s+/g, " ").trim(), from = secEl.dataset.sec;
    if (to === from) return;
    if (to && to !== from && domNames().includes(to)) toast(`«${to}» бүлэгтэй нэгтгэлээ`);
    secEl.dataset.sec = to;
    if (!$$(".ol-row", secEl).length) { // хоосон бүлэг: зөвхөн клиент дээр
      const names = domNames(); pending = names.map((name, at) => ({ name, at })).filter((p) => p.name && !lessons.some((l) => (l.section || "") === p.name));
      if (to) toast("Бүлэг нэмэгдлээ — хичээлүүдээ чирж оруулна уу"); return render();
    }
    await saveOutline(to ? "Бүлгийн нэр хадгалагдлаа ✓" : "Бүлэг задарлаа");
  };

  // ---- Чирж зөөх (хулгана ба хуруу: pointer events) ----
  let drag = null;
  const onPointerDown = (e) => {
    const h = e.target.closest("[data-drag]");
    if (!h || e.button > 0 || $(".ol-row.editing", main)) return;
    const kind = h.dataset.drag, item = h.closest(kind === "sec" ? ".ol-sec" : ".ol-row");
    if (!item) return;
    e.preventDefault();
    const src = kind === "sec" ? $(".ol-sec-head", item) : item, r = src.getBoundingClientRect();
    const ghost = src.cloneNode(true); ghost.classList.add("ol-ghost");
    Object.assign(ghost.style, { width: r.width + "px", left: r.left + "px", top: r.top + "px" });
    document.body.append(ghost);
    if (kind === "sec") $("#olSecs").classList.add("ol-compact");
    item.classList.add("ol-dragging");
    drag = { kind, item, ghost, dy: e.clientY - r.top, x: r.left + 24, moved: false };
    window.addEventListener("pointermove", onPointerMove); window.addEventListener("pointerup", onPointerUp); window.addEventListener("pointercancel", onPointerUp);
  };
  const onPointerMove = (e) => {
    if (!drag) return;
    drag.moved = true; drag.ghost.style.top = e.clientY - drag.dy + "px";
    if (e.clientY < 90) scrollBy(0, -14); else if (e.clientY > innerHeight - 60) scrollBy(0, 14);
    const el = document.elementFromPoint(drag.x, e.clientY);
    const below = (els) => els.find((x) => { const b = x.getBoundingClientRect(); return e.clientY < b.top + b.height / 2; }) || null;
    if (drag.kind === "row") {
      const list = el?.closest(".ol-sec")?.querySelector(":scope > .ol-list");
      if (list && main.contains(list)) list.insertBefore(drag.item, below($$(":scope > .ol-row:not(.ol-dragging)", list)));
    } else {
      const box = $("#olSecs"); if (box) box.insertBefore(drag.item, below($$(":scope > .ol-sec:not(.ol-dragging)", box)));
    }
  };
  const onPointerUp = () => {
    window.removeEventListener("pointermove", onPointerMove); window.removeEventListener("pointerup", onPointerUp); window.removeEventListener("pointercancel", onPointerUp);
    if (!drag) return;
    const d = drag; drag = null; d.ghost.remove(); d.item.classList.remove("ol-dragging"); $("#olSecs")?.classList.remove("ol-compact");
    if (d.moved) saveOutline(d.kind === "sec" ? "Бүлгийн дараалал хадгалагдлаа ✓" : "Хичээл зөөгдлөө ✓");
  };
  // Гараар зөөх: зөөх товч дээр ↑ ↓ (бүлгийн хил давж шилжинэ).
  const onKeyDown = (e) => {
    if (jrKey(e)) return; // журнал: нэр/бүлгийн нүдийг гарнаас засах
    const inp = e.target.closest(".ol-sec-name");
    if (inp && e.key === "Enter") { e.preventDefault(); inp.blur(); return; }
    if (inp && e.key === "Escape") { inp.value = inp.closest(".ol-sec").dataset.sec; inp.blur(); return; }
    const h = e.target.closest("[data-drag=row]");
    if (!h || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    const row = h.closest(".ol-row"), list = row.parentElement, sec = list.closest(".ol-sec"), up = e.key === "ArrowUp";
    const sib = up ? row.previousElementSibling : row.nextElementSibling;
    if (sib) up ? list.insertBefore(row, sib) : list.insertBefore(row, sib.nextElementSibling);
    else { const other = up ? sec.previousElementSibling : sec.nextElementSibling; if (!other) return; const ol = $(":scope > .ol-list", other); up ? ol.append(row) : ol.prepend(row); }
    saveOutline("Хичээл зөөгдлөө ✓", row.dataset.lid);
  };
  const onFocusOut = (e) => {
    const inp = e.target.closest?.(".ol-sec-name"); if (!inp) return;
    const secEl = inp.closest(".ol-sec");
    if (secEl.classList.contains("ol-new") && !inp.value.trim()) { secEl.remove(); return; }
    renameSection2(secEl, inp);
  };

  // Нэг л хичээл дээр ажиллана: өөр хичээл (эсвэл шинэ хичээлийн маягт) нээхэд бусад засварлагч хаагдана.
  const editingNow = () => $$(".post.editing, .ol-row.editing", main).length > 0 || ($("#composerBody") && !$("#composerBody").hidden);
  const closeEditors = () => {
    if ($$(".post-editor[data-dirty]", main).some((f) => f.offsetParent) && !confirm("Засаж буй хичээлд хадгалаагүй өөрчлөлт байна. Хаагаад үргэлжлүүлэх үү?")) return false;
    render(); return true;
  };
  const onClick = async (e) => {
    const ppRow = e.target.closest("[data-pp-uid]"); if (ppRow) return peopleDetail(ppRow.dataset.ppUid);
    const t = e.target;
    const openComposer = (preset, kind) => { if ($$(".post.editing, .ol-row.editing", main).length && !closeEditors()) return; const b = $("#composerBody"); if (preset !== undefined || kind) putEditor(b, null, preset, kind); $("#composerOpen").hidden = true; b.hidden = false; $("#composer").scrollIntoView({ behavior: "smooth", block: "start" }); $("#composerForm").title.focus(); };
    // Нэмэх товч → төрөл сонгох жижиг цэс: Хичээл / Шалгалт / Даалгавар.
    const kindMenu = (anchor, preset) => {
      $(".kind-menu")?.remove();
      const m = document.createElement("div"); m.className = "kind-menu"; m.setAttribute("role", "menu");
      m.innerHTML = `<button type="button" role="menuitem" data-new-kind="lesson">${ico("doc", 18)} <b>Хичээл</b><small>текст, видео, файл, асуулт</small></button>
        <button type="button" role="menuitem" data-new-kind="exam">${ico("exam", 18)} <b>Шалгалт</b><small>хугацаа, оролдлого, хоцорвол төлбөртэй/төлбөргүй</small></button>
        <button type="button" role="menuitem" data-new-kind="assignment">${ico("clip", 18)} <b>Даалгавар</b><small>хариу илгээж дүгнүүлнэ, хоцорвол төлбөртэй/төлбөргүй</small></button>`;
      document.body.append(m);
      const place = () => { const r = anchor.getBoundingClientRect(), w = 300; m.style.top = Math.min(r.bottom + 6, innerHeight - 190) + "px"; m.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + "px"; };
      place();
      const kill = () => { m.remove(); removeEventListener("scroll", place, true); removeEventListener("resize", place); };
      m.onclick = (ev) => { const k = ev.target.closest("[data-new-kind]")?.dataset.newKind; kill(); if (k) openComposer(preset ?? "", k); };
      addEventListener("scroll", place, true); addEventListener("resize", place); // гүйлгэхэд товчоо дагана
      setTimeout(() => document.addEventListener("click", (ev) => { if (!m.contains(ev.target)) kill(); }, { once: true }), 0);
    };
    if (t.closest("#composerOpen")) return kindMenu(t.closest("#composerOpen"));
    const sec = t.closest(".sec, .ol-sec");
    if (t.closest("[data-sec-add]") && sec) return kindMenu(t.closest("[data-sec-add]"), sec.dataset.sec);
    if (t.closest("[data-grade]")) { const lid = t.closest("[data-lid]")?.dataset.lid; if (lid) return gradeModal(lid); }
    if (jr && t.closest("#journal")) {
      if (t.closest(".jr-edit, [data-jr-outof], [data-jr-stat]")) return; // нүдэн дэх засварлагч, «Нэгдсэн хувь», хөлийн сонголт
      const hd = t.closest("thead th[data-jr-col]");
      if (hd) { const k = hd.dataset.jrCol; if (jrMenuEl?.dataset.key === k) return jrColMenuClose(true); return jrColMenu(k, hd); }
      const td = t.closest("tbody tr[data-uid] > td[data-c]:not([data-c=group])"), nm = t.closest("[data-jr-student]"), gc = t.closest("td.jr-g[data-jr-group]");
      // Хулганаар нэг дарвал зөвхөн сонгоно (хоёр товшиж эсвэл Enter — засах/дэлгэрэнгүй); хүрэлтээр — шууд дэлгэрэнгүй/засах.
      if (td) { if (JR_FINE.matches && e.detail > 0) return; return jrOpen(td.parentElement.dataset.uid, jrColBy(td.dataset.c), true); }
      if (gc) return jrEdit(gc.closest("tr").dataset.uid, "group");
      if (nm) { // нэг дарвал дэлгэрэнгүй цонх — хоёр товшвол (dblclick) нэр засах тул түр хүлээнэ
        const uid = nm.closest("tr").dataset.uid;
        clearTimeout(jrClickT); jrClickT = 0;
        if (e.detail > 1) return;
        if (!e.detail) return jrStudentModal(uid);
        jrClickT = setTimeout(() => {
          jrClickT = 0; if (jrEd) return;
          const at = Date.now(), m = jrStudentModal(uid);
          // Удаан хоёр товшилт (2 дахь нь 250–500 мс-д цонхон дээр буусан): цонхыг хааж нэрийг засна.
          m?.addEventListener("dblclick", () => { if (Date.now() - at > 400) return; jrClose(m); getSelection()?.removeAllRanges(); jrEdit(uid, "alias"); });
        }, 250);
        return;
      }
      const ch = t.closest("[data-jr-chip]");
      if (ch) { const k = ch.dataset.jrChip, on = ch.getAttribute("aria-pressed") === "true"; return jrSwitch(on || k === "all" ? {} : k === "none" ? { none: true } : k === "arc" ? { archived: true } : k === "p" ? { parent: ch.dataset.jrP } : { group: ch.dataset.jrG }); }
      if (t.closest("[data-jr-gparent]")) return jrGroupParent(jrView.group);
      if (t.closest("[data-jr-prename]")) return jrParentRename();
      if (t.closest("[data-jr-padd]")) return jrView.group ? jrGroupParent(jrView.group) : toast("Бүлгээ сонгоод «Дээд бүлэг» товчийг дарна уу, эсвэл бүлгийн товчийг энд чирж оруулна уу");
      if (t.closest("[data-jr-grename]")) return jrGroupOp(false);
      if (t.closest("[data-jr-gdel]")) return jrGroupOp(true);
      if (t.closest("[data-jr-csv]")) return jrCSV();
      if (t.closest("[data-jr-addcol]")) { if (jrMenuEl?.dataset.key === "cols") return jrColMenuClose(true); return jrColsMenu(t.closest("[data-jr-addcol]")); }
      if (t.closest("[data-jr-mref]")) { jrMRef = true; jrMRetry = 0; toast("Хэмжилтийг дахин тооцоолж байна…"); return loadJournal(); }
      if (t.closest("[data-jr-grading]")) return jrGradingModal();
      if (t.closest("[data-jr-sortdel]")) { jrSF.sort = ""; return jrSFChanged(); }
      const fd = t.closest("[data-jr-fdel]"); if (fd) { jrSF.f = jrSF.f.filter((_, i) => i !== +fd.dataset.jrFdel); return jrSFChanged(); }
      if (t.closest("[data-jr-fclear]")) { jrSF.f = []; return jrSFChanged(); }
      const so = t.closest("[data-jr-sort]");
      if (so) { jrSF.sort = so.dataset.jrSort === "name" ? "name:asc" : ""; return jrSFChanged(); } // «Идэвхээр» — серверийн анхны дараалал
    }
    const tab = t.closest("[data-view]");
    if (tab) { view = tab.dataset.view; try { localStorage.setItem("sg_course_view", view); } catch {} return render(); }
    if (t.closest("#olAddSec")) {
      const names = domNames(); pending.push({ name: "", at: names.length });
      $("#olSecs").insertAdjacentHTML("beforeend", `<section class="ol-sec ol-new" data-sec=""><header class="ol-sec-head"><span class="lg-num">${String(names.length + 1).padStart(2, "0")}</span>
        <input class="ol-sec-name" maxlength="80" placeholder="Бүлгийн нэрээ бичээд Enter дарна уу" aria-label="Шинэ бүлгийн нэр"></header><ol class="ol-list"></ol></section>`);
      pending.pop(); $("#olSecs > .ol-sec:last-child .ol-sec-name").focus(); return;
    }
    if (t.closest("[data-sec-del]") && sec) {
      const name = sec.dataset.sec; pending = pending.filter((p) => p.name !== name);
      sec.dataset.sec = ""; $$(".ol-row", sec).length ? await saveOutline("Бүлэг задарлаа — хичээлүүд бүлэггүй боллоо") : render();
      return;
    }
    if (t.closest("#gpSettings")) { SG.openModal($("#gpModal")); return; }
    if (t.closest("[data-gp-copy]")) { const u = location.origin + "/c/" + c.id; try { await navigator.clipboard.writeText(u); toast("Холбоос хуулагдлаа ✓"); } catch { toast(u); } return; }
    if (t.closest("#gpRoster")) { SG.openModal($("#gpRosterModal")); return; }
    if (t.closest("#gpTeachers")) { courseTeachersModal(c, teacherList, (ls) => { teacherList = ls; render(); }); return; }
    if (t.closest("#gpLeave")) {
      if (!confirm(`«${c.title}» сургалтаас гарах уу? Оруулсан хичээлүүд сургалтад үлдэнэ, харин та цаашид засах боломжгүй болно.`)) return;
      try { await api(`/api/courses/${c.id}/teachers/${me.id}`, { method: "DELETE" }); toast("Сургалтаас гарлаа"); location.hash = "courses"; }
      catch (err) { toast(err.message, true); }
      return;
    }
    if (t.closest("#gpChat")) {
      const b = $("#gpChat"); b.disabled = true;
      try { const d = await api(`/api/courses/${c.id}/chat`, { method: "POST" }); Live.reconnect(); window.openRailChat?.(d.conversation.id); }
      catch (err) { toast(err.message, true); } finally { b.disabled = false; }
      return;
    }
    if (t.closest("#gpPublish")) {
      try { await saveCourse({ title: c.title, description: c.description, price: c.price, published: true, drip: !!c.drip, unlock_all_paid: !!c.unlock_all_paid, certificate: !!c.certificate, camera: c.camera || "optional" }); toast("Сургалт нийтлэгдлээ ✓"); celebrate(); render(); } catch (err) { toast(err.message, true); }
      return;
    }
    const post = t.closest(".post, .ol-row"), l = post && lessons.find((x) => x.id === post.dataset.lid);
    if (t.closest("[data-cancel]")) return render();
    if (t.closest("[data-share-post]") && l) return shareDialog(l);
    if (t.closest("#gpShare")) return shareDialog(null);
    if (t.closest("[data-gp-collab]")) { SG.closeModal($("#gpModal")); return shareDialog(null); }
    if (t.closest("[data-cover-pick]")) return coverPicker();
    if (t.closest("[data-lesson-settings]") && l) {
      const f = $("#lsForm"); f.dataset.lsLid = l.id; f.innerHTML = lessonSettingsHTML(l);
      SG.openModal($("#lsModal")); return;
    }
    if (t.closest("[data-edit-post]") && l) {
      if (post.classList.contains("editing")) return;
      let row = post;
      if (editingNow()) { // бусад нь хаагдана
        if (!closeEditors()) return;
        row = $(`.post[data-lid="${CSS.escape(l.id)}"], .ol-row[data-lid="${CSS.escape(l.id)}"]`, main); if (!row) return;
      }
      row.classList.add("editing"); putEditor(row, l);
      row.scrollIntoView({ block: "start", behavior: "smooth" }); $("input[name=title]", row)?.focus({ preventScroll: true });
      return;
    }
    if (t.closest("[data-del-post]") && l) {
      const nFiles = new Set([l.video_url, ...(l.blocks || []).flatMap((b) => [b.url, b.quiz?.image])].map(stripQ).filter((u) => u.startsWith("/files/"))).size;
      if (!confirm(`«${l.title}» хичээлийг устгах уу?${nFiles ? `\nЗөвхөн энэ хичээлд ашигласан файлууд (${nFiles}) хамт устна.` : ""}\nСуралцагчдын явцын түүх хадгалагдана.`)) return;
      try { const r = await api(`/api/courses/${c.id}/lessons/${l.id}`, { method: "DELETE" }); toast(r.deleted_files ? `Хичээл ${r.deleted_files} файлын хамт устгагдлаа` : "Хичээл устгагдлаа"); await reload(); }
      catch (err) { toast(err.message, true); }
      return;
    }
    if (t.closest("[data-open-media]") && l) { // агуулгыг суралцагчийн харах байдлаар урьдчилан үзнэ
      const box = $(".post-preview", post) || $(".post-media", post); box.hidden = !box.hidden;
      if (!box.hidden && !box.innerHTML) { box.innerHTML = SG.blocksHTML(lessonBlocks(l)); hydrateBooks(box); SG.mountQuizzes(box, `/api/courses/${c.id}/lessons/${l.id}`); SG.mountClouds(box, `/api/courses/${c.id}/lessons/${l.id}`, true); SG.mountBoards(box, `/api/courses/${c.id}/lessons/${l.id}`, true); }
      return;
    }
    if (t.closest("[data-toggle-hidden]") && l) return setHidden(l, !l.hidden);
    if (t.closest("[data-toggle-always]") && l) {
      try { await lessonPut(l, { always_open: !l.always_open }); toast(l.always_open ? "Хичээл дараалалд орлоо" : "Хичээл дарааллаас үл хамааран нээлттэй боллоо ✓"); await reload(); } catch (err) { toast(err.message, true); }
      return;
    }
    if (t.closest("[data-toggle-free]") && l) {
      const toFree = !l.is_free;
      if (!toFree && !c.price && !l.price) { putEditor(post, { ...l, is_free: false }); toast("Төлбөртэй хичээлийн үнийг оруулна уу"); return; }
      try { await lessonPut(l, { is_free: toFree, price: toFree ? 0 : l.price || 0 });
        toast(toFree ? "Хичээл үнэгүй боллоо ✓" : "Хичээл төлбөртэй боллоо ✓"); await reload(); } catch (err) { toast(err.message, true); }
    }
  };
  const setHidden = async (l, hidden, ctl) => {
    if (ctl) ctl.disabled = true;
    try {
      await api(`/api/courses/${c.id}/lessons/${l.id}/visibility`, { method: "PUT", body: { hidden } });
      l.hidden = hidden;
      toast(hidden ? "Хичээл хаагдлаа — суралцагчдад харагдахгүй" : "Хичээл нээгдлээ — суралцагчдад харагдана ✓");
      render();
    } catch (err) { if (ctl) ctl.checked = !hidden; toast(err.message, true); } finally { if (ctl) ctl.disabled = false; }
  };
  const onChange = async (e) => {
    if (e.target.matches?.("#journal [data-jr-outof]")) return jrOutOf(e.target);
    if (e.target.matches?.("#journal [data-jr-stat]")) { jrSF.stat = e.target.value; jrSFSave(); const tf = $("#journal tfoot"); if (tf) { tf.innerHTML = jrFootHTML(); $("[data-jr-stat]", tf)?.focus(); } return; }
    if (e.target.id === "ppLesson") { ppLesson = e.target.value; return loadPeopleTab(); }
    if (e.target.id === "ppDays") { ppDays = +e.target.value || 90; return loadPeopleTab(); }
    const sv = e.target.closest("[data-sec-vis]");
    if (sv) { // модулийн бүх хичээлийг нэг дор (сервер нэг түгжээн дор) хамт нээх/хаах
      const sec = sv.closest(".ol-sec"), hidden = !sv.checked;
      sv.disabled = true;
      try {
        const r = await api(`/api/courses/${c.id}/section-visibility`, { method: "PUT", body: { section: sec.dataset.sec || "", hidden } });
        toast(hidden ? `Бүлэг хаагдлаа — ${r.changed} хичээл суралцагчдад харагдахгүй` : `Бүлэг нээгдлээ ✓ — ${r.changed} хичээл нээгдэв`);
      } catch (x) { toast(x.message, true); }
      return reload();
    }
    const vis = e.target.closest("[data-vis]");
    if (vis) { const l = lessons.find((x) => x.id === vis.closest("[data-lid]")?.dataset.lid); if (l) setHidden(l, !vis.checked, vis); return; }
    const f = e.target.closest(".post-editor, .ls-form");
    if (!f) return;
    if (e.target.name === "mode") $(".pe-price", f).hidden = f.mode.value === "free";
    if (e.target.name === "kind") {
      const k = f.kind.value, T = KIND_TXT[k]; f.dataset.kind = k;
      $(".pe-exam", f).hidden = k !== "exam"; $(".pe-asg", f).hidden = k !== "assignment"; if (k !== "lesson") { const d = $(".pe-more", f); if (d) d.open = true; }
      $$(".pe-kind-hint", f).forEach((p) => (p.hidden = p.dataset.k !== k));
      f.title.placeholder = T.title; $("[data-content-title]", f).textContent = T.content; $("[data-content-hint]", f).textContent = T.hint;
      if (!f.dataset.edit) $(".pe-foot .btn-gold", f).textContent = k === "exam" ? "Шалгалт нийтлэх" : k === "assignment" ? "Даалгавар нийтлэх" : "Хичээл нийтлэх";
    }
    if (e.target.name === "asg_grading") { const rub = e.target.value === "rubric"; $$(".gr-mode", f).forEach((x) => x.classList.toggle("on", x.contains(e.target))); $(".gr-score", f).hidden = rub; $(".gr-rubric", f).hidden = !rub; }
    if (e.target.name === "unlock_rule") { $$(".ur", f).forEach((x) => x.classList.toggle("on", x.contains(e.target))); const tm = $(".ur-time", f); if (tm) tm.hidden = !["view", "complete", ""].includes(e.target.value); }
    if (/_late$/.test(e.target.name)) { const fee = e.target.closest(".pe-grid")?.querySelector(".pe-fee"); if (fee) fee.hidden = e.target.value !== "paid"; }
    if (e.target.name === "section_pick") { const isNew = f.section_pick.value === "__new"; f.section_new.hidden = !isNew; f.section_new.required = isNew; if (isNew) f.section_new.focus(); }
  };
  const onSubmit = async (e) => {
    const f = e.target; e.preventDefault();
    const errBox = $(".form-error", f); if (errBox) errBox.textContent = "";
    try {
      if (f.id === "gpForm") { await saveCourse(courseBody(f)); SG.closeModal($("#gpModal")); toast("Тохиргоо хадгалагдлаа ✓"); render(); return; }
      if (f.id === "lsForm") {
        const l = lessons.find((x) => x.id === f.dataset.lsLid); if (!l) return;
        const free = f.mode.value === "free", ur = f.querySelector("input[name=unlock_rule]:checked");
        const patch = { is_free: free, price: free ? 0 : +f.price.value || 0, format: f.format.value, mode: f.mode_kind.value, active_min: +f.active_min.value || 0, discussion: f.discussion.checked };
        if (f.unlock_after_h) Object.assign(patch, { unlock_after_h: +f.unlock_after_h.value || 0, always_open: f.always_open.checked });
        if (ur) patch.unlock_rule = ur.value;
        const b = $(".btn-gold", f); b.disabled = true;
        try { await lessonPut(l, patch); } finally { b.disabled = false; }
        SG.closeModal($("#lsModal")); toast("Хичээлийн тохиргоо хадгалагдлаа ✓"); await reload(); return;
      }
      if (!f.classList.contains("post-editor")) return;
      if (f._be?.uploading()) { toast("Файл байршиж дуустал түр хүлээнэ үү"); return; }
      const after = f._afterSave; f._afterSave = null;
      let savedLid = f.dataset.edit;
      if (f.dataset.edit) { await api(`/api/courses/${c.id}/lessons/${f.dataset.edit}`, { method: "PUT", body: lessonBody(f, lessons.find((x) => x.id === f.dataset.edit)) }); toast("Хичээл шинэчлэгдлээ ✓"); }
      else {
        const body = lessonBody(f), nl = await api(`/api/courses/${c.id}/lessons`, { method: "POST", body });
        toast("Хичээл нийтлэгдлээ ✓"); savedLid = nl.id;
        if (body.section) { lessons = [...lessons, nl]; await placeNew(nl.id, body.section); }
      }
      await reload();
      after?.(savedLid);
    } catch (err) { if (errBox) errBox.textContent = err.message; toast(err.message, true); }
  };
  const onEdInput = (e) => { const pe = e.target.closest?.(".post-editor"); if (pe) pe.dataset.dirty = "1"; }; // хадгалаагүй өөрчлөлт
  const evs = [["click", onClick], ["dblclick", onJrDblClick], ["change", onChange], ["submit", onSubmit], ["pointerdown", onPointerDown], ["keydown", onKeyDown], ["focusout", onFocusOut], ["input", onEdInput], ["dragstart", onDragStart], ["dragover", onDragOver], ["drop", onDrop], ["dragend", onDragEnd], ["touchstart", onTouchStart], ["touchmove", onTouchMove], ["touchend", onTouchUp], ["touchcancel", jrTouchEnd], ["mousedown", onJrMouseDown], ["contextmenu", onJrCtx], ["mouseover", onJrMouseOver]];
  evs.forEach(([n, f]) => main.addEventListener(n, f, n === "touchmove" ? { passive: false } : n === "touchstart" ? { passive: true } : undefined));
  // Хуулах/буулгах үйл явдал фокустай нүднээс document руу (зарим хөтөч body-д) очдог тул document дээр сонсоно.
  document.addEventListener("copy", onJrCopy); document.addEventListener("paste", onJrPaste);
  cleanup = () => { jrGone = true; jrUnloadOff(); evs.forEach(([n, f]) => main.removeEventListener(n, f)); onPointerUp(); document.removeEventListener("copy", onJrCopy); document.removeEventListener("paste", onJrPaste); jrColMenuClose(); };
  render();
}

/* Лог хүснэгт: эхлээд 20 мөр, доош гүйлгэхэд дараагийн 20-ыг нэмнэ (ачаалсан жагсаалтаас). */
// Хаагдсан (эсвэл оролдлого нь дууссан) шалгалтыг багш гараар дахин нээнэ: +1 оролдлого, хориг цуцлагдана.
async function reopenExam(b, after) {
  if (b.disabled) return; b.disabled = true;
  try {
    const r = await api(`/api/me/students/${b.dataset.reopenUser}/unblock`, { method: "POST", body: { lesson_id: b.dataset.reopenExam } });
    b.textContent = r.unblocked ? "✓ Нээгдлээ · +1 оролдлого" : "Хаагдсан оролдлого алга"; b.classList.add("done");
    if (r.unblocked) { toast("🔓 Шалгалт дахин нээгдлээ — суралцагчид мэдэгдэл очлоо"); after?.(); }
  } catch (e) { b.disabled = false; toast(e.message, true); }
}

function scrollRows(box, items, rowFn, step = 20) {
  const tb = box.querySelector("tbody"); if (!tb) return;
  let i = 0;
  const more = document.createElement("div"); more.className = "ev-more muted small"; box.appendChild(more);
  const next = () => {
    tb.insertAdjacentHTML("beforeend", items.slice(i, i + step).map(rowFn).join("")); i += step;
    more.textContent = i < items.length ? `${Math.min(i, items.length)} / ${items.length} · доош гүйлгэвэл цааш ачаална` : items.length > step ? `Бүгд · ${items.length}` : "";
    if (i < items.length && box.isConnected && box.scrollHeight <= box.clientHeight + 60) requestAnimationFrame(next);
  };
  new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting) && i < items.length) next(); }, { root: box, rootMargin: "160px" }).observe(more);
  more.addEventListener("click", () => i < items.length && next());
  next();
}

/* ---------- Ном, өгүүлэл: зарах, хамгаалах, лог ----------
   Файлыг багшийн хөтөч дээр хуудас бүрээр зураг болгож илгээнэ — эх PDF уншигчид огт очихгүй. */
const BOOK_EVENTS = { view: [ico("eye", 14), "Хуудсыг үзсэн"], preview: [ico("book", 14), "Үнэгүй хэсгийг уншсан"], read: [ico("check", 14), "Бүтнээр уншсан"], interest: ["♥", "Сонирхсон"], download: ["⬇", "Эх файлыг татсан"],
  paywall: ["🔒", "Төлбөрийн хананд хүрсэн"], purchase: ["💰", "Худалдаж авсан"], limit: ["⚠️", "Хэт хурдан татах гэсэн"] };
async function books() {
  let [list, evs] = await Promise.all([api("/api/me/books"), api("/api/me/book-events?limit=1000")]);
  const sum = (k) => list.reduce((a, b) => a + (b[k] || 0), 0);
  const cover = (b) => (b.cover_url || (b.pages ? `/api/books/${b.id}/cover?v=${encodeURIComponent(b.updated_at)}` : ""));
  const render = () => {
    main.innerHTML = `<div class="gp-list-head"><div><h1>Ном, өгүүлэл</h1><p class="muted">${list.length} ном · ${list.filter((b) => b.published).length} нийтлэгдсэн</p></div>
        <button class="btn btn-gold" id="bkNew">${ico("plus", 18)}Ном нэмэх</button></div>
      <div class="bk-stats">${[["Үзсэн", sum("views")], ["Үнэгүй хэсэг уншсан", sum("previews")], ["Бүтнээр уншсан", sum("reads")], ["Сонирхсон", sum("interest")], ["Зарагдсан", sum("sales")], ["Орлого", money(sum("revenue"))]]
        .map(([k, v]) => `<div class="card bk-stat"><small class="muted">${k}</small><b>${v}</b></div>`).join("")}</div>
      <div class="bk-manage">${list.map((b) => `<article class="card bk-row" data-bid="${esc(b.id)}">
          <span class="bc-cover">${cover(b) ? `<img src="${esc(cover(b))}" alt="" loading="lazy">` : ""}</span>
          <div class="grow"><strong>${esc(b.title)}</strong><small class="muted">${b.kind === "article" ? "Өгүүлэл" : "Ном"}${b.author ? " · " + esc(b.author) : ""} · ${b.pages ? b.pages + " хуудас" : "<b style='color:var(--coral)'>файл оруулаагүй</b>"}</small>
            <span class="find-tagrow"><span class="ftag ${b.price ? "ftag-paid" : "ftag-free"}">📖 ${b.price ? money(b.price) : "Үнэгүй"}</span>${b.download ? `<span class="ftag ftag-paid">⬇ ${b.download_price ? money(b.download_price) : "Үнэгүй"}</span>` : ""}<span class="ftag ${b.published ? "ftag-free" : ""}">${b.published ? "Нийтлэгдсэн" : "Ноорог"}</span>${b.price ? `<span class="ftag">Эхний ${b.preview_pages} хуудас үнэгүй</span>` : ""}</span>
            <small class="muted">${ico("eye", 13)} ${b.views} · ${ico("book", 13)} ${b.previews} · ${ico("check", 13)} ${b.reads} · ♥ ${b.interest} · 💰 ${b.sales} (${money(b.revenue)})</small></div>
          <div class="bk-acts"><button class="btn btn-glass btn-sm" data-edit>${ico("edit", 15)}Засах</button>${b.published ? `<a class="btn btn-glass btn-sm" href="/b/${esc(b.id)}" target="_blank" rel="noopener">${ico("eye", 15)}Харах</a>` : ""}<button class="btn btn-ghost btn-sm" data-log>Бүртгэл</button></div></article>`).join("") || `<div class="empty">Одоогоор ном алга.<br>PDF, Word (DOC, DOCX) файлаа оруулж борлуулж эхлээрэй.</div>`}</div>
      <section class="card"><div class="card-head"><h2>Үйлдлийн бүртгэл</h2><select id="bkLogFilter" aria-label="Номоор шүүх"><option value="">Бүх ном</option>${list.map((b) => `<option value="${esc(b.id)}">${esc(b.title)}</option>`).join("")}</select></div>
        <div class="bk-log" id="bkLog"></div></section>`;
    mountLog();
  };
  const title = (id) => list.find((b) => b.id === id)?.title || "";
  const logRow = (e) => `<tr class="ev-${esc(e.type)}">
      <td>${fmtDate(e.at)}</td><td>${esc(e.user_name || "Зочин")}</td><td>${(BOOK_EVENTS[e.type] || ["•", e.type]).join(" ")}${e.detail ? ` <small class="muted">${esc(e.detail)}</small>` : ""}</td><td>${esc(title(e.book_id))}</td></tr>`;
  const logHTML = (evs) => evs.length ? `<table class="tbl"><thead><tr><th>Цаг</th><th>Хэн</th><th>Үйлдэл</th><th>Ном</th></tr></thead><tbody></tbody></table>` : `<p class="muted small" style="margin:0">Одоогоор бүртгэл алга.</p>`;
  const mountLog = () => { const box = $("#bkLog"); if (box) { box.innerHTML = logHTML(evs); scrollRows(box, evs, logRow); } };
  const reload = async () => { list = await api("/api/me/books"); evs = await api("/api/me/book-events?limit=1000" + ($("#bkLogFilter")?.value ? "&book=" + $("#bkLogFilter").value : "")); render(); };

  const formHTML = (b = {}) => `<form class="form" id="bkForm">
      <div class="seg" role="radiogroup" aria-label="Төрөл"><label><input type="radio" name="kind" value="book" ${b.kind !== "article" ? "checked" : ""}><span>📕 Ном</span></label><label><input type="radio" name="kind" value="article" ${b.kind === "article" ? "checked" : ""}><span>${ico("doc", 15)}Өгүүлэл</span></label></div>
      <label>Нэр<input name="title" required maxlength="200" value="${esc(b.title || "")}"></label>
      <label>Зохиогч<input name="author" maxlength="120" value="${esc(b.author || me.display_name || "")}"></label>
      <label>Тайлбар<textarea name="description" rows="4" placeholder="Энэ номонд юу байгаа вэ?">${esc(b.description || "")}</textarea></label>
      <fieldset class="bk-sell"><legend>Худалдах хэлбэр</legend>
        <div class="kind-row"><label>📖 Онлайн унших эрхийн үнэ (₮, 0 = үнэгүй)<input name="price" type="number" min="0" step="500" value="${b.price ?? 0}"></label>
          <label>Үнэгүй үзүүлэх хуудас<input name="preview_pages" type="number" min="1" max="20" value="${b.preview_pages || 3}"></label></div>
        <label class="check"><input type="checkbox" name="download" ${b.download ? "checked" : ""}> ⬇ Татаж авах эрхээр бас зарах</label>
        <div class="bk-dl" ${b.download ? "" : "hidden"}><label>⬇ Татаж авах эрхийн үнэ (₮, 0 = үнэгүй)<input name="download_price" type="number" min="0" step="500" value="${b.download_price ?? 0}"></label>
          <p class="muted small" style="margin:0">Худалдаж авсан хүн номын эх файлыг (PDF) татаж авахаас гадна онлайнаар уншиж болно. Онлайн унших эрхтэй хүн зөрүүг л төлөөд энэ эрх рүү шилжинэ. ${b.file_url ? "✓ Татах файл бэлэн — доор шинэ файл оруулбал солигдоно." : "Татах файлаар доорх номын файл ашиглагдана."}</p></div></fieldset>
      <fieldset><legend>Номын файл</legend>
        <p class="muted small" style="margin:0 0 8px">PDF, Word (DOC, DOCX) эсвэл PowerPoint. Хуудас бүр зураг болж хамгаалагдана — эх файл зөвхөн «татаж авах эрх» худалдаж авсан хүнд очно.${b.pages ? ` Одоо: <b>${b.pages} хуудас</b>.` : ""}</p>
        <input type="file" name="file" accept=".pdf,.doc,.docx,.odt,.rtf,.ppt,.pptx">
        <div class="progress" hidden><i></i></div><p class="muted small bk-prog" aria-live="polite"></p></fieldset>
      <fieldset><legend>Нүүр зураг (заавал биш)</legend><input type="file" name="cover" accept="image/*"><small class="muted">Оруулахгүй бол эхний хуудас нүүр зураг болно.</small></fieldset>
      <label class="check"><input type="checkbox" name="published" ${b.published ? "checked" : ""}> Нийтлэх — профайл дээр харагдаж, худалдаанд гарна</label>
      <p class="form-error" role="alert"></p>
      <div class="hero-cta" style="margin:0;justify-content:space-between">${b.id ? `<button type="button" class="btn btn-ghost" data-del>Устгах</button>` : "<span></span>"}
        <span style="display:flex;gap:8px"><button type="button" class="btn btn-ghost" data-close>Болих</button><button class="btn btn-gold">Хадгалах</button></span></div></form>`;
  const openForm = (b) => {
    document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="bkModal"><div class="modal-card" style="width:min(640px,100%)"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button><h3 class="h3">${b ? "Ном засах" : "Ном нэмэх"}</h3>${formHTML(b || {})}</div></div>`);
    const modal = $("#bkModal"), f = $("#bkForm", modal);
    SG.openModal(modal);
    f.download.onchange = () => { $(".bk-dl", f).hidden = !f.download.checked; };
    const closeIt = () => { SG.closeModal(modal); setTimeout(() => modal.remove(), 300); };
    modal.addEventListener("click", (e) => { if (e.target === modal || e.target.closest("[data-close]")) { e.preventDefault(); closeIt(); } });
    $("[data-del]", f)?.addEventListener("click", async () => {
      const msg = b.sales ? `Энэ номыг ${b.sales} хүн худалдаж авсан байна. Устгавал тэд хандах эрхээ алдана!\nХуудасны зургууд, нүүр зураг хамт устна. Үнэхээр устгах уу?` : "Энэ номыг хуудасны зургуудтай нь хамт устгах уу?";
      if (!confirm(msg)) return;
      try { await api(`/api/me/books/${b.id}${b.sales ? "?force=1" : ""}`, { method: "DELETE" }); toast("Ном файлуудтайгаа хамт устгагдлаа"); closeIt(); reload(); } catch (e) { toast(e.message, true); }
    });
    f.onsubmit = async (e) => {
      e.preventDefault();
      const err = $(".form-error", f), btn = $("button.btn-gold", f); err.textContent = ""; btn.disabled = true;
      try {
        let coverURL = b?.cover_url || "";
        if (f.cover.files[0]) { const fd = new FormData(); fd.append("file", f.cover.files[0]); coverURL = (await api("/api/me/files?visibility=public", { method: "POST", body: fd })).path; }
        // Татаж авах эрх: эх файлыг (Word бол PDF болгож) хаалттай сан руу хуулна — хуудсыг ч түүнээс бэлтгэнэ.
        const dl = f.download.checked; let fileURL = b?.file_url || "", pre = null;
        if (dl && f.file.files[0]) { pre = await uploadOriginal(f.file.files[0], f); fileURL = pre.path; }
        if (dl && !fileURL) throw new Error("Татаж авах эрхээр зарахын тулд номын файлаа оруулна уу");
        const body = { kind: f.kind.value, title: f.title.value, author: f.author.value, description: f.description.value, price: +f.price.value || 0, preview_pages: +f.preview_pages.value || 3, cover_url: coverURL, published: false,
          download: dl, download_price: +f.download_price.value || 0, file_url: fileURL };
        const saved = b ? await api(`/api/me/books/${b.id}`, { method: "PUT", body: { ...body, published: b.pages ? f.published.checked : false } }) : await api("/api/me/books", { method: "POST", body });
        let pages = saved.pages || b?.pages || 0;
        if (f.file.files[0]) pages = await preparePages(saved.id, f.file.files[0], f, pre);
        if (f.published.checked && pages) await api(`/api/me/books/${saved.id}`, { method: "PUT", body: { ...body, published: true } });
        else if (f.published.checked) throw new Error("Нийтлэхийн тулд номын файлаа оруулна уу");
        toast("Хадгалагдлаа ✓"); closeIt(); reload();
      } catch (ex) { err.textContent = ex.message; } finally { btn.disabled = false; }
    };
  };
  // Файл → PDF → хуудас бүрийг JPEG болгож илгээнэ.
  // Файлыг хаалттай сан руу хуулна; Word/PowerPoint-ыг сервер PDF болгоно (ном: заавал PDF).
  const uploadOriginal = async (file, f) => {
    const bar = $(".progress", f), fill = $("i", bar), msg = $(".bk-prog", f);
    const say = (t, pct) => { msg.textContent = t; bar.hidden = pct == null; if (pct != null) fill.style.width = pct + "%"; };
    const word = !/\.pdf$/i.test(file.name);
    say(word ? "Word файлыг PDF болгож байна…" : "Татах файлыг байршуулж байна…", 10);
    const fd = new FormData(); fd.append("file", file);
    let info = await api(`/api/me/files?visibility=private${word ? "&convert=pdf" : ""}`, { method: "POST", body: fd });
    if (word && !/\.pdf$/i.test(info.path)) throw new Error("Сервер дээр LibreOffice суугаагүй тул Word файлыг хөрвүүлэх боломжгүй — PDF болгож оруулна уу");
    for (let i = 0; info.status === "processing" && i < 120; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      const lib = await api("/api/me/files"); info = lib.files.find((x) => x.path === info.path) || info;
    }
    if (info.status && info.status !== "ready") throw new Error("PDF болгож чадсангүй");
    library = null;
    return info;
  };
  const preparePages = async (bookId, file, f, pre) => {
    const bar = $(".progress", f), fill = $("i", bar), msg = $(".bk-prog", f);
    const say = (t, pct) => { msg.textContent = t; bar.hidden = pct == null; if (pct != null) fill.style.width = pct + "%"; };
    let src;
    if (/\.pdf$/i.test(file.name)) src = { data: new Uint8Array(await file.arrayBuffer()) };
    else src = { url: (pre || await uploadOriginal(file, f)).url }; // Word/PowerPoint: сервер PDF болгоно (LibreOffice)
    const pdf = await (await SG.pdfLib()).getDocument(src).promise, n = pdf.numPages;
    if (n > 3000) throw new Error("3000-аас олон хуудастай файл оруулах боломжгүй");
    let done = 0;
    const one = async (p) => {
      const page = await pdf.getPage(p), base = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: Math.min(3, 1400 / base.width) });
      const cv = document.createElement("canvas"); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      const ctx = cv.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.86));
      for (let t = 0; ; t++) {
        const res = await fetch(`/api/me/books/${bookId}/pages/${p}`, { method: "POST", headers: { Authorization: "Bearer " + Auth.token, "Content-Type": "image/jpeg" }, body: blob });
        if (res.ok) break;
        if (t >= 2) throw new Error((await res.json().catch(() => null))?.error || `${p}-р хуудсыг илгээж чадсангүй`);
      }
      page.cleanup(); done++; say(`Хуудас бэлтгэж байна: ${done}/${n}`, Math.round(done / n * 100));
    };
    let next = 1;
    await Promise.all([0, 1, 2].map(async () => { while (next <= n) await one(next++); }));
    await api(`/api/me/books/${bookId}/pages-done`, { method: "POST", body: { total: n } });
    say(`✓ ${n} хуудас хамгаалагдан бэлэн боллоо`, null);
    return n;
  };
  const onClick = (e) => {
    if (e.target.closest("#bkNew")) return openForm(null);
    const row = e.target.closest(".bk-row"), b = row && list.find((x) => x.id === row.dataset.bid);
    if (e.target.closest("[data-edit]") && b) return openForm(b);
    if (e.target.closest("[data-log]") && b) { $("#bkLogFilter").value = b.id; $("#bkLogFilter").dispatchEvent(new Event("change", { bubbles: true })); $("#bkLog").scrollIntoView({ behavior: "smooth" }); }
  };
  const onChange = async (e) => { if (e.target.id === "bkLogFilter") { evs = await api("/api/me/book-events?limit=1000" + (e.target.value ? "&book=" + e.target.value : "")); mountLog(); } };
  main.addEventListener("click", onClick); main.addEventListener("change", onChange);
  cleanup = () => { main.removeEventListener("click", onClick); main.removeEventListener("change", onChange); };
  render();
}

/* ---------- Файлын сан ---------- */
async function files() {
  const [lib, st, plans] = await Promise.all([loadLibrary(), api("/api/me/storage"), api("/api/storage/plans", { token: null })]);
  const perMB = Math.min(...plans.plans.map((p) => p.price_month / p.mb));
  const pct = st.unlimited ? 0 : Math.min(100, (st.used / st.quota) * 100);
  main.innerHTML = panel(`<div class="panel-head"><h2>Файлын сан</h2><span class="chip ${pct > 85 ? "chip-coral" : "chip-gold"}">${fmtSize(st.used)} / ${st.unlimited ? "хязгааргүй" : fmtSize(st.quota)}</span></div>
      <div class="meter"><i id="fMeter"></i></div>
      <p class="muted small">${st.base_plan ? `«${esc(st.base_plan)}» багцад ${esc(st.base_label)}` : `Үнэгүй ${plans.free_label}`}${st.plan_active ? ` + ${esc(String(st.plan_mb >= 1024 ? st.plan_mb / 1024 + "GB" : st.plan_mb + "MB"))} нэмэлт сан (${fmtDate(st.expires_at)} хүртэл)` : ""}.
      Зураг автоматаар <b>WebP</b> болж ${plans.max_image_side}px хүртэл багасна, видео <b>MP4</b> (бүх утсанд тоглоно), Word/PowerPoint <b>PDF (3D ном)</b> болно.</p>
      <div class="dropzone" id="drop" tabindex="0"><strong>${ico("upload", 18)} Файлаа энд чирж оруулах эсвэл дарж сонгох</strong><span class="muted small">Видео, PDF, Word, PowerPoint, зураг, аудио</span>
        <select id="vis" style="width:auto"><option value="private">🔒 Хаалттай (төлбөртэй хичээлд)</option><option value="public">🌐 Нээлттэй (профайл зураг г.м)</option></select>
        <input type="file" id="fileIn" multiple hidden></div>
      <div id="uploads" class="list" style="margin-top:12px"></div>`) +
    panel(`<div class="panel-head"><h2>Миний файлууд</h2><span class="muted small" id="fCount">${lib.files.length} файл</span></div>
      <div class="fl-bar">
        <div class="find-tags" id="fType" style="justify-content:flex-start">${FILE_TYPES.map(([k, t]) => `<button type="button" data-ft="${k}" aria-pressed="${k === fstate.type}">${t} <i>${lib.files.filter((f) => k === "all" || fileType(f) === k).length}</i></button>`).join("")}</div>
        <div class="fl-tools"><label class="rail-search">${ico("search", 16)}<input type="search" id="fSearch" placeholder="Файлын нэрээр хайх…" aria-label="Файл хайх" value="${esc(fstate.q)}"></label>
          <select id="fSort" aria-label="Эрэмбэлэх"><option value="new">Шинэ нь эхэнд</option><option value="old">Хуучин нь эхэнд</option><option value="big">Том нь эхэнд</option><option value="name">Нэрээр</option></select>
          <span class="fl-view" role="tablist"><button type="button" data-fv="tree" aria-pressed="${fstate.view === "tree"}" title="Модон бүтэц">🌳 Мод</button><button type="button" data-fv="grid" aria-pressed="${fstate.view === "grid"}" title="Карт">▦ Карт</button></span>
          <select id="fUse" aria-label="Ашиглалт"><option value="">Бүгд</option><option value="used">Хичээлд ашигласан</option><option value="unused">Ашиглаагүй</option></select></div></div>
      <div class="file-grid" id="fGrid"></div>`, 1) +
    panel(`<div class="panel-head"><h2>Багтаамж нэмэх</h2><span class="muted small">сарын төлбөр</span></div>
      <div class="plans">${plans.plans.map((p, i) => `<div class="plan ${i === 1 ? "sel" : ""}" data-mb="${p.mb}"><b>${esc(p.label)}</b><span>${money(p.price_month)}</span><small class="muted">/ сар</small></div>`).join("")}</div>
      <div class="form-row" style="margin-top:14px"><label>Хугацаа<select id="months">${plans.months.map((m) => `<option value="${m}">${m} сар</option>`).join("")}</select></label>
      <button class="btn btn-gold" id="buyPlan" style="align-self:end">Худалдаж авах · <span id="planTotal"></span></button></div>`, 2);
  requestAnimationFrame(() => ($("#fMeter").style.width = pct + "%"));
  $("#fSort").value = fstate.sort; $("#fUse").value = fstate.use;
  // Цэгцлэх: төрөл, хайлт, эрэмбэ, хичээлд ашигласан эсэх.
  const [usage, myBooks] = await Promise.all([api("/api/me/files/usage").catch(() => ({})), api("/api/me/books").catch(() => [])]);
  const drawFiles = () => {
    const q = fstate.q.toLowerCase();
    let fl = lib.files.filter((f) => (fstate.type === "all" || fileType(f) === fstate.type) && (!q || f.original_name.toLowerCase().includes(q)) &&
      (!fstate.use || (fstate.use === "used") === !!usage[f.path]?.length));
    const by = { new: (a, b) => new Date(b.mod_time) - new Date(a.mod_time), old: (a, b) => new Date(a.mod_time) - new Date(b.mod_time), big: (a, b) => b.size - a.size, name: (a, b) => a.original_name.localeCompare(b.original_name) };
    fl.sort(by[fstate.sort]);
    $("#fCount").textContent = `${fl.length} / ${lib.files.length} файл`;
    const grid = $("#fGrid"); grid.classList.toggle("as-tree", fstate.view === "tree");
    if (fstate.view === "tree") { grid.innerHTML = filesTree(fl, usage, q || fstate.type !== "all" ? [] : myBooks); return; }
    grid.innerHTML = fl.map((f) => fileCard(f, perMB, usage[f.path])).join("") || `<div class="empty" style="grid-column:1/-1">Тохирох файл алга</div>`;
    hydrateBooks($("#fGrid"));
  };
  drawFiles();
  $("#fType").onclick = (e) => { const b = e.target.closest("[data-ft]"); if (!b) return; fstate.type = b.dataset.ft; $$("#fType [data-ft]").forEach((x) => x.setAttribute("aria-pressed", x === b)); drawFiles(); };
  $("#fSearch").oninput = (e) => { fstate.q = e.target.value; drawFiles(); };
  $("#fSort").onchange = (e) => { fstate.sort = e.target.value; drawFiles(); };
  $("#fUse").onchange = (e) => { fstate.use = e.target.value; drawFiles(); };
  $$("[data-fv]").forEach((b) => (b.onclick = () => { fstate.view = b.dataset.fv; try { localStorage.setItem("sg_files_view", fstate.view); } catch {} $$("[data-fv]").forEach((x) => x.setAttribute("aria-pressed", x === b)); drawFiles(); }));

  // Багц сонгох
  const total = () => { const p = plans.plans.find((x) => x.mb == $(".plan.sel").dataset.mb); $("#planTotal").textContent = money(p.price_month * +$("#months").value); };
  $$(".plan").forEach((p) => (p.onclick = () => { $$(".plan").forEach((x) => x.classList.toggle("sel", x === p)); total(); }));
  $("#months").onchange = total; total();
  $("#buyPlan").onclick = async () => {
    try {
      const d = await api("/api/me/storage/purchase", { method: "POST", body: { mb: +$(".plan.sel").dataset.mb, months: +$("#months").value } });
      const p = plans.plans.find((x) => x.mb == $(".plan.sel").dataset.mb);
      window.SG.pay(d.order, d.payment, `Файлын сан · ${p?.label || ""} · ${$("#months").value} сар`, () => { toast("💾 Багтаамж нэмэгдлээ"); celebrate(); files(); }, { name: "Багтаамж" });
    } catch (e) { toast(e.message, true); }
  };

  // Upload
  const drop = $("#drop"), input = $("#fileIn");
  $("#vis").addEventListener("click", (e) => e.stopPropagation()); // сонгоход файл сонгох цонх нээгдэхгүй
  drop.onclick = () => input.click();
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add("over"); };
  drop.ondragleave = () => drop.classList.remove("over");
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove("over"); upload([...e.dataTransfer.files]); };
  input.onchange = () => upload([...input.files]);
  async function upload(list) {
    for (const file of list) {
      const row = document.createElement("div");
      row.className = "row"; row.innerHTML = `<div class="grow"><strong>${esc(file.name)}</strong><div class="progress"><i></i></div></div><span class="muted small">${fmtSize(file.size)}</span>`;
      $("#uploads").append(row);
      try {
        await new Promise((res, rej) => {
          const xhr = new XMLHttpRequest(), fd = new FormData();
          fd.append("file", file);
          xhr.open("POST", "/api/me/files?visibility=" + $("#vis").value);
          xhr.setRequestHeader("Authorization", "Bearer " + Auth.token);
          xhr.upload.onprogress = (e) => e.lengthComputable && ($("i", row).style.width = (e.loaded / e.total) * 100 + "%");
          xhr.onload = () => (xhr.status < 300 ? res() : rej(new Error(JSON.parse(xhr.responseText || "{}").error || "Алдаа")));
          xhr.onerror = () => rej(new Error("Сүлжээний алдаа"));
          xhr.send(fd);
        });
        $("i", row).style.width = "100%"; row.style.opacity = ".6";
      } catch (e) { row.querySelector(".grow").insertAdjacentHTML("beforeend", `<span class="form-error small">${esc(e.message)}</span>`); }
    }
    setTimeout(files, 600);
  }
  main.onclick = async (e) => {
    const del = e.target.closest("[data-del]"), cp = e.target.closest("[data-copy]");
    if (cp) { navigator.clipboard.writeText(cp.dataset.copy); toast("Зам хуулагдлаа — хичээлд холбоно уу"); }
    if (del && confirm("Устгах уу?")) { try { await api(`/api/me/files/${del.dataset.del}`, { method: "DELETE" }); toast("Устгагдлаа"); files(); } catch (x) { toast(x.message, true); } }
  };
  // Боловсруулж буй файл байвал үе үе шинэчилнэ.
  const t = lib.files.some((f) => f.status === "processing") ? setInterval(async () => {
    const l = await api("/api/me/files").catch(() => null);
    if (l && !l.files.some((f) => f.status === "processing")) { clearInterval(t); files(); }
  }, 5000) : null;
  cleanup = () => { clearInterval(t); main.onclick = null; };
}

const FILE_TYPES = [["all", "Бүгд"], ["video", ico("live", 15) + " Видео"], ["image", ico("image", 15) + " Зураг"], ["audio", ico("headphones", 15) + " Дуу"], ["doc", ico("doc", 15) + " Баримт"], ["other", "📦 Бусад"]];
const fstate = { type: "all", q: "", sort: "new", use: "", view: (() => { try { return localStorage.getItem("sg_files_view") || "tree"; } catch { return "tree"; } })() };
const FICON = { video: "🎬", image: "🖼", audio: "🎧", doc: "📄", other: "📦" };
const FGROUP = { video: "Видео", image: "Зураг", audio: "Дуу", doc: "Баримт", other: "Бусад" };
// Модон бүтцийн нэг файл: картын үйлдлүүдтэй ижил data-* тул main.onclick ажиллана.
const treeFile = (f) => `<li class="tf"><span class="tf-ico">${FICON[fileType(f)]}</span>
  <span class="tf-name" title="${esc(f.original_name)}">${esc(f.original_name)}</span>
  <span class="tf-meta">${fmtSize(f.size)} · ${f.visibility === "public" ? "🌐" : "🔒"}</span>
  <span class="tf-acts"><button class="icon-btn" data-copy="${esc(f.path)}" title="Зам хуулах">🔗</button>${f.status === "ready" ? `<a class="icon-btn" href="${esc(f.url)}" target="_blank" rel="noopener" title="Нээх">↗</a>` : ""}<button class="icon-btn" data-del="${esc(f.visibility)}/${encodeURIComponent(f.name)}" title="Устгах">🗑</button></span></li>`;
const treeNode = (icon, label, count, inner, open) => `<li class="tn"><details ${open ? "open" : ""}><summary><span class="tn-ico">${icon}</span><span class="tn-name">${esc(label)}</span><span class="tn-count">${count}</span></summary><ul>${inner}</ul></details></li>`;
// Файлын сангийн модон бүтэц: Сургалт → Бүлэг → Хичээл → Файл, Номууд, Ашиглаагүй файлууд (төрлөөр).
function filesTree(files, usage, books) {
  const courses = new Map();
  const used = new Set(), few = files.length <= 30; // цөөн бол бүгдийг дэлгэнэ
  for (const f of files) {
    for (const u of usage[f.path] || []) {
      if (!u.course_id) continue;
      used.add(f.path);
      let c = courses.get(u.course_id);
      if (!c) courses.set(u.course_id, (c = { title: u.course, sections: new Map() }));
      const sk = u.section || "";
      let sec = c.sections.get(sk);
      if (!sec) c.sections.set(sk, (sec = new Map()));
      let l = sec.get(u.lesson_id);
      if (!l) sec.set(u.lesson_id, (l = { title: u.lesson, pos: u.position || 0, files: [] }));
      if (!l.files.includes(f)) l.files.push(f);
    }
  }
  const lessonsHTML = (sec) => [...sec.values()].sort((a, b) => a.pos - b.pos)
    .map((l) => treeNode(ico("doc", 16), l.title, l.files.length, l.files.map(treeFile).join(""), few)).join("");
  const courseHTML = [...courses.values()].map((c) => {
    const n = [...c.sections.values()].reduce((k, s) => k + [...s.values()].reduce((m, l) => m + l.files.length, 0), 0);
    const inner = [...c.sections.entries()].map(([name, sec]) => name
      ? treeNode(ico("folder", 16), name, [...sec.values()].reduce((m, l) => m + l.files.length, 0), lessonsHTML(sec), true)
      : lessonsHTML(sec)).join("");
    return treeNode(ico("book", 16), c.title, n, inner, true);
  }).join("");
  const unused = files.filter((f) => !used.has(f.path));
  const byType = Object.keys(FGROUP).map((t) => [t, unused.filter((f) => fileType(f) === t)]).filter(([, fs]) => fs.length);
  const unusedHTML = byType.map(([t, fs]) => treeNode(FICON[t], FGROUP[t], fs.length, fs.map(treeFile).join(""), few)).join("");
  const bookHTML = books.map((b) => `<li class="tf"><span class="tf-ico">📗</span><span class="tf-name">${esc(b.title)}</span><span class="tf-meta">${b.pages} хуудас · 🔒 хамгаалагдсан</span><span class="tf-acts">${b.published ? `<a class="icon-btn" href="/b/${esc(b.id)}" target="_blank" rel="noopener" title="Харах">↗</a>` : ""}</span></li>`).join("");
  return `<ul class="ftree">${treeNode(ico("folder", 16), "Бүх файл", files.length, [
    courseHTML ? treeNode(ico("book", 16), "Сургалтууд", used.size, courseHTML, true) : "",
    books.length ? treeNode(ico("book", 16), "Номууд", books.length, bookHTML, false) : "",
    unused.length ? treeNode(ico("files", 16), "Ашиглаагүй файлууд", unused.length, unusedHTML, true) : "",
  ].join("") || `<li class="muted small">Файл алга</li>`, true)}</ul>`;
}
const fileType = (f) => { const t = f.content_type || "", e = f.name.slice(f.name.lastIndexOf(".")).toLowerCase();
  return t.startsWith("video/") ? "video" : t.startsWith("image/") ? "image" : t.startsWith("audio/") ? "audio" : [".pdf", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".odt", ".odp", ".rtf", ".txt", ".epub"].includes(e) ? "doc" : "other"; };
function fileCard(f, perMB, used) {
  const ext = f.name.slice(f.name.lastIndexOf(".")).toLowerCase();
  let thumb;
  if (f.status === "processing") thumb = `<span class="status-processing small">${ext === ".pdf" ? "PDF болгож" : "MP4 болгож"} байна…</span>`;
  else if (f.status === "failed") thumb = `<span class="form-error small">Хөрвүүлэлт амжилтгүй</span>`;
  else if (f.content_type.startsWith("image/")) thumb = `<img src="${esc(f.url)}" alt="" loading="lazy">`;
  else if (f.content_type.startsWith("video/")) thumb = `<video src="${esc(f.url)}#t=1" preload="metadata" muted></video>`;
  else if (ext === ".pdf") thumb = book3dHTML(f.url, f.original_name);
  else thumb = `<span style="font-size:2.4rem">📄</span>`;
  const cost = Math.max(1, Math.round((f.size / (1 << 20)) * perMB));
  return `<div class="file"><div class="file-thumb">${thumb}</div><div class="file-name">${esc(f.original_name)}</div>
    <span class="muted small">${fmtSize(f.size)} · ≈${money(cost)}/сар · ${f.visibility === "public" ? "🌐" : "🔒"} · ${fmtDate(f.mod_time)}</span>
    <span class="file-use ${used?.length ? "on" : ""}" title="${esc((used || []).map((u) => u.course + " › " + u.lesson).join("\n"))}">${used?.length ? `📌 ${esc(used[0].lesson)}${used.length > 1 ? ` +${used.length - 1}` : ""}` : "Ашиглаагүй"}</span>
    <div class="file-actions"><button class="btn btn-ghost btn-sm" data-copy="${esc(f.path)}" title="Хичээлд холбох зам">🔗</button>
    ${f.status === "ready" ? `<a class="btn btn-ghost btn-sm" href="${esc(f.url)}" target="_blank" rel="noopener">↗</a>` : ""}
    <button class="btn btn-danger btn-sm" data-del="${esc(f.visibility)}/${encodeURIComponent(f.name)}">🗑</button></div></div>`;
}

/* ---------- Цаг захиалга: багш календарьтаа сул цагаа тэмдэглэнэ (дарж нэмнэ, дахин дарж хасна) ---------- */
const SC = { kind: "slot", week: 0, dur: 60, mode: "online", price: 0, loc: "", weeks: 1 }; // таб солиход тохиргоо хадгалагдана
const LIVE = { courses: [] }; // шууд хичээл товлох цонхонд сургалтын жагсаалт
const SC_HINT = {
  slot: "Хүснэгтийн нүдийг дарж сул цаг нэмнэ; чирж хүрээ сонговол (ж: 10:00–14:00) олон цагийг нэг дор нэмнэ · «Давтах» сонголтоор улирал, жилээр долоо хоног бүр давтана · сул цагийг дахин дарж хасна · захиалсан цагийг дарж дэлгэрэнгүйг харна.",
  live: "Хүснэгтэд эхлэх цагаа дарна (чирвэл үргэлжлэх хугацааг сонгоно) — сэдэв, сургалт, үнэ, Meet холбоосоо оруулаад «Товлох» дарна · шууд хичээлийг дарж дэлгэрэнгүйг харна.",
};
const SC_FROM = 7, SC_TO = 22, SC_ROW = 22; // 07:00–22:00, 30 минут тутам нэг мөр
const scDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const scHM = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
function slotsPanel() {
  const live = SC.kind === "live";
  return `<div class="panel-head"><h2>${ico("cal", 20)}Хуваарь</h2>
      <span class="sc-meetst">${me.meet_connected ? `<span class="chip chip-teal">${ico("live", 13)} Google Meet холбогдсон</span><button type="button" class="link" id="meetOff">Салгах</button>`
        : `<button type="button" class="btn btn-ghost btn-sm" id="meetOn" title="Холбосноор Meet холбоос автоматаар үүснэ">${ico("live", 15)}Google Meet холбох</button>`}</span></div>
    <div class="sc-kind" role="group" aria-label="Юу тэмдэглэх вэ">
      <button type="button" data-sckind="slot" aria-pressed="${!live}">${ico("cal", 20)}<span><b>Сул цаг</b><small>Суралцагч профайлаас сонгож захиална</small></span></button>
      <button type="button" data-sckind="live" aria-pressed="${live}">${ico("live", 20)}<span><b>Шууд хичээл</b><small>Бүлгээр — сургалтын суралцагчид нэгдэнэ</small></span></button>
    </div>
    <div class="sc-tools sc-live-tools" data-for="live" ${live ? "" : "hidden"}><p class="muted small">Календарь дээр эхлэх цагаа дарахад товлох цонх нээгдэнэ.</p><button type="button" class="btn btn-gold btn-sm" id="liveNew">${ico("plus", 15)}Шууд хичээл товлох</button></div>
    <div class="sc-tools" data-for="slot" ${live ? "hidden" : ""}>
      <label>Үргэлжлэх<select id="scDur">${[[30, "30 мин"], [45, "45 мин"], [60, "1 цаг"], [90, "1.5 цаг"], [120, "2 цаг"]].map(([v, t]) => `<option value="${v}" ${v === SC.dur ? "selected" : ""}>${t}</option>`).join("")}</select></label>
      <div class="sc-seg" role="group" aria-label="Уулзах хэлбэр">${[["online", "Онлайн"], ["offline", "Биечлэн"]].map(([v, t]) => `<button type="button" data-scmode="${v}" aria-pressed="${SC.mode === v}">${t}</button>`).join("")}</div>
      <label>Үнэ (₮, 0 = үнэгүй)<input id="scPrice" type="number" min="0" step="1000" value="${SC.price}"></label>
      <label>Давтах<select id="scWeeks">${[[1, "Давтахгүй"], [13, "Улирал · 13 долоо хоног"], [52, "Жил · 52 долоо хоног"]].map(([v, t]) => `<option value="${v}" ${v === SC.weeks ? "selected" : ""}>${t}</option>`).join("")}</select></label>
      <label class="sc-loc" ${SC.mode === "offline" ? "" : "hidden"}>Уулзах газар<input id="scLoc" maxlength="120" value="${esc(SC.loc || me.location || "")}" placeholder="Номын сан, 2 давхар"></label>
    </div>
    ${me.meet_connected ? "" : `<p class="sc-warn">${ico("live", 15)}Google Meet холбогдоогүй тул холбоос автоматаар үүсэхгүй. «Шинэ Google Meet үүсгэх» товчоор уулзалт үүсгээд холбоосыг нь хуулбал энд автоматаар орж ирнэ (эсвэл дээрээс Google Meet-ээ холбоно уу).</p>`}
    <div class="sc-nav"><button type="button" class="icon-btn" data-wk="-1" aria-label="Өмнөх долоо хоног">${ico("chevron", 16)}</button><b id="scRange"></b><button type="button" class="icon-btn" data-wk="1" aria-label="Дараагийн долоо хоног">${ico("chevron", 16)}</button>
      <button type="button" class="btn btn-ghost btn-sm" data-wk="0">Энэ долоо хоног</button>
      <span class="sc-legend"><i class="free"></i>Сул <i class="held"></i>Төлбөр хүлээгдэж буй <i class="booked"></i>Захиалсан <i class="meet"></i>Шууд хичээл</span></div>
    <p class="muted small sc-hint">${SC_HINT[SC.kind]}</p>
    <div class="sc-wrap"><div class="sc-grid ${live ? "live" : ""}" id="scGrid"></div></div>`;
}
async function mountSlots(meetings) {
  const grid = $("#scGrid"); if (!grid) return;
  const rows = (SC_TO - SC_FROM) * 2;
  const mon = new Date(); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7) + SC.week * 7);
  const days = [...Array(7)].map((_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d; });
  $("#scRange").textContent = `${days[0].getMonth() + 1}/${days[0].getDate()} – ${days[6].getMonth() + 1}/${days[6].getDate()}`;
  let slots = [];
  try { slots = await api(`/api/me/slots?from=${scDay(mon)}&days=7`); } catch (e) { grid.innerHTML = `<p class="form-error">${esc(e.message)}</p>`; return; }
  const linked = new Set(slots.map((x) => x.meeting_id).filter(Boolean));
  const pos = (start, min) => { const m = (start.getHours() - SC_FROM) * 60 + start.getMinutes(); return `top:${m / 30 * SC_ROW}px;height:${Math.max(SC_ROW, min / 30 * SC_ROW) - 2}px`; };
  const today = scDay(new Date()), now = Date.now();
  grid.style.setProperty("--rows", rows); grid.style.setProperty("--row", SC_ROW + "px"); grid.style.setProperty("--hours", SC_TO - SC_FROM);
  grid.innerHTML = `<div class="sc-corner"></div>${days.map((d) => `<div class="sc-dh ${scDay(d) === today ? "today" : ""}"><b>${WEEKDAYS_SHORT[d.getDay()]}</b><span>${d.getMonth() + 1}/${d.getDate()}</span></div>`).join("")}
    <div class="sc-times">${[...Array(SC_TO - SC_FROM)].map((_, i) => `<span>${String(SC_FROM + i).padStart(2, "0")}:00</span>`).join("")}</div>
    ${days.map((d) => {
      const key = scDay(d), past = d.getTime() + 86400e3 <= now;
      const blocks = slots.filter((x) => scDay(new Date(x.starts_at)) === key).map((x) => {
        const st = new Date(x.starts_at), state = x.student_id ? "booked" : x.held ? "held" : "free", gone = st.getTime() < now;
        const what = `${x.mode === "offline" ? "Биечлэн" : "Онлайн"} · ${x.price ? money(x.price) : "Үнэгүй"}`;
        return `<button type="button" class="sc-slot ${state} ${gone ? "gone" : ""} ${x.duration_min < 60 ? "short" : ""}" data-slot="${esc(x.id)}" style="${pos(st, x.duration_min)}" title="${scHM(st)} · ${x.duration_min} мин · ${what}">
          <b>${scHM(st)}${x.series_id ? `<i class="sc-rep" title="Долоо хоног бүр давтагдана">${ico("repeat", 11)}</i>` : ""}</b><small>${state === "booked" ? esc(x.student_name || "Захиалсан") : state === "held" ? "Төлбөр хүлээгдэж байна" : what}</small></button>`;
      }).join("");
      const meets = meetings.filter((m) => !linked.has(m.id) && scDay(new Date(m.starts_at)) === key).map((m) => {
        const st = new Date(m.starts_at);
        return `<button type="button" class="sc-meet ${m.duration_min < 60 ? "short" : ""}" data-meet="${esc(m.id)}" style="${pos(st, m.duration_min)}" title="${esc(m.title)}"><b>${ico("live", 11)} ${scHM(st)}</b><small>${esc(m.title)}</small></button>`;
      }).join("");
      return `<div class="sc-col ${past ? "past" : ""}" data-day="${key}">${blocks}${meets}</div>`;
    }).join("")}`;
  grid.onclick = async (e) => {
    const mb = e.target.closest(".sc-meet");
    if (mb) return liveInfo(meetings.find((m) => m.id === mb.dataset.meet));
    const b = e.target.closest(".sc-slot");
    if (b) {
      const x = slots.find((y) => y.id === b.dataset.slot); if (!x) return;
      if (x.student_id) return slotInfo(x, meetings);
      if (x.held) return toast("Энэ цагийг суралцагч захиалж, төлбөрөө төлж байна — түр хүлээнэ үү");
      if (SC.kind === "live") return toast("Сул цагийг засахын тулд дээрээс «Сул цаг»-ыг сонгоно уу");
      if (x.series_id) return seriesAsk(x, meetings);
      try { await api(`/api/me/slots/${x.id}`, { method: "DELETE" }); toast("Сул цаг хасагдлаа"); mountSlots(meetings); } catch (err) { toast(err.message, true); }
      return;
    }
    if (mouseDrag) return; // хулганаар — pointerup дээр (нэг товшилт ч, чирсэн хүрээ ч) тэмдэглэгдсэн
    const col = e.target.closest(".sc-col"); if (!col || e.target.closest(".sc-meet")) return;
    const row = Math.floor((e.clientY - col.getBoundingClientRect().top) / SC_ROW);
    addRange(col, row, row);
  };
  // Хулганаар чирч хүрээ сонговол (жишээ нь 10:00–14:00) сонгосон үргэлжлэх хугацаагаар дараалсан сул цагууд нэг дор үүснэ.
  const rowTime = (col, row) => { const [Y, M, D] = col.dataset.day.split("-").map(Number); return new Date(Y, M - 1, D, SC_FROM, row * 30); };
  const addRange = async (col, a, b) => {
    const lo = Math.min(a, b), hi = Math.max(a, b), dur = SC.dur * 60e3, end = rowTime(col, hi + 1).getTime();
    if (SC.kind === "live") { // шууд хичээл: дарсан цаг (чирсэн бол үргэлжлэх хугацаа) бөглөгдсөн товлох цонх
      const st = rowTime(col, lo);
      if (st.getTime() < Date.now() + 5 * 60e3) return toast("Өнгөрсөн цагт товлох боломжгүй", true);
      return liveModal({ start: st, dur: lo === hi ? 60 : (hi - lo + 1) * 30 });
    }
    const busy = (t) => slots.some((x) => { const s0 = new Date(x.starts_at).getTime(); return t < s0 + x.duration_min * 60e3 && s0 < t + dur; });
    const first = rowTime(col, lo).getTime(), times = [first]; // нэг товшилт бол нэг цаг
    for (let t = first + dur; t + dur <= end; t += dur) times.push(t);
    const starts = times.filter((t) => t >= Date.now() + 5 * 60e3 && !busy(t)).map((t) => new Date(t));
    if (!starts.length) return toast(rowTime(col, lo).getTime() < Date.now() + 5 * 60e3 ? "Өнгөрсөн цагт тэмдэглэх боломжгүй" : "Энэ цаг аль хэдийн тэмдэглэгдсэн байна", true);
    try {
      const made = await api("/api/me/slots", { method: "POST", body: { starts: starts.map((d) => d.toISOString()), duration_min: SC.dur, mode: SC.mode, price: SC.price, location: SC.mode === "offline" ? SC.loc : "", weeks: SC.weeks } });
      if (SC.weeks > 1) { const last = new Date(Math.max(...made.map((x) => new Date(x.starts_at).getTime()))); toast(`${made.length} сул цаг · ${last.getFullYear()}/${last.getMonth() + 1}/${last.getDate()} хүртэл долоо хоног бүр`); }
      else if (made.length > 1) toast(`${made.length} сул цаг тэмдэглэгдлээ`);
      mountSlots(meetings);
    } catch (err) { toast(err.message, true); }
  };
  let drag = null, mouseDrag = false;
  const paint = () => {
    const lo = Math.min(drag.a, drag.b), hi = Math.max(drag.a, drag.b);
    drag.el.style.cssText = `top:${lo * SC_ROW}px;height:${(hi - lo + 1) * SC_ROW - 2}px`;
    drag.el.textContent = `${scHM(rowTime(drag.col, lo))}–${scHM(rowTime(drag.col, hi + 1))}`;
  };
  grid.onpointerdown = (e) => {
    mouseDrag = e.pointerType === "mouse";
    if (!mouseDrag || e.button !== 0 || e.target.closest(".sc-slot, .sc-meet")) return;
    const col = e.target.closest(".sc-col"); if (!col) return;
    const row = Math.floor((e.clientY - col.getBoundingClientRect().top) / SC_ROW);
    drag = { col, a: row, b: row, el: document.createElement("div") };
    drag.el.className = "sc-sel"; col.append(drag.el); paint();
    e.preventDefault();
  };
  grid.onpointermove = (e) => {
    if (!drag) return;
    drag.b = Math.max(0, Math.min(rows - 1, Math.floor((e.clientY - drag.col.getBoundingClientRect().top) / SC_ROW)));
    paint();
  };
  const finish = () => { if (!drag) return; const d = drag; drag = null; d.el.remove(); addRange(d.col, d.a, d.b); };
  grid.onpointerup = finish;
  grid.onpointerleave = () => { if (drag) { drag.el.remove(); drag = null; } };
}
// Meet холбоосыг гараар: meet.new шинэ уулзалт нээнэ → хаягийн мөрөөс хуулна → «Тавих» (санах ойгоос) → хадгална.
const pasteInto = async (input) => {
  try { const t = (await navigator.clipboard.readText()).trim(); if (t) { input.value = t; return; } } catch {}
  input.focus(); toast("⌘V / Ctrl+V дарж холбоосоо тавина уу");
};
// Шинэ Google Meet: meet.google.com/new шинэ цонхонд нээгдэж уулзалт үүснэ → багш тэнд холбоосыг хуулаад буцаж ирэхэд
// санах ойгоос автоматаар авч талбарт тавина (хөтөч өөр сайтын цонхны хаягийг уншуулдаггүй тул санах ойгоор).
const MEET_RE = /https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}/i;
function meetAuto(input, onGot) {
  window.open("https://meet.google.com/new", "_blank", "noopener");
  let done = false;
  const stop = () => { done = true; removeEventListener("focus", grab); document.removeEventListener("visibilitychange", grab); };
  async function grab() {
    if (done || document.visibilityState !== "visible") return;
    try {
      const m = (await navigator.clipboard.readText()).match(MEET_RE);
      if (m && m[0] !== input.value.trim()) { input.value = m[0]; stop(); onGot?.(m[0]); }
    } catch {} // зөвшөөрөлгүй бол гараар тавина
  }
  addEventListener("focus", grab); document.addEventListener("visibilitychange", grab);
  return stop;
}
function meetLinkModal({ title, sub = "", value = "", onSave }) {
  $("#mlModal")?.remove();
  document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="mlModal"><div class="modal-card ml-card"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>
    <span class="eyebrow">${ico("live", 13)} Уулзалтын холбоос</span><h3 class="h3">${esc(title)}</h3>${sub ? `<p class="muted small" style="margin:0">${esc(sub)}</p>` : ""}
    <button type="button" class="btn btn-gold btn-lg btn-block ml-big" data-new>${ico("live", 22)}Шинэ Google Meet үүсгэх</button>
    <p class="ml-wait" hidden><span class="loader"></span><span>Meet шинэ цонхонд нээгдлээ. Тэнд холбоосыг <b>хуулаад</b> (⧉ товч) энд буцаж ирэхэд автоматаар орж ирнэ.</span></p>
    <p class="ml-got" hidden></p>
    <div class="ml-or"><span>эсвэл холбоосоо гараар оруулна уу</span></div>
    <form class="ml-form" id="mlForm"><input name="url" inputmode="url" autocomplete="off" value="${esc(value)}" placeholder="https://meet.google.com/abc-defg-hij" required>
      <button type="button" class="btn btn-ghost" data-paste>Тавих</button><button class="btn btn-gold">Хадгалах</button></form>
    <p class="form-error" role="alert"></p><p class="muted small" style="margin:0">Zoom, Teams-ийн холбоос ч болно.</p></div></div>`);
  const md = $("#mlModal"), f = $("#mlForm", md), save = $("button.btn-gold", f);
  SG.openModal(md);
  let stop = null;
  const close = () => { stop?.(); SG.closeModal(md); setTimeout(() => md.remove(), 300); };
  md.addEventListener("click", (ev) => {
    if (ev.target === md || ev.target.closest("[data-close]")) { ev.preventDefault(); close(); }
    else if (ev.target.closest("[data-paste]")) pasteInto(f.url);
    else if (ev.target.closest("[data-new]")) {
      stop?.(); $(".ml-wait", md).hidden = false; $(".ml-got", md).hidden = true;
      stop = meetAuto(f.url, (u) => {
        $(".ml-wait", md).hidden = true;
        const got = $(".ml-got", md); got.hidden = false; got.innerHTML = `✓ Шинэ уулзалтын холбоос орж ирлээ: <b>${esc(u.replace("https://", ""))}</b>`;
        save.classList.add("ml-pulse"); save.focus();
      });
    }
  });
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    const btn = $("button.btn-gold", f); btn.disabled = true;
    try { await onSave(f.url.value.trim()); close(); } catch (err) { $(".form-error", md).textContent = err.message; btn.disabled = false; }
  };
}
const slotMeetSave = (x) => meetLinkModal({
  title: `${x.student_name || "Суралцагч"}-тай уулзалт`, sub: `${WEEKDAYS[new Date(x.starts_at).getDay()]}, ${new Date(x.starts_at).getMonth() + 1}/${new Date(x.starts_at).getDate()} · ${scHM(new Date(x.starts_at))} — холбоос суралцагчид мэдэгдлээр очно`,
  value: x.meet_url || "",
  onSave: async (u) => { await api(`/api/me/slots/${x.id}/meet`, { method: "PUT", body: { meet_url: u } }); toast("Холбоос хадгалагдаж, суралцагчид илгээгдлээ ✓"); live(); },
});

// Шууд хичээл товлох (календараас): цаг бөглөгдсөн; Google Meet холбосон бол холбоос автоматаар, үгүй бол «Шинэ Google
// Meet үүсгэх» → хуулсан холбоос автоматаар орж ирнэ.
function liveModal({ start, dur = 60 } = {}) {
  const st = start || (() => { const d = new Date(Date.now() + 3600e3); d.setMinutes(0, 0, 0); return d; })();
  const local = new Date(st - st.getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
  $("#lvModal")?.remove();
  document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="lvModal"><div class="modal-card lv-card"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>
    <span class="eyebrow">${ico("live", 13)} Шууд хичээл товлох</span><h3 class="h3">${WEEKDAYS[st.getDay()]}, ${st.getMonth() + 1}/${st.getDate()} · ${scHM(st)}</h3>
    <form class="form" id="meetForm">
      <label>Сэдэв<input name="title" required maxlength="200" placeholder="ЭЕШ давтлага — Логарифм"></label>
      <div class="form-row"><label>Эхлэх цаг<input name="start" type="datetime-local" value="${local}" required></label>
      <label>Үргэлжлэх (мин)<input name="dur" type="number" min="10" max="480" value="${dur}"></label></div>
      <label>Сургалт (элссэн суралцагчид харна)<select name="course"><option value="">— Ерөнхий —</option>${LIVE.courses.map((c) => `<option value="${c.id}" ${c.shared ? "data-shared" : ""}>${esc(c.title)}${c.shared ? ` · ${esc(c.org?.display_name || "байгууллага")}` : ""}</option>`).join("")}</select></label>
      <div class="form-row"><label>Үнэ (₮, 0 = үнэгүй)<input name="price" type="number" min="0" step="500" value="0"><small class="muted">Төлбөртэй бол зөвхөн худалдаж авсан хүн холбоосыг харна. Сонгосон сургалттай холбогдоно.</small></label>
        <label class="check" style="align-self:center"><input type="checkbox" name="members_free"> Сургалтад элссэн суралцагчдад үнэгүй</label></div>
      ${me.meet_connected ? `<p class="muted small" style="margin:0">${ico("live", 14)} Google Meet холбоос автоматаар үүснэ.</p>` : `<div class="ml-row"><label>Meet холбоос<input name="meet_url" inputmode="url" autocomplete="off" placeholder="https://meet.google.com/abc-defg-hij" required></label>
        <button type="button" class="btn btn-gold" data-new>${ico("live", 16)}Шинэ Google Meet үүсгэх</button><button type="button" class="btn btn-ghost" data-paste>Тавих</button></div>
        <p class="muted small ml-hint" style="margin:0">«Шинэ Google Meet үүсгэх» дарахад уулзалт үүснэ — тэнд холбоосыг хуулаад энд буцаж ирэхэд автоматаар орж ирнэ.</p>`}
      <p class="form-error" role="alert"></p>
      <div class="hero-cta" style="margin:0;justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Болих</button><button class="btn btn-gold">Товлох</button></div></form></div></div>`);
  const md = $("#lvModal"), f = $("#meetForm", md);
  SG.openModal(md); setTimeout(() => f.title.focus(), 60);
  // Байгууллагын сургалт: холбосон багш зөвхөн үнэгүй (элссэн суралцагчдад) шууд хичээл товлоно.
  f.course.onchange = () => {
    const sh = !!f.course.selectedOptions[0]?.hasAttribute("data-shared");
    f.price.disabled = f.members_free.disabled = sh;
    if (sh) { f.price.value = 0; f.members_free.checked = false; }
    $("small", f.price.parentElement).textContent = sh ? "Байгууллагын сургалт тул элссэн суралцагчдад үнэгүй. Төлбөртэй шууд хичээлийг байгууллага товлоно." : "Төлбөртэй бол зөвхөн худалдаж авсан хүн холбоосыг харна. Сонгосон сургалттай холбогдоно.";
  };
  let stop = null;
  const close = () => { stop?.(); SG.closeModal(md); setTimeout(() => md.remove(), 300); };
  md.addEventListener("click", (ev) => {
    if (ev.target === md || ev.target.closest("[data-close]")) { ev.preventDefault(); close(); }
    else if (ev.target.closest("[data-paste]")) pasteInto(f.meet_url);
    else if (ev.target.closest("[data-new]")) {
      $(".ml-hint", f).textContent = "Meet шинэ цонхонд нээгдлээ — тэнд холбоосыг хуулаад энд буцаж ирнэ үү…";
      stop = meetAuto(f.meet_url, (u) => { $(".ml-hint", f).innerHTML = `✓ Шинэ уулзалтын холбоос орж ирлээ: <b>${esc(u.replace("https://", ""))}</b> — «Товлох» дарна уу`; f.meet_url.classList.add("ml-ok"); });
    }
  });
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = $("button.btn-gold:not([data-new])", f); btn.disabled = true;
    try {
      await api("/api/me/meetings", { method: "POST", body: { title: f.title.value, starts_at: new Date(f.start.value).toISOString(), duration_min: +f.dur.value, course_id: f.course.value,
        price: +f.price.value || 0, members_free: f.members_free.checked, meet_url: f.meet_url?.value.trim() || "" } });
      toast("📹 Шууд хичээл товлогдлоо"); close(); live();
    } catch (err) { $(".form-error", f).textContent = err.message; btn.disabled = false; }
  };
}
// Шууд хичээлийн дэлгэрэнгүй (календараас): нээх, холбоос хуулах, үнэ засах.
function liveInfo(m) {
  if (!m) return;
  const st = new Date(m.starts_at), en = new Date(st.getTime() + m.duration_min * 6e4), course = LIVE.courses.find((c) => c.id === m.course_id);
  $("#liModal")?.remove();
  document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="liModal"><div class="modal-card"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>
    <span class="eyebrow">${ico("live", 13)} Шууд хичээл</span><h3 class="h3">${esc(m.title)}</h3>
    <p class="muted">${WEEKDAYS[st.getDay()]}, ${st.getMonth() + 1}/${st.getDate()} · ${scHM(st)}–${scHM(en)} · ${m.duration_min} мин</p>
    <p class="muted small" style="margin:0">${course ? `Сургалт: <b>${esc(course.title)}</b> · ` : ""}${m.price ? `${money(m.price)}${m.members_free ? " · элссэнд үнэгүй" : ""} · ${m.buyers || 0} худалдаж авсан` : "Үнэгүй"}</p>
    <div class="hero-cta" style="margin:14px 0 0;justify-content:flex-end">${m.course_id ? `<button type="button" class="btn btn-ghost" data-price>${ico("money", 15)}Үнэ засах</button>` : ""}
      ${m.meet_url ? `<button type="button" class="btn btn-ghost" data-copy>${ico("link", 15)}Холбоос хуулах</button><a class="btn btn-gold" href="${esc(m.meet_url)}" target="_blank" rel="noopener">${ico("live", 16)}Нээх</a>` : ""}</div></div></div>`);
  const md = $("#liModal");
  SG.openModal(md);
  const close = () => { SG.closeModal(md); setTimeout(() => md.remove(), 300); };
  md.addEventListener("click", async (ev) => {
    if (ev.target === md || ev.target.closest("[data-close]")) { ev.preventDefault(); close(); }
    else if (ev.target.closest("[data-copy]")) { try { await navigator.clipboard.writeText(m.meet_url); toast("Холбоос хуулагдлаа ✓"); } catch { toast(m.meet_url); } }
    else if (ev.target.closest("[data-price]")) { close(); meetPriceModal(m); }
  });
}
// Үнэ засах: аль хэдийн худалдаж авсан хүмүүсийн эрх хэвээр.
function meetPriceModal(m) {
  document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="mpModal"><div class="modal-card"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>
    <h3 class="h3">Шууд хичээлийн үнэ</h3><p class="muted small">${esc(m.title)} · ${fmtDate(m.starts_at)}</p>
    <form class="form" id="mpForm"><label>Үнэ (₮, 0 = үнэгүй)<input name="price" type="number" min="0" step="500" value="${m.price || 0}"></label>
      <label class="check"><input type="checkbox" name="members_free" ${m.members_free ? "checked" : ""}> Сургалтад элссэн суралцагчдад үнэгүй</label>
      <p class="muted small" style="margin:0">Аль хэдийн худалдаж авсан ${m.buyers || 0} хүний эрх хэвээр үлдэнэ.</p><p class="form-error" role="alert"></p>
      <div class="hero-cta" style="margin:0;justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Болих</button><button class="btn btn-gold">Хадгалах</button></div></form></div></div>`);
  const md = $("#mpModal"), f2 = $("#mpForm", md);
  SG.openModal(md);
  const close = () => { SG.closeModal(md); setTimeout(() => md.remove(), 300); };
  md.addEventListener("click", (ev) => { if (ev.target === md || ev.target.closest("[data-close]")) { ev.preventDefault(); close(); } });
  f2.onsubmit = async (ev) => {
    ev.preventDefault();
    try { await api(`/api/me/meetings/${m.id}`, { method: "PUT", body: { price: +f2.price.value || 0, members_free: f2.members_free.checked } }); toast("Үнэ хадгалагдлаа ✓"); close(); live(); }
    catch (err) { $(".form-error", f2).textContent = err.message; }
  };
}

// Захиалгууд: удахгүй болох бүх захиалга — нэг нэгээр, сонгосныг эсвэл бүгдийг нэг дор цуцална.
async function mountBookings() {
  const box = $("#abBox"); if (!box) return;
  let list = [];
  try { list = await api("/api/me/bookings"); } catch (e) { box.innerHTML = `<p class="form-error">${esc(e.message)}</p>`; return; }
  $("#abN").textContent = list.length || "";
  if (!list.length) { box.innerHTML = `<div class="empty">Одоогоор захиалга алга. Сул цагаа тэмдэглэвэл суралцагчид таны профайлаас захиална.</div>`; return; }
  box.innerHTML = `<div class="ab-tools"><label class="check"><input type="checkbox" id="abAll"> Бүгдийг сонгох</label>
      <button type="button" class="btn btn-ghost btn-sm" id="abSel" disabled>Сонгосныг цуцлах</button>
      <button type="button" class="btn btn-danger btn-sm" id="abEvery">Бүгдийг цуцлах (${list.length})</button></div>
    <ul class="ab-list">${list.map((x) => {
      const st = new Date(x.starts_at), en = new Date(st.getTime() + x.duration_min * 6e4);
      return `<li class="ab-row ${x.held ? "held" : ""}"><input type="checkbox" value="${esc(x.id)}" aria-label="Сонгох">
        <span class="ab-when"><b>${WEEKDAYS_SHORT[st.getDay()]} ${st.getMonth() + 1}/${st.getDate()} · ${scHM(st)}–${scHM(en)}</b><small>${x.mode === "offline" ? "Биечлэн · " + esc(x.location || "") : "Онлайн"} · ${x.price ? money(x.price) : "Үнэгүй"}</small></span>
        <span class="ab-who">${avatar({ username: x.student_name || "?", display_name: x.student_name || "?" }, "avatar-sm")}<span><b>${esc(x.student_name || "Суралцагч")}</b>${x.note ? `<small>«${esc(x.note)}»</small>` : ""}</span></span>
        <span class="ab-acts"><span class="chip ${x.held ? "chip-amber" : x.price ? "chip-teal" : ""}">${x.held ? "Төлбөр хүлээгдэж буй" : x.price ? "Төлсөн" : "Баталгаажсан"}</span>
          ${x.mode === "online" && !x.held ? (x.meet_url ? `<a class="btn btn-glass btn-sm" href="${esc(x.meet_url)}" target="_blank" rel="noopener">${ico("live", 14)}Нээх</a>` : `<button type="button" class="btn btn-gold btn-sm" data-meet="${esc(x.id)}">${ico("live", 14)}Холбоос нэмэх</button>`) : ""}</span>
        <button type="button" class="btn btn-ghost btn-sm" data-cancel-one="${esc(x.id)}">Цуцлах</button></li>`;
    }).join("")}</ul>`;
  const boxes = () => $$(".ab-row input", box), chosen = () => boxes().filter((c) => c.checked).map((c) => c.value);
  const sync = () => {
    const n = chosen().length, sel = $("#abSel"), all = $("#abAll");
    sel.disabled = !n; sel.textContent = n ? `Сонгосныг цуцлах (${n})` : "Сонгосныг цуцлах";
    all.checked = n === list.length; all.indeterminate = n > 0 && n < list.length;
  };
  const cancel = async (ids) => {
    if (!ids.length) return;
    const paid = list.filter((x) => ids.includes(x.id) && x.price && !x.held).length;
    if (!confirm(`${ids.length} захиалгыг цуцлах уу? Суралцагчдад мэдэгдэл очиж, эдгээр цаг календариас хасагдана.${paid ? `\n\nТөлбөртэй ${paid} захиалгын мөнгийг та буцаан олгоно.` : ""}`)) return;
    try { const r = await api("/api/me/slots/cancel", { method: "POST", body: { ids } }); toast(`${r.cancelled} захиалга цуцлагдлаа`); live(); } catch (e) { toast(e.message, true); }
  };
  box.onchange = (e) => { if (e.target.id === "abAll") boxes().forEach((c) => (c.checked = e.target.checked)); sync(); };
  box.onclick = (e) => {
    const one = e.target.closest("[data-cancel-one]"), mt = e.target.closest("[data-meet]");
    if (mt) slotMeetSave(list.find((x) => x.id === mt.dataset.meet));
    else if (one) cancel([one.dataset.cancelOne]);
    else if (e.target.id === "abSel") cancel(chosen());
    else if (e.target.id === "abEvery") cancel(list.map((x) => x.id));
  };
}
// Давтагддаг сул цаг: зөвхөн энэ эсвэл энэ цагаас хойших бүх давталт (захиалсан цагууд хэвээр).
function seriesAsk(x, meetings) {
  const st = new Date(x.starts_at);
  document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="scSeries"><div class="modal-card sc-series"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>
    <span class="eyebrow">${ico("repeat", 13)} Давтагдах цаг</span><h3 class="h3">${WEEKDAYS[st.getDay()]} гараг бүр ${scHM(st)}</h3>
    <p class="muted">${x.duration_min} мин · ${x.mode === "offline" ? "Биечлэн" : "Онлайн"} · ${x.price ? money(x.price) : "Үнэгүй"} · сонгосон: ${st.getMonth() + 1}/${st.getDate()}</p>
    <div class="sc-series-acts"><button type="button" class="btn btn-ghost" data-one>Зөвхөн энэ цагийг хасах</button>
      <button type="button" class="btn btn-danger" data-all>Энэ цагаас хойших бүх давталтыг хасах</button></div>
    <p class="muted small" style="margin:0">Захиалсан цагууд хэвээр үлдэнэ.</p></div></div>`);
  const md = $("#scSeries");
  SG.openModal(md);
  const close = () => { SG.closeModal(md); setTimeout(() => md.remove(), 300); };
  md.addEventListener("click", async (ev) => {
    if (ev.target === md || ev.target.closest("[data-close]")) { ev.preventDefault(); close(); return; }
    const all = ev.target.closest("[data-all]"); if (!all && !ev.target.closest("[data-one]")) return;
    try {
      const r = await api(`/api/me/slots/${x.id}${all ? "?series=1" : ""}`, { method: "DELETE" });
      toast(all ? `${r?.deleted || 0} давталт хасагдлаа` : "Сул цаг хасагдлаа"); close(); mountSlots(meetings);
    } catch (err) { toast(err.message, true); }
  });
}
function slotInfo(x, meetings) {
  const st = new Date(x.starts_at), en = new Date(st.getTime() + x.duration_min * 60e3);
  document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="scModal"><div class="modal-card"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>
    <span class="eyebrow">Захиалсан цаг</span><h3 class="h3">${WEEKDAYS[st.getDay()]}, ${st.getMonth() + 1}/${st.getDate()} · ${scHM(st)}–${scHM(en)}</h3>
    <div class="sc-who">${avatar({ username: x.student_name, display_name: x.student_name }, "avatar-sm")}<b>${esc(x.student_name || "Суралцагч")}</b></div>
    <p class="muted">${x.mode === "offline" ? `Биечлэн · ${esc(x.location)}` : "Онлайн · Google Meet"} · ${x.price ? money(x.price) + " · төлсөн" : "Үнэгүй"}</p>
    ${x.note ? `<blockquote class="sc-note">${esc(x.note)}</blockquote>` : ""}
    <div class="hero-cta" style="margin:0;justify-content:flex-end">${x.meet_url ? `<a class="btn btn-gold" href="${esc(x.meet_url)}" target="_blank" rel="noopener">${ico("live", 16)}Meet нээх</a>` : x.mode === "online" ? `<button type="button" class="btn btn-gold" data-meet-add>${ico("live", 16)}Meet холбоос нэмэх</button>` : ""}
      <button type="button" class="btn btn-danger" data-cancel>Цуцлах</button></div></div></div>`);
  const md = $("#scModal");
  SG.openModal(md);
  const close = () => { SG.closeModal(md); setTimeout(() => md.remove(), 300); };
  md.addEventListener("click", async (ev) => {
    if (ev.target === md || ev.target.closest("[data-close]")) { ev.preventDefault(); close(); return; }
    if (ev.target.closest("[data-meet-add]")) { close(); slotMeetSave(x); return; }
    if (!ev.target.closest("[data-cancel]")) return;
    if (!confirm(`${x.student_name || "Суралцагч"}-ийн захиалгыг цуцлах уу? Түүнд мэдэгдэл очно.${x.price ? "\n\nТөлсөн мөнгийг та буцаан олгоно." : ""}`)) return;
    try { await api(`/api/me/slots/${x.id}`, { method: "DELETE" }); toast("Захиалга цуцлагдлаа"); close(); live(); } catch (err) { toast(err.message, true); }
  });
}

/* ---------- Шууд хичээл (Google Meet) ---------- */
async function live() {
  const [meetings, list] = await Promise.all([api("/api/me/meetings"), api("/api/me/courses?shared=1")]);
  const fresh = await api("/api/me"); me = fresh; LIVE.courses = list;
  main.innerHTML = panel(slotsPanel(), 0, "sc-panel") +
    panel(`<div class="panel-head"><h2>${ico("users", 20)}Захиалгууд<i class="ab-n" id="abN"></i></h2><span class="muted small">Захиалгыг нэг бүрчлэн, сонгож эсвэл бүгдийг нь цуцалж болно</span></div><div id="abBox"><div class="pw-load"><span class="loader"></span></div></div>`, 1) +
    panel(`<h2>Удахгүй болох</h2><div class="meet-list" id="meetMine">${meetings.map((m) => `<div class="meet-item"><time>${fmtDate(m.starts_at)}</time><span style="flex:1">${esc(m.title)} · ${m.duration_min} мин
        ${m.title.startsWith("Цаг захиалга: ") && !m.course_id ? `<span class="chip chip-teal">${m.title.endsWith("биечлэн") ? "Биечлэн" : "Онлайн"}</span>`
          : m.price ? `<span class="chip chip-amber">${money(m.price)}${m.members_free ? " · элссэнд үнэгүй" : ""}</span> <span class="muted small">${m.buyers || 0} худалдаж авсан</span>` : `<span class="chip">Үнэгүй</span>`}</span>
        ${m.course_id ? `<button class="btn btn-ghost btn-sm" data-meet-price="${esc(m.id)}">${ico("money", 15)}Үнэ</button>` : ""}${m.meet_url ? `<a class="btn btn-glass btn-sm" href="${esc(m.meet_url)}" target="_blank" rel="noopener">${ico("live", 15)}Нээх</a>` : ""}</div>`).join("") || `<div class="empty">Товлосон хичээл алга</div>`}</div>`, 2);
  // Юу тэмдэглэх: сул цаг (захиалга) эсвэл шууд хичээл (бүлэг)
  $$("[data-sckind]").forEach((b) => b.addEventListener("click", () => {
    SC.kind = b.dataset.sckind;
    $$("[data-sckind]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    $$(".sc-tools[data-for]").forEach((t) => (t.hidden = t.dataset.for !== SC.kind));
    $("#scGrid").classList.toggle("live", SC.kind === "live");
    $(".sc-hint").textContent = SC_HINT[SC.kind];
  }));
  $("#liveNew").onclick = () => liveModal();
  // Сул цагийн тохиргоо
  const scLoc = $(".sc-loc");
  $("#scDur").onchange = (e) => { SC.dur = +e.target.value; };
  $("#scWeeks").onchange = (e) => { SC.weeks = +e.target.value || 1; };
  $("#scPrice").oninput = (e) => { SC.price = Math.max(0, Math.round(+e.target.value || 0)); };
  $("#scLoc").oninput = (e) => { SC.loc = e.target.value; };
  SC.loc = $("#scLoc").value;
  $$("[data-scmode]").forEach((b) => b.addEventListener("click", () => {
    SC.mode = b.dataset.scmode; $$("[data-scmode]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    scLoc.hidden = SC.mode !== "offline";
  }));
  $$("[data-wk]").forEach((b) => b.addEventListener("click", () => { SC.week = +b.dataset.wk === 0 ? 0 : SC.week + +b.dataset.wk; mountSlots(meetings); }));
  mountSlots(meetings); mountBookings();
  $("#meetOn")?.addEventListener("click", async () => { try { const d = await api("/api/me/meet/connect", { method: "POST" }); location.href = d.url; } catch (e) { toast(e.message, true); } });
  $("#meetOff")?.addEventListener("click", async () => { await api("/api/me/meet", { method: "DELETE" }); live(); });
  $("#meetMine")?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-meet-price]"); if (!b) return;
    const m = meetings.find((x) => x.id === b.dataset.meetPrice); if (m) meetPriceModal(m);
  });
}

/* ---------- Чат (inbox) ---------- */
async function chat(openId) {
  const convs = await api("/api/me/conversations");
  main.innerHTML = `<div class="inbox panel" style="padding:0">
    <div class="inbox-list" id="ibList">${convs.map(convItem).join("") || `<div class="empty" style="margin:14px">Одоогоор чат алга. Профайлаа түгээгээрэй!</div>`}</div>
    <div class="inbox-thread"><div class="chat-head" id="ibHead"><span class="muted">Яриа сонгоно уу</span></div>
      <div class="peer-strip" id="ibPeer" role="region" aria-label="Хамтын ажиллагааны рейтинг" hidden></div>
      <div class="chat-body"><ol class="chat-msgs" id="ibMsgs"></ol></div>
      <form class="chat-input" id="ibForm" hidden><button type="button" id="ibMeet" data-plus>📹 Google Meet үүсгээд илгээх</button></form></div></div>`;
  let cur = null, curGroup = false, curCourse = "", curTitle = "";
  const list = $("#ibList"), msgs = $("#ibMsgs"), form = $("#ibForm"), body = msgs.parentElement;
  const thread = new SG.ChatThread({ ol: msgs, body, form, token: () => SG.Auth.token, convId: () => cur, role: () => "teacher", group: () => curGroup, course: () => curCourse });
  // ⭐ Сургалтын бүлэг чат: хүүхдүүд бие биеэ хэрхэн үнэлснийг толгойн доор байнга (шилдэг 5, дундаж), мессежийн нэрийн хажууд «⭐ 82 · 5».
  const peerStrip = () => {
    const el = $("#ibPeer"), d = curCourse && SG.Peer?.peek(curCourse)?.data;
    if (!el) return;
    if (!d || d.role !== "teacher") { el.hidden = true; el.innerHTML = ""; return; }
    el.innerHTML = SG.peerStripHTML(d); el.hidden = false;
  };
  const peerSub = (cid) => { if (cid === curCourse) { thread.rerender(); peerStrip(); } };
  SG.Peer?.on(peerSub);
  $("#ibPeer").addEventListener("click", (e) => { const b = e.target.closest("[data-peer-more], [data-peer-uid]"); if (b && curCourse) SG.peerPanel(curCourse, { title: curTitle, opener: b, uid: b.dataset.peerUid || "" }); });
  $("#ibHead").addEventListener("click", (e) => { const b = e.target.closest("[data-peer-open]"); if (b && curCourse) SG.peerPanel(curCourse, { title: curTitle, opener: b }); });
  const open = async (id) => {
    cur = id;
    $$(".inbox-item", list).forEach((x) => x.classList.toggle("active", x.dataset.id === id));
    $(`.inbox-item[data-id="${id}"]`)?.classList.remove("unread");
    const d = await api(`/api/chat/${id}/messages`);
    curGroup = d.conversation.kind === "group";
    curCourse = curGroup && SG.Peer ? d.conversation.course_id || "" : ""; curTitle = d.conversation.visitor_name || "";
    $("#ibHead").innerHTML = `<strong>${esc(d.conversation.visitor_name)}</strong><span class="muted small">${curGroup ? "Бүлэг чат" : d.conversation.user_id ? "Бүртгэлтэй" : "Зочин"}</span>${curCourse ? `<button type="button" class="peer-open" data-peer-open aria-haspopup="dialog"><span aria-hidden="true">⭐</span><span class="peer-open-t">Үнэлгээ</span></button>` : ""}`;
    peerStrip();
    form.hidden = false; thread.set(d); form.body.focus();
    if (curCourse) SG.Peer.get(curCourse, true).catch(() => {}); // нээх бүрт шинэчилнэ
    history.replaceState(null, "", "#chat=" + id);
  };
  list.onclick = (e) => { const it = e.target.closest(".inbox-item"); if (it) open(it.dataset.id); };
  form.addEventListener("click", async (e) => {
    if (!e.target.closest("#ibMeet") || !cur) return;
    try { const d = await api(`/api/chat/${cur}/meet`, { method: "POST" }); append(d.message); toast("📹 Meet холбоос илгээгдлээ"); }
    catch (x) { toast(x.message, true); if (x.status === 428) location.hash = "live"; }
  });
  const append = (m) => thread.append(m);
  const handler = async (d) => {
    if (SG.THREAD_EVENTS.includes(d.type)) { thread.event(d); return; }
    if (d.type !== "message") return;
    const m = d.message;
    if (m.conversation_id === cur) append(m);
    let it = $(`.inbox-item[data-id="${m.conversation_id}"]`);
    if (!it) { const fresh = await api("/api/me/conversations"); list.innerHTML = fresh.map(convItem).join(""); it = $(`.inbox-item[data-id="${m.conversation_id}"]`); }
    if (it) { $("small", it).textContent = m.body; list.prepend(it); if (m.conversation_id !== cur) it.classList.add("unread"); it.animate([{ background: "rgba(31,60,143,.18)" }, { background: "transparent" }], { duration: 1200 }); }
  };
  Live.on(handler);
  cleanup = () => { Live.handlers.delete(handler); SG.Peer?.off(peerSub); };
  if (openId) open(openId);
}

/* ---------- Профайл ---------- */
/* ---------- Суралцагчид: хэн элссэн, юу авсан, шууд чат ---------- */
const rosterURL = (id, q = "") => `/api/me/courses/${id}/students?limit=100${q ? "&q=" + encodeURIComponent(q) : ""}`;
// Сургалтын суралцагчдын цонхонд нэрээр хайх (сервер талд — олон мянган суралцагчтай үед).
let rosterFindT = 0;
document.addEventListener("input", (e) => {
  const inp = e.target.closest?.(".gp-roster-q"); if (!inp) return;
  clearTimeout(rosterFindT);
  rosterFindT = setTimeout(async () => {
    const cid = (location.hash.match(/course=([^&]+)/) || [])[1] || inp.closest("[data-course-id]")?.dataset.courseId;
    const box = inp.closest(".modal-card")?.querySelector(".gp-roster-items"); if (!box || !cid) return;
    try { const { items } = await apiList(rosterURL(cid, inp.value.trim())); box.innerHTML = items.map(studentRow).join("") || `<p class="muted small" style="margin:0">Илэрц алга</p>`; } catch {}
  }, 300);
});
const studentRow = (r) => {
  const total = r.courses.length, lessons = r.courses.reduce((n, c) => n + c.lessons.length, 0);
  const since = r.courses.map((c) => c.enrolled_at).filter(Boolean).sort()[0];
  return `<div class="item student" data-uid="${esc(r.user.id)}" data-conv="${esc(r.conv_id || "")}">${avatar(r.user, "avatar-sm")}
    <span class="grow"><strong>${esc(r.user.display_name)}</strong><small>${r.courses.map((c) => `${esc(c.course_title)}: ${c.enrolled ? "элссэн" : ""}${c.enrolled && c.lessons.length ? ", " : ""}${c.lessons.length ? c.lessons.length + " хичээл авсан" : ""}`).join(" · ")}${since ? " · " + fmtDay(since) : ""}</small></span>
    ${total > 1 ? `<span class="chip">${total} сургалт</span>` : ""}${lessons ? `<span class="chip chip-gold">${lessons} хичээл</span>` : ""}
    <button class="btn btn-gold btn-sm" data-chat-student>${ico("chat", 16)}Чат</button></div>`;
};
// Хяналтын самбарын нарийн баганад: зураг, нэр, товч мэдээлэл, чатын товч (дарахад дэлгэрэнгүй).
const studentMini = (r) => {
  const lessons = r.courses.reduce((n, c) => n + c.lessons.length, 0);
  return `<div class="anx-person student" data-uid="${esc(r.user.id)}" data-conv="${esc(r.conv_id || "")}" data-an-detail="${esc(r.user.id)}" role="button" tabindex="0">${avatar(r.user, "avatar-sm")}
    <span class="grow"><strong>${esc(r.user.display_name)}</strong><small>${r.courses.length} сургалт${lessons ? ` · ${lessons} хичээл авсан` : ""}</small></span>
    <button class="icon-btn" data-chat-student title="Чатлах" aria-label="${esc(r.user.display_name)}-тэй чатлах">${ico("chat", 17)}</button></div>`;
};
// Суралцагчтай чат: өмнө нь яриа байвал нээнэ, үгүй бол шинээр эхлүүлнэ.
async function chatWithStudent(el) {
  const b = el.querySelector("[data-chat-student]"); if (b) b.disabled = true;
  try {
    let id = el.dataset.conv;
    if (!id) { const d = await api(`/api/me/students/${el.dataset.uid}/chat`, { method: "POST" }); id = d.conversation.id; el.dataset.conv = id; Live.reconnect?.(); }
    window.openRailChat?.(id);
  } catch (e) { toast(e.message, true); } finally { if (b) b.disabled = false; }
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-chat-student]"); if (b) chatWithStudent(b.closest(".student")); });

// 8 хэмжүүрийн radar (analytics.go dimScores): суралцагч бүр ба анги бүхэлдээ. −1 = өгөгдөлгүй («—», 0-д зурна).
// Суралцахуйн оролцооны хүрээ: зан үйлийн (идэвх, анхаарал), танин мэдэхүйн (ойлголт, хэрэглээ), метатанин
// мэдэхүйн (өөрийн зохицуулалт, эргэцүүлэл), нийгмийн (хамтын ажиллагаа) оролцоо ба суралцахуйн үр дүн.
const DIM_LABELS = ["Идэвх", "Анхаарал", "Ойлголт", "Хэрэглээ", "Үр дүн", "Өөрийн зохицуулалт", "Эргэцүүлэл", "Хамтын ажиллагаа"];
const DIM_HINTS = [
  "идэвхтэй суралцсан хугацааны хувь ба суралцсан өдрийн тоо",
  "хичээлийн үеийн төвлөрөл (60%) ба видеог хэр бүрэн үзсэн (40%)",
  "зөв хариултын хувь, эхний оролдлогоор зөв хариулсан нь; таамаглан хариулбал хасна",
  "даалгаврын үнэлгээ (70%) ба нээсэн даалгавраа гүйцэтгэж илгээсэн хувь (30%)",
  "шалгалтын хамгийн сайн гүйцэтгэл (60%) ба хичээл дуусгалт (40%)",
  "мартах муруйн дагуу давтсан (50%), тогтмол суралцсан (30%), даалгавраа хугацаандаа илгээсэн (20%)",
  "«Юу сурсан бэ?» эргэцүүллийг хэр тогтмол, дэлгэрэнгүй бичсэн",
  "оролцоо, хувь нэмэр, харилцаа, найзуудын үнэлгээ, үнэлэгчийн хариуцлага — 5 талын нэгдсэн оноо",
];
// Хураангуй самбарын 2 гол үзүүлэлтийн тайлбар — analytics.go-ийн attentionScore(), learnScore() тооцоололтой яг таарна.
// Анхаарлын индекс нь суралцах үйл явц (төвлөрөл + видео үзэлт), Суралцахуйн оноо нь үр дүн ба зуршлыг хэмжинэ.
const KPI_INFO = {
  attention: ["Төвлөрөл 60% + видео үзэлт 40% — ангийн дундаж",
    "Хоёр бүрэлдэхүүнийг жигнэж тооцно: <b>① Төвлөрөл (60%)</b> — хичээлийн цонх нээлттэй байсан хугацааны хэдэн хувьд нь идэвхтэй байсан; өөр таб, цонх руу шилжсэн болон 2 минутаас удаан хөдөлгөөнгүй байсан хугацаа орохгүй, таб сольсон, хуулах гэсэн зэрэг зөрчил олон бол 30 хүртэл оноо хасна. <b>② Видео үзэлт (40%)</b> — эхлүүлсэн видеоны дунджаар хэдэн хувийг үзсэн. Видео үзээгүй суралцагчид зөвхөн төвлөрлөөр тооцно. Камер, микрофон ашигладаггүй.<br><b>70–100</b> сайн · <b>40–69</b> дунд · <b>0–39</b> анхаарах"],
  learn: ["Ойлголт, эргэцүүлэл, тогтмол байдлын нэгдсэн оноо",
    "Суралцахуйн үр дүн ба зуршлыг нэгтгэсэн үзүүлэлт. Гурван бүрэлдэхүүний дундаж: ① хичээлийн асуултад зөв хариулсан хувь; ② үзсэн хичээлийн хэдэн хувьд «Юу сурсан бэ?» эргэцүүлэл бичсэн; ③ дараалан суралцсан өдөр (5 өдөр = 100). Видео үзэлт Анхаарлын индекст орно. Өгөгдөлгүй бүрэлдэхүүнийг тооцохгүй. 1.5 секундээс хурдан, таамаглан хариулсан асуулт олон бол 25 хүртэл оноо хасна. Аль бүрэлдэхүүн сул байгааг доорх «Суралцахуйн 8 хэмжүүр»-ээс харна уу.<br><b>70–100</b> сайн · <b>40–69</b> дунд · <b>0–39</b> анхаарах"],
};
// Сул (40-өөс доош) хэмжүүрт багшид өгөх сургалтын арга зүйн зөвлөмж (төлөвшүүлэх үнэлгээний зарчмаар).
const DIM_TIPS = [
  "Богино, тогтмол суралцах хуваарь санал болгож, суралцаагүй хүмүүст сануулга илгээгээрэй.",
  "Видео, текстийг 5–7 минутын хэсгүүдэд хувааж, дунд нь асуулт оруулаарай; видеоны эхэнд зорилгыг нь хэлбэл бүрэн үзэх нь нэмэгдэнэ.",
  "Олон хүн алдсан асуултын агуулгыг өөр жишээгээр дахин тайлбарлаж, дасгал нэмээрэй.",
  "Бодит нөхцөлд хэрэглэх даалгавар (кейс, төсөл) өгч, үнэлгээний шалгуурыг рубрикээр урьдчилан тодорхой болгоорой; илгээгээгүй хүмүүст сануулаарай.",
  "Шалгалтын өмнө ижил төрлийн сорил өгч, алдаан дээр эргэх холбоо өгөөрэй; дуусгаагүй хичээлүүдээ үргэлжлүүлэхийг сануулаарай.",
  "Суралцах зорилго, хуваариа өөрөө тавихыг дэмжиж, давтлагын сануулгыг идэвхжүүлж, даалгаврын хугацааг урьдчилан сануулаарай.",
  "«Юуг шинээр ойлгосон бэ? Юу тодорхойгүй хэвээр байна вэ?» гэх мэт чиглүүлэх асуулт өгөөрэй.",
  "Хос, багийн даалгавар өгч, самбар дээр хамтран ажиллах үүрэг хуваарилаарай.",
];
function radarSVG(series) {
  const cx = 200, cy = 150, R = 100, n = DIM_LABELS.length, P = (i, r) => [cx + Math.sin((i / n) * Math.PI * 2) * r, cy - Math.cos((i / n) * Math.PI * 2) * r];
  const pts = (f) => Array.from({ length: n }, (_, i) => P(i, f(i)).map((v) => v.toFixed(1)).join(",")).join(" ");
  const main = series[0]?.vals || [];
  let s = `<svg class="radar" viewBox="-50 0 500 300" role="img" aria-label="${esc(DIM_LABELS.map((l, i) => `${l} ${main[i] >= 0 ? main[i] : "—"}`).join(", "))}">`;
  [0.25, 0.5, 0.75, 1].forEach((k) => { s += `<polygon class="rd-grid" points="${pts(() => R * k)}"/>`; });
  for (let i = 0; i < n; i++) { const [x, y] = P(i, R); s += `<line class="rd-axis" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }
  series.slice().reverse().forEach((se) => {
    s += `<polygon class="rd-poly" points="${pts((i) => (R * Math.max(0, se.vals[i] ?? -1)) / 100)}" style="fill:${se.fill};stroke:${se.stroke}" ${se.dash ? 'stroke-dasharray="5 4"' : ""}/>`;
    if (!se.dash) se.vals.forEach((v, i) => { if (v >= 0) { const [x, y] = P(i, (R * v) / 100); s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" style="fill:${se.stroke}"/>`; } });
  });
  for (let i = 0; i < n; i++) {
    const [x, y] = P(i, R + 24), anchor = Math.abs(x - cx) < 8 ? "middle" : x > cx ? "start" : "end", v = main[i];
    s += `<text class="rd-l" x="${x.toFixed(1)}" y="${(y - 2).toFixed(1)}" text-anchor="${anchor}">${DIM_LABELS[i]}</text><text class="rd-v${v >= 0 ? "" : " na"}" x="${x.toFixed(1)}" y="${(y + 12).toFixed(1)}" text-anchor="${anchor}">${v >= 0 ? v : "—"}</text>`;
  }
  return s + "</svg>";
}
// Хэмжүүрийн хэсэг: radar + тал бүрийн мөр (утга, тайлбар). cmp — харьцуулах ангийн дундаж (тасархай).
function dimsBlock(dims, cmp, title) {
  if (!dims || !dims.some((v) => v >= 0)) return "";
  const series = [{ vals: dims, fill: "rgba(20,184,166,.22)", stroke: "#0d9488" }];
  if (cmp && cmp.some((v) => v >= 0)) series.push({ vals: cmp, fill: "rgba(31,60,143,.06)", stroke: "#1f3c8f", dash: true });
  return `<div class="dims"><div class="dims-chart">${radarSVG(series)}${series[1] ? `<div class="an-legend dims-legend"><span><i style="background:#0d9488"></i>${esc(title || "Суралцагч")}</span><span><i style="background:#1f3c8f"></i>Ангийн дундаж</span></div>` : ""}</div>
    <ul class="dims-list">${DIM_LABELS.map((l, i) => { const v = dims[i], c = cmp?.[i]; return `<li${v >= 0 ? "" : ` title="Энэ хэмжүүрт өгөгдөл хараахан алга"`}><span><b>${l}</b><small>${DIM_HINTS[i]}</small></span><span class="dims-bar"><i style="width:${Math.max(0, v)}%;background:${v >= 70 ? "var(--teal)" : v >= 40 ? "var(--accent)" : "#e5484d"}"></i>${c >= 0 && series[1] ? `<em style="left:${c}%" title="Ангийн дундаж ${c}"></em>` : ""}</span><b class="dims-v">${v >= 0 ? v : "—"}</b></li>`; }).join("")}</ul>
    <p class="dims-scale"><span><i style="background:var(--teal)"></i>70–100 сайн</span><span><i style="background:var(--accent)"></i>40–69 дунд</span><span><i style="background:#e5484d"></i>0–39 анхаарах</span><span>— өгөгдөл алга</span></p>
    ${dimTips(dims)}</div>`;
}
// Хамгийн сул 2 хэмжүүр (40-өөс доош) — багш юунд анхаарч, юу хийж болохыг санал болгоно.
function dimTips(dims) {
  const weak = dims.map((v, i) => [v, i]).filter(([v]) => v >= 0 && v < 40).sort((a, b) => a[0] - b[0]).slice(0, 2);
  if (!weak.length) return "";
  return `<div class="dims-tips"><b>Анхаарах хэмжүүр — арга зүйн зөвлөмж</b><ul>${weak.map(([v, i]) => `<li><strong>${DIM_LABELS[i]} (${v})</strong> — ${esc(DIM_TIPS[i])}</li>`).join("")}</ul></div>`;
}
/* ---- Хамтын ажиллагааны 5 талт хэмжилт (collab.go, CONTRACT §5.2): багшид — нарийвчилсан карт, ангийн түвшний тархалт ----
   Хэмжилтийн хариу (measure) өөрийн labels-тай ирдэг; аналитикийн хариунд байхгүй тул энд ижил нэрс. */
const CB_LBL = {
  parts: { part: "Оролцоо", contrib: "Хувь нэмэр", interact: "Харилцаа ба харилцан дэмжлэг", peer: "Найзуудын үнэлгээ", rater: "Үнэлэгчийн хариуцлага" },
  items: { sessions: "Ангийн самбарын хичээлд оролцсон", engaged: "Самбар дээр идэвхтэй байсан хугацаа (сек)", days: "Хамтран ажилласан өдөр", ops: "Самбарын засвар", feedback: "Найзын даалгаварт өгсөн үнэлгээ, сэтгэгдэл", talk: "Бичсэн, ярьсан нь", replies: "Найздаа хариулсан", uptake: "Хариу өгсөн найзууд", coverage: "Үнэлсэн найзууд", spread: "Өгсөн үнэлгээний ялгаа" },
  levels: { lead: "Тэргүүлэгч", active: "Идэвхтэй", growing: "Хөгжиж буй", attention: "Анхаарах", none: "Өгөгдөл хангалтгүй" },
  flags: { mutual_high: "Харилцан өндөр үнэлгээ", uniform_rater: "Бүгдэд ижил оноо өгдөг", few_raters: "Үнэлэгч цөөн", winsorized: "Захын үнэлгээг тайрсан", provisional: "Урьдчилсан (7 хоногоос бага)" },
};
const CB_LEVELS = ["lead", "active", "growing", "attention", "none"];
const cbConf = (n) => (n >= 70 ? "Найдвартай" : n >= 40 ? "Дунд" : "Урьдчилсан");
const cbColor = (v) => (v >= 70 ? "var(--teal)" : v >= 40 ? "var(--accent)" : "#e5484d");
const cbNum = (v) => String(Math.round((+v || 0) * 10) / 10);
const cbSec = (s) => (s < 60 ? Math.round(s) + " сек" : s < 3600 ? Math.round(s / 60) + " мин" : Math.floor(s / 3600) + " ц" + (Math.round((s % 3600) / 60) ? " " + Math.round((s % 3600) / 60) + " мин" : ""));
// Үзүүлэлтийн түүхий тоо: «3/4 хичээл» г.м. (v — хүртвэр, of — хуваарь/зорилт).
const CB_UNIT = { sessions: "хичээл", days: "өдөр", ops: "засвар", feedback: "үнэлгээ", replies: "хариулт", uptake: "найз", coverage: "найз" };
// days, replies: of = долоо хоногийн тоо (зорилт — долоо хоногт 1) → «3 өдөр / 4 долоо хоног» («3/4 өдөр» биш).
const cbItemVal = (it) => it.id === "engaged" ? `${cbSec(+it.v || 0)} / ${cbSec(+it.of || 0)}` : it.id === "spread" ? `SD ${cbNum(it.v)} / ${cbNum(it.of)}`
  : it.id === "days" || it.id === "replies" ? `${cbNum(it.v)} ${CB_UNIT[it.id]} / ${cbNum(it.of)} долоо хоног`
  : `${cbNum(it.v)}/${cbNum(it.of)}${CB_UNIT[it.id] ? " " + CB_UNIT[it.id] : ""}`;
const cbBar = (v) => `<span class="cb-bar"><i style="width:${Math.max(0, Math.min(100, v))}%;background:${cbColor(v)}"></i></span>`;
// Багшийн карт: нэгдсэн оноо, түвшин, найдвартай байдал, 5 хэсэг (бодит жин), үзүүлэлтүүд, анхааруулга (flags). L — серверийн labels.
function collabCardHTML(cb, L = CB_LBL) {
  if (!cb) return "";
  const lb = (k, id) => L?.[k]?.[id] || CB_LBL[k][id] || id;
  if (cb.applicable === false) return `<div class="cb-card cb-na"><p class="muted small">Энэ сургалтад хамтын ажиллагааг хэмжих үйл ажиллагаа алга — самбарын багийн ажил, бүлэг чат, хэлэлцүүлэг, харилцан үнэлгээ ашиглавал энд гарна.</p></div>`;
  const sc = cb.score >= 0, lv = cb.level || "none";
  const head = `<div class="cb-head"><b class="cb-score">${sc ? cb.score : "—"}</b><span class="cb-lv cb-lv-${esc(lv)}">${esc(lb("levels", lv))}</span>
    <span class="cb-meta">Найдвартай байдал <b>${+cb.confidence || 0}%</b> (${cbConf(+cb.confidence || 0)}) · хамрах жин ${+cb.coverage || 0}% · хамтарсан ${+cb.days || 0} өдөр · ${+cb.raters || 0} үнэлэгч${cb.peer_raw >= 0 ? ` · найзуудын үнэлгээ (засваргүй) ${cb.peer_raw}` : ""}</span></div>`;
  const parts = (cb.parts || []).map((p) => {
    const ok = p.score >= 0, items = (p.items || []).map((it) => `<li${it.score >= 0 ? "" : ` class="na" title="Хамаарахгүй — тооцоонд ороогүй"`}><span>${esc(lb("items", it.id))}</span><span class="cb-iv">${it.score >= 0 || +it.of ? esc(cbItemVal(it)) : "—"}</span><b>${it.score >= 0 ? it.score : "—"}</b><small>жин ${+it.w || 0}</small></li>`).join("");
    return `<li class="cb-part${ok ? "" : " na"}"><div class="cb-pl"><b>${esc(lb("parts", p.id))}</b>${ok ? cbBar(p.score) : `<span class="cb-bar"></span>`}<b class="cb-pv">${ok ? p.score : "—"}</b><small class="cb-w" title="Анхны жин → нэгдсэн онооны бодит жин">жин ${+p.w || 0} → <b>${cbNum(p.eff_w)}</b></small></div>${items ? `<ul class="cb-items">${items}</ul>` : ""}</li>`;
  }).join("");
  const fl = (cb.flags || []).map((f) => `<span class="chip chip-amber" title="Зөвхөн багшид харагдана">${esc(lb("flags", f))}</span>`).join("");
  return `<div class="cb-card">${head}${!sc ? `<p class="muted small">Өгөгдөл хангалтгүй — хамаарах хэсгүүдийн жин 40-өөс бага.</p>` : ""}${cb.provisional ? `<p class="jr-partial">Урьдчилсан: 7 хоногоос бага хугацааны өгөгдөл — харагдана, нийт дүнд тооцогдохгүй.</p>` : ""}
    <ul class="cb-parts">${parts}</ul>${fl ? `<div class="cb-flags"><small class="muted">Анхааруулга (зөвхөн багшид):</small>${fl}</div>` : ""}${cb.courses ? `<p class="muted small">${+cb.courses} сургалтын дундаж.</p>` : ""}</div>`;
}
// Аналитикийн нийт (totals): collab_dist, collab_avg — түвшний тархалтын хэсэг.
function collabDistCard(t) {
  const h = collabDistHTML(t?.collab_dist, t?.collab_avg); if (!h) return "";
  return `<section class="anx-card"><div class="anx-card-head"><h3>${ico("users", 18)}Хамтын ажиллагааны түвшин — анги</h3><span class="muted small">5 талын нэгдсэн оноогоор (оролцоо, хувь нэмэр, харилцаа, найзуудын үнэлгээ, үнэлэгчийн хариуцлага)</span></div>${h}</section>`;
}
// Ангийн хамтын ажиллагааны түвшний тархалт: хуваарьт зурвас + чипүүд.
function collabDistHTML(dist, avg) {
  if (!dist) return "";
  const n = CB_LEVELS.reduce((a, k) => a + (+dist[k] || 0), 0); if (!n) return "";
  return `<div class="cb-dist"><div class="cb-dbar" role="img" aria-label="${esc(CB_LEVELS.map((k) => `${CB_LBL.levels[k]} ${+dist[k] || 0}`).join(", "))}">${CB_LEVELS.map((k) => (+dist[k] ? `<i class="cb-lv-${k}" style="flex:${+dist[k]}" title="${CB_LBL.levels[k]}: ${+dist[k]}"></i>` : "")).join("")}</div>
    <div class="cb-chips">${CB_LEVELS.map((k) => `<span class="cb-chip cb-lv-${k}">${CB_LBL.levels[k]} <b>${+dist[k] || 0}</b></span>`).join("")}${avg != null && avg >= 0 ? `<span class="muted small">Ангийн дундаж <b>${avg}</b></span>` : ""}</div></div>`;
}
// Журналын «Бүрэн хэмжилт» (GET …/journal/students/{uid}/measure — CONTRACT §6).
function measureHTML(r) {
  const x = r.measure, mt = r.metrics || {}, cls = r.class || {}, L = r.labels || CB_LBL, md = r.model || {}, cb = x?.collab, defs = r.defs || [];
  const v = (k, u = "") => (mt[k] == null ? "—" : mt[k] + u);
  if (!x) return `<p class="muted">Энэ суралцагчид хэмжилт хараахан алга — суралцаж эхэлсний дараа гарна.</p>`;
  const lv = cb?.level || x.collab_level || "none", conf = cb ? +cb.confidence || 0 : +x.collab_conf || 0;
  const tiles = `<div class="an-tiles">
    <div class="an-tile learn"><small>Суралцахуйн оноо</small><b>${v("learn")}</b><span class="muted small">8 хэмжүүрийн дундаж${cls.learn_avg >= 0 ? ` · анги ${cls.learn_avg}` : ""}</span></div>
    <div class="an-tile"><small>Хамтын ажиллагаа</small><b>${v("collab")}</b><span class="muted small"><span class="cb-lv cb-lv-${esc(lv)}">${esc(L.levels?.[lv] || CB_LBL.levels[lv] || lv)}</span> · найдвартай байдал ${conf}% (${cbConf(conf)})${mt.collab != null && !r.collab_graded ? " · урьдчилсан — дүнд тооцогдохгүй" : ""}</span></div>
    <div class="an-tile"><small>Эрэмбэ</small><b>${esc(x.rank?.name || "—")}</b><span class="muted small">${+x.rank?.points || 0} оноо · ${+x.rank?.lessons || 0} хичээл</span></div>
    <div class="an-tile ${mt.integrity != null && mt.integrity < 70 ? "warn" : ""}"><small>Шударга байдал</small><b>${v("integrity", "%")}</b><span class="muted small">зөрчил ${mt.violations ?? "—"}</span></div></div>`;
  const all = defs.length ? `<table class="tbl cb-mt"><thead><tr><th>Хэмжүүр</th><th>Утга</th><th>Томьёо</th></tr></thead><tbody>${defs.map((d) => `<tr><td>${esc(d.title)}${d.kind === "info" ? ` <small class="muted">мэдээлэл</small>` : ""}</td><td><b>${mt[d.id] == null ? "—" : d.kind === "penalty" ? (mt[d.id] > 0 ? "−" : "") + esc(String(mt[d.id])) + "%" : esc(String(mt[d.id])) + (d.unit === "days" ? " өдөр" : d.unit === "hours" ? " цаг" : "")}</b></td><td class="muted small">${esc(d.hint || "")}</td></tr>`).join("")}</tbody></table>` : "";
  const w = md.weights || {}, how = `<details class="cb-how"><summary>Яаж бодогдсон бэ?</summary>
    ${md.text ? `<p>${esc(md.text)}</p>` : ""}
    <p>${md.text ? "" : "<b>Хамтын ажиллагааны дүн</b> = Σ (хэсгийн оноо × бодит жин) ÷ Σ бодит жин. "}Жин: ${Object.keys(CB_LBL.parts).map((k) => `${esc(L.parts?.[k] || CB_LBL.parts[k])} ${w[k] ?? "—"}`).join(" · ")}. Хамаарахгүй хэсэг тооцоонд орохгүй; найзуудын үнэлгээний жин 3-аас цөөн үнэлэгчтэй үед буурна.</p>
    <p>Хамаарах жин ${md.min_coverage ?? 40}-өөс бага бол «Өгөгдөл хангалтгүй»; хэмжсэн хугацаа ${md.min_span_days ?? 7} хоногоос бага бол урьдчилсан (нийт дүнд тооцогдохгүй). Түвшин: ${(md.levels || []).map((l) => `${esc(L.levels?.[l.id] || CB_LBL.levels[l.id] || l.id)} ≥ ${l.min}`).join(" · ")}.</p>
    <p><b>Суралцахуйн оноо</b> = өгөгдөлтэй хэмжүүрүүдийн дундаж (дор хаяж 3 хэмжүүр).</p></details>`;
  return `${tiles}
    <h4>Суралцахуйн 8 хэмжүүр</h4><p class="muted small" style="margin:0 0 8px">Будсан хэсэг — ${esc(r.name || x.name || "")}, тасархай шугам — ангийн дундаж (${+cls.students || 0} суралцагч, сургалтын бүх хугацаагаар).</p>
    ${dimsBlock(x.dims, cls.dims, r.name || x.name) || `<p class="muted">Өгөгдөл хараахан алга.</p>`}
    <h4>Хамтын ажиллагаа</h4>${cb ? collabCardHTML(cb, L) : `<p class="muted small">Задаргаа алга.</p>`}
    ${cls.collab_applicable !== false && cls.collab_dist ? `<h4>Ангийн түвшний тархалт</h4>${collabDistHTML(cls.collab_dist, cls.collab_avg)}` : ""}
    ${how}
    ${all ? `<h4>Платформын бүх хэмжүүр</h4>${all}` : ""}
    <p class="muted small" style="margin:12px 0 0">Тооцсон: ${r.built_at ? esc(fmtDate(r.built_at)) : "—"} · 5 минут тутам шинэчлэгдэнэ (журналын «Хэмжилт шинэчлэх»).${r.partial ? ` <b class="jr-warn">Өгөгдлийн хязгаарт хүрсэн тул дутуу байж болно.</b>` : ""}</p>`;
}
async function students() {
  // Олон мянган суралцагчтай үед эхний 200-г л ачаална; бусдыг нь «Бүх суралцагчид» дээр нэрээр хайна.
  const [rowsPage, courseList] = await Promise.all([apiList("/api/me/students?limit=200"), api("/api/me/courses?shared=1")]);
  const rows = rowsPage.items, rowsTotal = rowsPage.total;
  const st = { course: "", days: 30 };
  let data = null, labels = {}, timer = null;
  const dur = (sec) => sec < 60 ? `${sec} сек` : sec < 3600 ? `${Math.round(sec / 60)} мин` : `${Math.floor(sec / 3600)} ц ${String(Math.round(sec % 3600 / 60)).padStart(2, "0")} мин`;
  const RISK = { ok: ["Хэвийн", "ok"], watch: ["Анхаарах", "watch"], risk: ["Эрсдэлтэй", "risk"] };
  const bar = (v) => `<span class="an-bar"><i style="width:${Math.max(0, Math.min(100, v))}%;background:${v >= 70 ? "var(--teal)" : v >= 40 ? "var(--accent)" : "var(--coral)"}"></i></span><b>${v}%</b>`;
  const chart = (daily) => {
    const max = Math.max(...daily.map((d) => d.active_sec + d.inactive_sec)), w = 100 / daily.length;
    if (!max) return `<p class="muted small an-empty">Энэ хугацаанд хичээл үзсэн идэвх бүртгэгдээгүй байна.</p>`;
    return `<svg class="an-chart" viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label="Өдөр бүрийн идэвхтэй ба идэвхгүй минут">${daily.map((d, i) => {
      const ha = d.active_sec / max * 38, hi = d.inactive_sec / max * 38;
      return `<rect x="${i * w + w * 0.15}" y="${40 - ha}" width="${w * 0.7}" height="${ha}" fill="#1f3c8f"><title>${d.day}: идэвхтэй ${dur(d.active_sec)}</title></rect><rect x="${i * w + w * 0.15}" y="${40 - ha - hi}" width="${w * 0.7}" height="${hi}" fill="#eaa02e" opacity=".75"><title>${d.day}: идэвхгүй ${dur(d.inactive_sec)}</title></rect>`;
    }).join("")}</svg><div class="an-legend"><span><i style="background:#1f3c8f"></i>Идэвхтэй</span><span><i style="background:#eaa02e"></i>Идэвхгүй, өөр цонхонд</span><span class="muted">${daily[0]?.day || ""} — ${daily[daily.length - 1]?.day || ""}</span></div>`;
  };
  const evRow = (e, who = true) => `<tr><td>${fmtDate(e.at)}</td>${who ? `<td>${esc(e.user_name || "")}</td>` : ""}<td>${esc(labels[e.type] || e.type)}</td><td class="muted">${esc(e.detail || "")}</td></tr>`;
  // Үйл явдлын лог: 20-оор ачаалж, доош гүйлгэхэд дараагийн 20-ыг (at, id курсороор) нэмнэ.
  // 30 сек тутмын шинэчлэлд DOM-оо хадгалж, зөвхөн шинэ үйл явдлыг дээр нь нэмнэ.
  const PAGE = 20;
  const makeFeed = (extra, who = true) => {
    const box = document.createElement("div"); box.className = "bk-log ev-feed";
    box.innerHTML = `<table class="tbl"><thead><tr><th>Цаг</th>${who ? "<th>Хэн</th>" : ""}<th>Үйл явдал</th><th>Дэлгэрэнгүй</th></tr></thead><tbody></tbody></table><div class="ev-more muted small" role="status"></div>`;
    const tb = $("tbody", box), more = $(".ev-more", box), seen = new Set(), url = (c = "") => `/api/me/analytics/events?${qs()}${extra}&limit=${PAGE}${c}`;
    const row = (e) => evRow(e, who);
    let cur = "", busy = false, done = false;
    const status = () => { more.textContent = done ? (seen.size > PAGE ? "Бүгдийг харууллаа" : "") : "Доош гүйлгэвэл цааш ачаална…"; if (done && !seen.size) tb.innerHTML = `<tr><td colspan="4" class="muted">Одоогоор алга.</td></tr>`; };
    const add = (evs, where) => { const fresh = evs.filter((e) => !seen.has(e.id)); fresh.forEach((e) => seen.add(e.id)); if (fresh.length && tb.querySelector("td[colspan]")) tb.innerHTML = ""; tb.insertAdjacentHTML(where, fresh.map(row).join("")); };
    const next = async () => {
      if (busy || done) return; busy = true; more.textContent = "Ачаалж байна…";
      try {
        const d = await api(url(cur)); Object.assign(labels, d.labels || {});
        add(d.events, "beforeend"); done = !d.more;
        cur = d.more ? `&before_at=${encodeURIComponent(d.next_at)}&before_id=${encodeURIComponent(d.next_id)}` : "";
      } catch { busy = false; more.textContent = "Ачаалж чадсангүй — дарж дахин оролдоно уу"; return; }
      busy = false; status();
      if (!done && box.isConnected && box.scrollHeight <= box.clientHeight + 60) next(); // гүйлгэх зай үүсэх хүртэл
    };
    const refresh = async () => { // шинэ үйл явдлыг дээр нь нэмнэ
      try { const d = await api(url()); add(d.events, "afterbegin"); status(); } catch {}
    };
    new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) next(); }, { root: box, rootMargin: "160px" }).observe(more);
    more.addEventListener("click", next);
    next();
    return { box, refresh, key: qs() + extra };
  };
  let feed = null;
  const mountFeed = () => {
    if (!feed || feed.key !== qs()) feed = makeFeed(""); else feed.refresh();
    const y = feed.box.scrollTop; $("#anFeed")?.replaceWith(feed.box); feed.box.scrollTop = y;
  };
  // Хүснэгтэд: суралцсан оноог юунаас бүрдсэнийг нэг мөрөөр.
  // Анхаарлын индексийн бүрэлдэхүүн: төвлөрөл ба видео үзэлт.
  const attnHint = (x) => `👁 ${x.focus ?? x.attention}%${x.video_clips ? ` · ▶ ${x.video_coverage}%` : ""}`;
  const learnHint = (x) => {
    const p = [];
    if (x.quiz_total) p.push(`✅ ${x.quiz_accuracy}% (${x.quiz_total})`);
    if (x.quiz_lessons) p.push(`🎯 ${x.quiz_mastered}/${x.quiz_lessons} хичээл`);
    if (x.reflections) p.push(`✍️ ${x.reflections}`);
    if (x.streak_days > 1) p.push(`🔥 ${x.streak_days} өдөр`);
    if (x.board_days) p.push(`🧩 багаар ${x.collab_score}%`);
    return p.join(" · ") || "Мэдээлэл алга";
  };
  // «Багаар ажилласан нь»: цагаан самбар дээрх оролцоо (засвар, багийн чат, дуут өрөө) — шинэ хэмжүүр.
  const TEAMS = [["🦊", "Үнэгнүүд"], ["🐼", "Пандагууд"], ["🦁", "Арслангууд"], ["🐸", "Мэлхийнүүд"], ["🐳", "Халимууд"], ["🦋", "Эрвээхэйнүүд"],
    ["🐯", "Барууд"], ["🐧", "Оцон шувууд"], ["🐰", "Туулайнууд"], ["🦅", "Бүргэдүүд"], ["🐬", "Далайн гахайнууд"], ["🐝", "Зөгийнүүд"]];
  const teamName = (n) => (n >= 0 ? TEAMS[n % TEAMS.length].join(" ") : "—");
  const collabSection = (list, t) => {
    const rows = list.filter((x) => x.board_days).sort((a, b) => b.collab_score - a.collab_score);
    const pctAct = (x) => (x.board_sec ? Math.min(100, Math.round(x.board_active_sec / x.board_sec * 100)) : 0);
    const stat = (label, value) => `<div class="anx-stat"><small>${label}</small><b>${value}</b></div>`;
    return `<section class="anx-card"><div class="anx-card-head"><h3>${ico("users", 18)}Хамтын ажил <span class="chip">${rows.length}</span></h3><span class="muted small">цагаан самбар · багийн чат · дуут өрөө</span></div>
      ${rows.length ? `<div class="anx-stats anx-collab">${stat("Хамтын ажлын оноо", t.collab_score + "%")}${stat("Самбарт идэвхтэй", dur(t.board_active_sec || 0))}${stat("Самбарын засвар", t.board_ops || 0)}${stat("Багийн чат", t.board_msgs || 0)}${stat("Ярьсан", dur(t.board_voice_sec || 0))}</div>` : ""}
      <p class="muted small anx-hint">Оноо = самбар дээр идэвхтэй байсан хувь (40%) + зурж, бичсэн засвар (30%) + багтайгаа чатаар, дуугаар харилцсан (30%). Багш тайлбарлаж байх үе, түр зогсоосон хугацааг тооцохгүй.</p>
      <div class="an-table-wrap"><table class="tbl an-table anx-table"><thead><tr><th>Суралцагч</th><th>Баг</th><th>Самбар дээр</th><th>Идэвхтэй</th><th>Засвар</th><th>Чат</th><th>Ярьсан</th><th>Хамтын ажил</th></tr></thead><tbody>
      ${rows.map((x) => `<tr class="an-row" data-uid="${esc(x.user_id)}"><td><div class="anx-who"><span class="anx-av" style="--h:${hueOfName(x.name)}">${esc((x.name || "?").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase())}</span><div><b>${esc(x.name)}</b><small class="muted">${x.board_days} самбарын өдөр</small></div></div></td>
        <td data-label="Баг">${esc(teamName(x.board_team))}</td><td data-label="Самбар дээр">${dur(x.board_sec)}</td>
        <td data-label="Идэвхтэй"><b>${dur(x.board_active_sec)}</b><small class="muted">${pctAct(x)}%</small></td>
        <td data-label="Засвар">${x.board_ops}</td><td data-label="Чат">${x.board_msgs}</td><td data-label="Ярьсан">${x.board_voice_sec ? dur(x.board_voice_sec) : `<span class="muted">—</span>`}</td>
        <td data-label="Багаар ажилласан">${bar(x.collab_score)}</td></tr>`).join("") || `<tr><td colspan="8"><div class="anx-empty">${ico("users", 26)}<p>Энэ хугацаанд багаар ажилласан бүртгэл алга. Хичээлдээ «Цагаан самбар» хэсэг нэмж, «Багаар» горимд ажиллуулбал энд гарна.</p></div></td></tr>`}
      </tbody></table></div></section>`;
  };
  // Видеоны үзэлтийн heatmap: хэсэг бүрийг хэдэн удаа үзсэнээр өнгөөр ялгана (саарал = огт үзээгүй).
  const heatmap = (w) => {
    if (!w.buckets?.length) return "";
    const max = Math.max(1, ...w.buckets);
    return `<div class="vh-row"><small class="vh-title">${esc(w.lesson || "")}</small><div class="vh-bar">${w.buckets.map((n, i) => {
      const pct = n / max, bg = n === 0 ? "#e1e6f0" : `rgba(31,60,143,${0.25 + pct * 0.65})`;
      const mm = Math.floor(i * 10 / 60), ss = String(i * 10 % 60).padStart(2, "0");
      return `<i style="background:${bg}" title="${mm}:${ss} — ${n ? n + " удаа үзсэн" : "алгассан"}"></i>`;
    }).join("")}</div></div>`;
  };
  // sq — серверээс нэрээр хайх (хүснэгт хязгаартай, олон мянган суралцагчтай үед); бусад үед хайлт хөтөч дээр.
  const qs = () => `course=${encodeURIComponent(st.course)}&days=${st.days}` + (st.course && st.lesson ? `&lesson=${encodeURIComponent(st.lesson)}` : "") + (st.sq ? `&q=${encodeURIComponent(st.sq)}` : "");
  // Өдөр бүрийн идэвх: тэнхлэгтэй давхар багана (идэвхтэй — хар хөх, идэвхгүй — улбар шар).
  const chart2 = (daily) => {
    const tot = (d) => d.active_sec + d.inactive_sec, max = Math.max(0, ...daily.map(tot));
    if (!max) return `<div class="anx-empty">${ico("chart", 28)}<p>Энэ хугацаанд хичээл үзсэн идэвх бүртгэгдээгүй байна.</p></div>`;
    const top = [30, 60, 120, 300, 600, 1200, 1800, 3600, 7200, 10800, 18000, 36000, 86400].find((x) => x >= max) || max;
    const sumA = daily.reduce((a, d) => a + d.active_sec, 0), best = daily.reduce((m, d) => (tot(d) > tot(m) ? d : m), daily[0]);
    const lbl = (day) => (day || "").slice(5).replace("-", "/"), mid = daily[Math.floor((daily.length - 1) / 2)];
    return `<div class="anx-chart-sum"><span><b>${dur(sumA)}</b>нийт идэвхтэй</span><span><b>${dur(Math.round(sumA / daily.length))}</b>өдрийн дундаж</span><span><b>${lbl(best.day)}</b>хамгийн идэвхтэй өдөр</span></div>
      <div class="anx-chart" role="img" aria-label="Өдөр бүрийн идэвхтэй ба идэвхгүй хугацаа">
        <div class="anx-y" aria-hidden="true"><span>${dur(top)}</span><span>${dur(Math.round(top / 2))}</span><span>0</span></div>
        <div class="anx-plot"><div class="anx-cols">${daily.map((d) => `<div class="anx-col" title="${esc(d.day)}: идэвхтэй ${dur(d.active_sec)}, идэвхгүй ${dur(d.inactive_sec)}"><i class="ia" style="height:${d.inactive_sec / top * 100}%"></i><i class="ac" style="height:${d.active_sec / top * 100}%"></i></div>`).join("")}</div></div>
        <div class="anx-x" aria-hidden="true"><span>${lbl(daily[0]?.day)}</span><span>${lbl(mid?.day)}</span><span>${lbl(daily[daily.length - 1]?.day)}</span></div></div>`;
  };
  const render = () => {
    const t = data.totals, list = data.students, course = courseList.find((c) => c.id === st.course);
    const pct = (v) => Math.max(0, Math.min(100, +v || 0));
    const meter = (v) => `<span class="anx-meter"><i style="width:${pct(v)}%;background:${v >= 70 ? "var(--teal)" : v >= 40 ? "var(--accent)" : "var(--coral)"}"></i></span>`;
    // info — [товч тайлбар, «Хэрхэн тооцдог вэ?» дэлгэрэнгүй]: үзүүлэлт юуг хэмждэгийг багш тэр дор нь харна (утсанд ч ажиллана).
    const kpi = (ic, label, value, sub, info) => `<div class="anx-kpi"><span class="anx-ic">${ico(ic, 18)}</span><small>${label}</small><b>${value}</b><div class="anx-sub">${sub || ""}${info ? `<span class="anx-hint">${info[0]}</span><details class="anx-info"><summary>Хэрхэн тооцдог вэ?</summary><p>${info[1]}</p></details>` : ""}</div></div>`;
    const stat = (label, value, cls = "") => `<div class="anx-stat ${cls}"><small>${label}</small><b>${value}</b></div>`;
    const risk = t.risk || { ok: 0, watch: 0, risk: 0 }; if (!t.risk) list.forEach((x) => (risk[x.risk] = (risk[x.risk] || 0) + 1));
    const ranks = Object.entries(t.rank_dist || {}).sort((a, b) => b[1] - a[1]).slice(0, 4), rankMax = Math.max(1, ...ranks.map(([, v]) => v));
    const initials = (n) => (n || "?").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
    main.innerHTML = `<div class="anx">
      <header class="anx-head">
        <div class="anx-title"><h2>${ico("chart", 22)}Хяналт ба статистик</h2><p>${course ? esc(course.title) : "Бүх сургалт"} · сүүлийн ${st.days} хоног${t.live ? ` · <span class="an-live">● ${t.live} одоо үзэж байна</span>` : ""}</p></div>
        <div class="anx-tools">
          <select id="anCourse" aria-label="Сургалт"><option value="">Бүх сургалт</option>${courseList.map((c) => `<option value="${esc(c.id)}" ${c.id === st.course ? "selected" : ""}>${esc(c.title)}${c.shared ? ` · ${esc(c.org?.display_name || "байгууллага")}` : ""}</option>`).join("")}</select>
          <div class="anx-seg" role="group" aria-label="Хугацаа">${[7, 30, 90].map((d) => `<button type="button" data-an-days="${d}" aria-pressed="${d === st.days}">${d} хоног</button>`).join("")}</div>
          <a class="btn btn-glass btn-sm" id="anCsv" href="#" title="Excel-д нээгдэх тайлан">${ico("files", 15)}Excel</a><button class="btn btn-glass btn-sm" id="anPdf" title="Хэвлэх / PDF">${ico("book", 15)}PDF</button>
        </div>
      </header>
      <div class="anx-kpis">
        ${kpi("users", "Суралцсан хүн", t.students, t.live ? `<span class="an-live">● ${t.live} одоо суралцаж байна</span>` : `элссэн, хичээл авсан: ${rowsTotal}`)}
        ${kpi("clock", "Идэвхтэй суралцсан хугацаа", dur(t.active_sec), `нийт ${dur(t.total_sec)} — үүний ${t.active_pct}% нь идэвхтэй`)}
        ${kpi("eye", "Анхаарлын индекс", t.attention + "%", meter(t.attention) + `<span class="anx-parts"><span>Төвлөрөл <b>${t.focus ?? t.attention}%</b></span><span>Видео үзэлт <b>${t.video_students ? t.video_coverage + "%" : "—"}</b></span></span>`, KPI_INFO.attention)}
        ${kpi("target", "Суралцахуйн оноо", t.learn_score + "%", meter(t.learn_score), KPI_INFO.learn)}
      </div>
      <div class="anx-stats">
        ${stat("Хамгаалалтын зөрчил", t.violations, t.violations ? "bad" : "")}${stat("Өгсөн шалгалт", t.exams)}
        ${stat("Асуултыг бүрэн эзэмшсэн хичээл", `${t.quiz_mastered}<em>/${t.quiz_lessons}</em>`)}${stat("Бичсэн эргэцүүлэл", t.reflections)}${stat("Ангийн дээд эрэмбэ", t.top_rank?.lessons ? esc(t.top_rank.name) : "—")}
        ${stat("Хамтын ажлын оноо", t.board_students ? `${t.collab_score}%<em> · ${t.board_students} суралцагч</em>` : "—")}
      </div>
      <div class="anx-grid">
        <section class="anx-card anx-wide"><div class="anx-card-head"><h3>${ico("pulse", 18)}Өдөр бүрийн суралцах хугацаа</h3><div class="an-legend"><span><i style="background:var(--brand)"></i>Идэвхтэй суралцсан</span><span><i style="background:var(--accent)"></i>Идэвхгүй эсвэл өөр цонхонд</span></div></div>${chart2(data.daily || [])}</section>
        <section class="anx-card"><div class="anx-card-head"><h3>${ico("alert", 18)}Эрт сэрэмжлүүлэг</h3></div>
          ${list.length ? `<div class="anx-riskbar">${["ok", "watch", "risk"].map((k) => (risk[k] ? `<i class="${k}" style="flex:${risk[k]}" title="${RISK[k][0]}: ${risk[k]}"></i>` : "")).join("")}</div>` : ""}
          <ul class="anx-risks">${[["ok", "Тогтмол, төвлөрч суралцаж байна"], ["watch", "Идэвх, анхаарал нь буурсан — дэмжлэг хэрэгтэй"], ["risk", "Суралцахаа больсон эсвэл зөрчил олонтой — ярилцах хэрэгтэй"]].map(([k, hint]) => `<li><span class="an-risk ${k}">${RISK[k][0]}</span><small>${hint}</small><b>${risk[k] || 0}</b></li>`).join("")}</ul>
          <h4 class="anx-sub-h">Эрэмбийн тархалт</h4>
          ${ranks.length ? `<ul class="anx-ranks">${ranks.map(([k, v]) => `<li><span>${esc(k)}</span><i style="width:${v / rankMax * 100}%"></i><b>${v}</b></li>`).join("")}</ul>` : `<p class="muted small">Одоогоор эрэмбэ олгогдоогүй байна.</p>`}
          ${t.cheated_lessons ? `<p class="anx-warn">⛔ ${t.cheated_lessons} хичээлд хуулах оролдлого гарсан тул оноог нь тооцоогүй</p>` : ""}</section>
      </div>
      ${t.dims?.some((v) => v >= 0) ? `<section class="anx-card"><div class="anx-card-head"><h3>${ico("target", 18)}Суралцахуйн 8 хэмжүүр — ангийн дүр зураг</h3><span class="muted small">${t.students} суралцагчийн дундаж · суралцагч бүрийнхийг харахдаа жагсаалтын мөрийг дарна уу</span></div>${dimsBlock(t.dims, null)}</section>` : ""}
      ${collabDistCard(t)}
      <section class="anx-card"><div class="anx-card-head"><h3>${ico("users", 18)}Суралцагч бүрээр <span class="chip">${data.total ?? list.length}</span></h3><label class="rail-search anx-search">${ico("search", 16)}<input type="search" id="anSearch" placeholder="Нэрээр хайх…" aria-label="Хайх" value="${esc(st.q || "")}"></label></div>
        <p class="muted small anx-hint">Мөрийг дарж дэлгэрэнгүй мэдээллийг (бичсэн эргэцүүлэл, асуултын хариулт, видео үзэлтийн зураглал) харна уу.</p>
        <div class="an-table-wrap"><table class="tbl an-table anx-table"><thead><tr><th>Суралцагч</th><th>Идэвхтэй</th><th title="${KPI_INFO.attention[0]}">Анхаарал</th><th title="Суралцахуйн оноо: ${KPI_INFO.learn[0]}">Суралцахуй</th><th>Зөрчил</th><th>Шалгалт</th><th>Төлөв</th><th><span class="sr-only">Үйлдэл</span></th></tr></thead><tbody>
        ${list.map((x) => `<tr class="an-row" data-uid="${esc(x.user_id)}"><td><div class="anx-who"><span class="anx-av" style="--h:${hueOfName(x.name)}">${esc(initials(x.name))}</span><div><b>${esc(x.name)}</b>${x.live ? ` <span class="an-live">●</span>` : ""}<small class="muted">${x.lessons} хичээл · ${fmtDate(x.last_at)}</small><span class="an-rank ${x.rank?.cheated ? "bad" : ""}" title="${x.rank?.points || 0} оноо">🎖 ${esc(x.rank?.name || "Оч")}${x.rank?.cheated ? ` · ⛔${x.rank.cheated}` : ""}</span></div></div></td>
          <td data-label="Идэвхтэй"><b>${dur(x.active_sec)}</b><small class="muted">нийт ${dur(x.total_sec)}</small></td><td data-label="Анхаарал">${bar(x.attention)}<small class="muted">${attnHint(x)}</small></td>
          <td data-label="Суралцсан">${bar(x.learn_score)}<small class="muted">${learnHint(x)}</small></td>
          <td data-label="Зөрчил">${x.violations ? `<b class="an-bad">${x.violations}</b><small class="muted">${["tab_switch", "copy", "auto_block"].filter((k) => x.counts[k]).map((k) => `${esc(labels[k] || k)}: ${x.counts[k]}`).join(", ")}</small>` : `<span class="muted">0</span>`}</td>
          <td data-label="Шалгалт">${x.exam_best >= 0 ? `<b>${x.exam_best}%</b>${x.terminated ? `<small class="an-bad">${x.terminated} хаагдсан</small>` : ""}` : `<span class="muted">—</span>`}</td>
          <td data-label="Төлөв"><span class="an-risk ${RISK[x.risk][1]}">${RISK[x.risk][0]}</span></td>
          <td class="anx-acts"><div><button class="icon-btn" data-detail title="Дэлгэрэнгүй" aria-label="Дэлгэрэнгүй">${ico("eye", 17)}</button><button class="icon-btn" data-remind title="Сануулга илгээх" aria-label="Сануулга илгээх">${ico("chat", 17)}</button></div></td></tr>`).join("") || `<tr><td colspan="8"><div class="anx-empty">${ico("users", 26)}<p>Энэ хугацаанд хичээл үзсэн суралцагч алга.</p></div></td></tr>`}
        </tbody></table></div></section>
      ${collabSection(list, t)}
      <div class="anx-grid">
        <section class="anx-card anx-wide"><div class="anx-card-head"><h3>${ico("clock", 18)}Сүүлийн үйл явдал</h3><span class="muted small">зөрчил, сануулга, шалгалт</span></div><div id="anFeed"></div></section>
        <section class="anx-card"><div class="anx-card-head"><h3>${ico("users", 18)}Бүх суралцагчид <span class="chip">${rowsTotal}</span></h3></div>
          <p class="muted small anx-hint">Элссэн эсвэл хичээл худалдаж авсан суралцагчид. «Чат» дарахад баруун талд яриа нээгдэнэ.${rowsTotal > rows.length ? ` Сүүлд элссэн ${rows.length}-г харуулж байна — бусдыг нь нэрээр хайна уу.` : ""}</p>
          ${rowsTotal > rows.length ? `<input type="search" class="input" id="stuFind" placeholder="Нэрээр хайх…" aria-label="Суралцагч хайх" style="margin:0 0 8px">` : ""}
          <div class="anx-roster" id="stuList">${rows.map(studentMini).join("") || `<div class="anx-empty">${ico("users", 26)}<p>Одоогоор суралцагч алга. Профайлаа түгээж, үнэгүй хичээл нийтлээрэй.</p></div>`}</div></section>
      </div></div>`;
    if (st.q && !st.sq) onInput({ target: $("#anSearch") }); // хөтөч дээрх хайлтыг сэргээнэ (серверийнх аль хэдийн шүүгдсэн)
    $("#anCsv").href = "#";
    mountFeed();
  };
  const load = async () => {
    const d = await api(`/api/me/analytics?${qs()}`); data = d.data; labels = { story_view: "Тэмдэглэлийн story үзсэн", review_done: "Хичээлээ давтсан", ...(d.labels || {}) }; data.total = d.students_total ?? data.students.length;
    const had = document.activeElement?.id === "anSearch"; render();
    if (had) { const i = $("#anSearch"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } // хайж байхад курсор алдагдахгүй
  };
  // Тайлан: CSV-г токентой татна; PDF-г хэвлэх цонхоор.
  const download = async (url, name) => {
    const res = await fetch(url, { headers: { Authorization: "Bearer " + Auth.token } });
    if (!res.ok) return toast("Тайлан татаж чадсангүй", true);
    const a = document.createElement("a"); a.href = URL.createObjectURL(await res.blob()); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const printReport = (title, html) => {
    const w = open("", "_blank"); if (!w) return toast("Шинэ цонх нээгдсэнгүй — хөтөч дээрээ popup цонхыг зөвшөөрнө үү", true);
    w.document.write(`<!doctype html><html lang="mn"><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font:13px system-ui,sans-serif;color:#121829;margin:28px}h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:22px 0 8px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #d6dbe6;padding:6px 8px;text-align:left;vertical-align:top}th{background:#eef2fb}.m{color:#59637a}</style></head><body>${html}<p class="m">surgalt.mn · ${new Date().toLocaleString()}</p></body></html>`);
    w.document.close(); setTimeout(() => w.print(), 300);
  };
  const classReport = () => {
    const c = courseList.find((x) => x.id === st.course);
    printReport("Ангийн тайлан", `<h1>Ангийн тайлан${c ? " — " + esc(c.title) : ""}</h1><p class="m">Сүүлийн ${st.days} хоног · ${data.totals.students} суралцагч · идэвхтэй ${data.totals.active_pct}% · анхаарал ${data.totals.attention}%</p>
      <table><tr><th>Суралцагч</th><th>Идэвхтэй</th><th>Нийт</th><th>Идэвхтэй %</th><th>Анхаарал %</th><th>Зөрчил</th><th>Шалгалт</th><th>Төлөв</th></tr>
      ${data.students.map((x) => `<tr><td>${esc(x.name)}</td><td>${dur(x.active_sec)}</td><td>${dur(x.total_sec)}</td><td>${x.active_pct}</td><td>${x.attention}</td><td>${x.violations}</td><td>${x.exam_best >= 0 ? x.exam_best + "%" : "—"}</td><td>${RISK[x.risk][0]}</td></tr>`).join("")}</table>`);
  };
  // Суралцагчийн дэлгэрэнгүй
  const detail = async (uid) => {
    const d = await api(`/api/me/analytics/students/${uid}?${qs()}`), x = d.student;
    if (!x) return toast("Мэдээлэл алга");
    // Шалгалт бүрийн хамгийн сүүлийн (дууссан) оролдлого — "Дахин нээх" товч зөвхөн тэр мөрөнд.
    const lastTry = new Set(Object.values((d.exams || []).reduce((o, a) => (a.status !== "active" && (!o[a.lesson_id] || a.started_at > o[a.lesson_id].started_at) && (o[a.lesson_id] = a), o), {})).map((a) => a.id));
    const html = `<h3 class="h3">${esc(x.name)}</h3>
      <div class="an-tiles"><div class="an-tile"><small>Идэвхтэй</small><b>${dur(x.active_sec)}</b></div><div class="an-tile"><small>Идэвхтэй хувь</small><b>${x.active_pct}%</b></div>
        <div class="an-tile" title="${KPI_INFO.attention[0]}"><small>Анхаарлын индекс</small><b>${x.attention}%</b><span class="muted small">төвлөрөл ${x.focus ?? x.attention}%${x.video_clips ? ` · видео үзэлт ${x.video_coverage}%` : " · видео үзээгүй"}</span></div><div class="an-tile ${x.violations ? "warn" : ""}"><small>Хамгаалалтын зөрчил</small><b>${x.violations}</b></div>
        <div class="an-tile learn" title="${KPI_INFO.learn[0]}"><small>Суралцахуйн оноо</small><b>${x.learn_score}%</b></div>
        <div class="an-tile"><small>Тогтмол байдал</small><b>${x.streak_days}</b><span class="muted small">дараалсан өдөр · ${x.active_days} нийт өдөр</span></div>
        <div class="an-tile ${x.rank?.cheated ? "warn" : "learn"}"><small>Нэгдсэн эрэмбэ</small><b>${esc(x.rank?.name || "Оч")} ${esc(x.rank?.insignia || "")}</b><span class="muted small">${x.rank?.points || 0} оноо${x.rank?.integration?.bonus ? ` (интеграц +${x.rank.integration.bonus})` : ""}${x.rank?.next ? ` · дараагийнх ${x.rank.next}` : ""}${x.rank?.cheated ? ` · ⛔ ${x.rank.cheated} хичээл тооцогдоогүй` : ""}</span></div></div>
      ${x.dims?.some((v) => v >= 0) ? `<h4>Суралцахуйн 8 хэмжүүр</h4><p class="muted small" style="margin:0 0 8px">Будсан хэсэг — ${esc(x.name)}, тасархай шугам — ангийн дундаж (ижил сургалт, ижил хугацаагаар).</p>${dimsBlock(x.dims, data.totals?.dims, x.name)}` : ""}
      ${x.collab ? `<h4>Хамтын ажиллагаа</h4><p class="muted small" style="margin:0 0 8px">Сүүлийн ${st.days} хоногийн өгөгдлөөр (журналын хэмжилт сургалтын бүх хугацаагаар тул ялгаатай байж болно).</p>${collabCardHTML(x.collab)}` : ""}
      ${x.lesson_ranks?.length ? `<h4>Нэгдсэн эрэмбэд нэмсэн оноо — хичээл бүрээр</h4><p class="muted small" style="margin:0 0 8px">Эрэмбийг хичээл тус бүрээр биш, бүх хичээлийн оноог нэгтгэж олгоно. Хичээл бүр 0-100 оноо нэмнэ (дуусгасан эсэх, идэвхтэй хугацаа, асуулт, дүгнэлт, видео; таб солилт оноо хасна). Бүлэг, сургалтын бүх хичээлийг дуусгавал интеграцын нэмэлт оноо${x.rank?.integration ? ` — одоо +${x.rank.integration.bonus || 0} (${x.rank.integration.sections || 0}/${x.rank.integration.sections_all || 0} бүлэг, ${x.rank.integration.courses || 0}/${x.rank.integration.courses_all || 0} сургалт бүтэн)` : ""}. Зөрчилтэй (хуулах оролдлого, хичээлээс гарч зогссон) хичээлийн оноо тооцогдохгүй — дахин 10-аас дээш минут судалбал тооцогдоно.</p>
        ${x.rank?.tips?.length ? `<ul class="muted small" style="margin:0 0 8px 18px">${x.rank.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
        <table class="tbl"><thead><tr><th>Хичээл</th><th>Нэмсэн оноо</th><th>Үндэслэл</th></tr></thead><tbody>${x.lesson_ranks.map((r) => `<tr class="${r.disqualified ? "an-wrongq" : ""}"><td>${esc(r.title)}</td><td>${r.disqualified ? "⛔ тооцогдоогүй" : "+" + r.points}</td><td class="muted small">${(r.reasons || []).map(esc).join(", ")}</td></tr>`).join("")}</tbody></table>` : ""}
      ${chart(d.daily)}
      <h4>Идэвхтэй суралцсаны нотолгоо</h4>
      <div class="an-tiles">
        <div class="an-tile"><small>Асуултад зөв хариулсан</small><b>${x.quiz_total ? x.quiz_accuracy + "%" : "—"}</b><span class="muted small">${x.quiz_total} асуулт${x.quiz_total ? `, дундаж ${Math.round(x.quiz_avg_ms / 1000)} сек` : ""}</span></div>
        <div class="an-tile ${x.quiz_guesses > 2 ? "warn" : ""}"><small>Хэт хурдан хариулсан</small><b>${x.quiz_guesses}</b><span class="muted small">1.5 секундээс богино хугацаанд (таамагласан байж болзошгүй)</span></div>
        <div class="an-tile"><small>Асуултыг бүрэн эзэмшсэн</small><b>${x.quiz_lessons ? `${x.quiz_mastered}/${x.quiz_lessons}` : "—"}</b><span class="muted small">хичээл · анх удаад зөв ${x.quiz_questions ? x.quiz_first_try + "%" : "—"} · ${x.quiz_questions ? (x.quiz_attempts / 10).toFixed(1) + " оролдлого/асуулт" : ""}</span></div>
        <div class="an-tile"><small>▶ Видео үзэлт</small><b>${x.video_clips ? x.video_coverage + "%" : "—"}</b><span class="muted small">${x.video_clips} видео</span></div>
        <div class="an-tile"><small>Эргэцүүлэл бичсэн</small><b>${x.reflections}</b><span class="muted small">${x.reflections ? `дундаж ${x.reflection_words} үг` : "одоогоор алга"}</span></div>
        <div class="an-tile ${x.review_due && x.review_done * 2 < x.review_due ? "warn" : ""}"><small>🧠 Мартах муруйн давталт</small><b>${x.review_due ? Math.round((x.review_done * 100) / x.review_due) + "%" : "—"}</b><span class="muted small">${x.review_due ? `${x.review_done}/${x.review_due} үе шатанд эргэж давтсан` : "давтах үе шат хараахан ирээгүй"}</span></div>
        <div class="an-tile ${x.board_days ? "learn" : ""}"><small>🧩 Хамтын ажил</small><b>${x.board_days ? x.collab_score + "%" : "—"}</b><span class="muted small">${x.board_days ? `${esc(teamName(x.board_team))} · идэвхтэй ${dur(x.board_active_sec)} · ${x.board_ops} засвар · ${x.board_msgs} чат${x.board_voice_sec ? ` · ${dur(x.board_voice_sec)} ярьсан` : ""}` : "самбар дээр ажиллаагүй"}</span></div></div>
      ${d.watches?.length ? `<h4>Видеоны үзэлтийн зураглал</h4><p class="muted small" style="margin:0 0 8px">Бараан хэсэг = давтаж үзсэн, цайвар саарал = алгассан хэсэг.</p><div class="vh">${d.watches.map(heatmap).join("")}</div>` : ""}
      ${d.reflections?.length ? `<h4>Бичсэн эргэцүүллүүд</h4><div class="refl-list">${d.reflections.map((r) => `<div class="refl-item"><b>${esc(r.lesson)}</b><small class="muted">${fmtDate(r.at)}</small><p>${esc(r.text)}</p></div>`).join("")}</div>` : ""}
      ${d.quiz_lessons?.length ? `<h4>Шалгах асуултын үр дүн — хичээл бүрээр</h4><p class="muted small" style="margin:0 0 8px">Хичээл доторх өөрийгөө шалгах асуултууд. Бүх асуултад зөв хариулсан хичээлийн дараагийн хичээл нээгдэнэ.</p>
        <table class="tbl"><thead><tr><th>Хичээл</th><th>Зөв / асуулт</th><th>Төлөв</th><th>Оролдлого</th><th>Анх удаад зөв</th><th>Дундаж</th></tr></thead><tbody>${d.quiz_lessons.map((q) => `<tr class="${q.done ? "" : "an-wrongq"}"><td>${esc(q.title)}</td><td>${q.correct}/${q.total}</td><td>${q.done ? `✓ Дууссан${q.done_at ? " · " + fmtDate(q.done_at) : ""}` : `${q.total - q.correct} үлдсэн`}</td><td>${q.attempts}${q.questions ? ` (${(q.attempts / q.questions).toFixed(1)}/асуулт)` : ""}</td><td>${q.questions ? q.first_try + "/" + q.questions : "—"}</td><td>${q.avg_ms ? (q.avg_ms / 1000).toFixed(1) + " сек" : "—"}${q.guesses ? ` · ⚡${q.guesses}` : ""}</td></tr>`).join("")}</tbody></table>` : ""}
      ${d.quiz_logs?.length ? `<h4>Асуултын хариултын түүх</h4><div class="bk-log" id="anQuizLog"><table class="tbl"><thead><tr><th>Огноо</th><th>Хичээл</th><th>Асуулт</th><th>Хариулт</th><th>Хугацаа</th></tr></thead><tbody></tbody></table></div>` : ""}
      <h4>Хичээл тус бүрээр</h4><table class="tbl"><thead><tr><th>Хичээл</th><th>Идэвхтэй</th><th>Нийт</th><th>Удаа</th><th>Зөрчил</th></tr></thead><tbody>${d.lessons.map((l) => `<tr><td>${esc(l.title)}</td><td>${dur(l.active_sec)}</td><td>${dur(l.total_sec)}</td><td>${l.sessions}</td><td>${l.violations}</td></tr>`).join("") || `<tr><td colspan="5" class="muted">Алга</td></tr>`}</tbody></table>
      <h4>Шалгалтууд</h4><table class="tbl"><thead><tr><th>Огноо</th><th>Шалгалт</th><th>Оноо</th><th>Төлөв</th><th>Зөрчил</th><th></th></tr></thead><tbody>${d.exams.map((a) => `<tr><td>${fmtDate(a.started_at)}</td><td>${esc(d.lesson_titles?.[a.lesson_id] || "")}</td><td>${a.pct}%${a.passed ? " ✓" : ""}</td><td>${a.status === "terminated" ? `<b class="an-bad">Хаагдсан</b> · ${esc(a.reason || "")}` : a.status === "submitted" ? "Өгсөн" : a.status === "expired" ? "Хугацаа хэтэрсэн" : "Явагдаж байна"}</td><td>${a.violations}</td><td>${lastTry.has(a.id) ? `<button class="btn btn-glass btn-sm an-reopen" data-reopen-exam="${esc(a.lesson_id)}" data-reopen-user="${esc(uid)}" title="Дахин өгөх боломж олгоно (+1 оролдлого), суралцагчид мэдэгдэл очно">🔓 Дахин нээх</button>` : ""}</td></tr>`).join("") || `<tr><td colspan="6" class="muted">Алга</td></tr>`}</tbody></table>
      <h4>Үйлдлийн түүх</h4><div id="anStuFeed"></div>`;
    document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="anModal"><div class="modal-card" style="width:min(900px,100%)"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>${html}
      <div class="hero-cta" style="margin:16px 0 0;justify-content:flex-end"><button class="btn btn-glass" data-x="csv">${ico("files", 16)}Excel</button><button class="btn btn-glass" data-x="pdf">${ico("book", 16)}PDF</button><button class="btn btn-gold" data-x="remind">${ico("chat", 16)}Сануулга илгээх</button></div></div></div>`);
    const m = $("#anModal"), sf = makeFeed(`&student=${encodeURIComponent(uid)}`, false); $("#anStuFeed", m).replaceWith(sf.box);
    const qRow = (q) => `<tr class="${q.correct ? "" : "an-wrongq"}"><td>${fmtDate(q.at)}</td><td>${esc(d.lesson_titles?.[q.lesson_id] || "")}</td><td>${esc(q.question)}</td><td>${q.correct ? "✓ Зөв" : "✗ Буруу"}</td><td>${q.ms ? (q.ms / 1000).toFixed(1) + " сек" + (q.ms < 1500 ? " ⚡" : "") : "—"}</td></tr>`;
    if ($("#anQuizLog", m)) scrollRows($("#anQuizLog", m), d.quiz_logs, qRow);
    SG.openModal(m);
    m.addEventListener("click", (e) => {
      if (e.target === m || e.target.closest("[data-close]")) { SG.closeModal(m); setTimeout(() => m.remove(), 300); return; }
      const ro = e.target.closest("[data-reopen-exam]"); if (ro) return reopenExam(ro);
      const b = e.target.closest("[data-x]"); if (!b) return;
      if (b.dataset.x === "csv") download(`/api/me/analytics/export?${qs()}&student=${uid}`, `suragch-${x.name}.csv`);
      if (b.dataset.x === "pdf") printReport("Суралцагчийн тайлан", `<h1>${esc(x.name)}</h1>${html.replace(/<svg[\s\S]*?<\/svg>/, "").replace(/<button[^>]*data-reopen-exam[\s\S]*?<\/button>/g, "").replace('<div id="anStuFeed"></div>', sf.box.querySelector("table").outerHTML).replace(/(id="anQuizLog"[\s\S]*?<tbody>)(<\/tbody>)/, (_, a, b) => a + (d.quiz_logs || []).map(qRow).join("") + b)}`);
      if (b.dataset.x === "remind") remind(uid, x.name);
    });
  };
  // Сануулга: суралцагчид мэдэгдэл очно.
  const remind = (uid, name) => {
    const r = rows.find((x) => x.user.id === uid), cs = r ? r.courses : [];
    const opts = (cs.length ? cs.map((c) => [c.course_id, c.course_title]) : courseList.map((c) => [c.id, c.title]));
    document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="rmModal"><div class="modal-card"><button class="icon-btn modal-x" data-close aria-label="Хаах">${ico("x", 18)}</button>
      <h3 class="h3">${esc(name)}-д сануулга</h3><form class="form" id="rmForm"><label>Сургалт<select name="course">${opts.map(([id, t]) => `<option value="${esc(id)}" ${id === st.course ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
      <div class="find-chips" style="justify-content:flex-start">${["Бусад цонхоо хаагаад хичээлээ анхааралтай үзээрэй.", "Даалгавраа хугацаанд нь хийгээрэй.", "Шалгалтдаа сайн бэлдээрэй, амжилт хүсье!"].map((t) => `<button type="button" data-t="${esc(t)}">${esc(t)}</button>`).join("")}</div>
      <label>Мессеж<textarea name="message" rows="3" maxlength="500" required></textarea></label><p class="form-error" role="alert"></p>
      <div class="hero-cta" style="margin:0;justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Болих</button><button class="btn btn-gold">Илгээх</button></div></form></div></div>`);
    const m = $("#rmModal"), f = $("#rmForm", m); SG.openModal(m); f.message.focus();
    const close = () => { SG.closeModal(m); setTimeout(() => m.remove(), 300); };
    m.addEventListener("click", (e) => { if (e.target === m || e.target.closest("[data-close]")) { e.preventDefault(); close(); } const t = e.target.closest("[data-t]"); if (t) f.message.value = t.dataset.t; });
    f.onsubmit = async (e) => { e.preventDefault();
      try { await api(`/api/me/students/${uid}/remind`, { method: "POST", body: { course_id: f.course.value, message: f.message.value } }); toast("Сануулга илгээгдлээ ✓"); close(); load(); }
      catch (err) { $(".form-error", f).textContent = err.message; } };
  };
  const onClick = (e) => {
    const tr = e.target.closest("tr[data-uid]");
    if (e.target.closest("#anCsv")) { e.preventDefault(); return download(`/api/me/analytics/export?${qs()}`, "angi-tailan.csv"); }
    if (e.target.closest("#anPdf")) return classReport();
    const dd = e.target.closest("[data-an-days]"); if (dd) { st.days = +dd.dataset.anDays; load(); return; }
    const pd = e.target.closest("[data-an-detail]"); if (pd && !e.target.closest("[data-chat-student]")) return detail(pd.dataset.anDetail);
    if (tr && e.target.closest("[data-remind]")) return remind(tr.dataset.uid, $("b", tr).textContent);
    if (tr) return detail(tr.dataset.uid); // мөр хаана ч дарсан дэлгэрэнгүй нээнэ
  };
  const onChange = (e) => { if (e.target.id === "anCourse") { st.course = e.target.value; load(); } if (e.target.id === "anDays") { st.days = +e.target.value; load(); } };
  let stuFindT = 0;
  function onInput(e) {
    if (e.target?.id === "stuFind") { // «Бүх суралцагчид»: серверээс нэрээр
      clearTimeout(stuFindT); const q = e.target.value.trim();
      stuFindT = setTimeout(async () => {
        try { const { items } = await apiList("/api/me/students?limit=200" + (q ? "&q=" + encodeURIComponent(q) : "")); const box = $("#stuList"); if (box) box.innerHTML = items.map(studentMini).join("") || `<p class="muted small">Илэрц алга</p>`; } catch {}
      }, 300);
      return;
    }
    if (e.target?.id !== "anSearch") return;
    if ((data?.total ?? 0) > data?.students.length || st.sq) { // хүснэгт хязгаартай — серверээс хайна
      st.q = e.target.value; clearTimeout(stuFindT);
      stuFindT = setTimeout(() => { st.sq = st.q.trim(); load().catch(() => {}); }, 400);
      return;
    } st.q = e.target.value; const q = st.q.trim().toLowerCase(); $$(".an-table tbody tr[data-uid]").forEach((tr) => (tr.hidden = !!q && !tr.textContent.toLowerCase().includes(q))); }
  main.addEventListener("click", onClick); main.addEventListener("change", onChange); main.addEventListener("input", onInput);
  timer = setInterval(() => { if (!document.hidden && !$(".modal.open")) load().catch(() => {}); }, 60000); // минут тутам (сервер 20 сек кэштэй)
  // Чатаас ирсэн (#students&stu=<id>): тухайн суралцагчийн дэлгэрэнгүйг шууд нээнэ (таб аль хэдийн нээлттэй үед ч)
  const stuHash = () => { const id = new URLSearchParams(location.hash.slice(1)).get("stu"); if (!id) return; history.replaceState(null, "", location.pathname + location.search + "#students"); detail(id).catch?.((x) => toast(x.message, true)); };
  addEventListener("hashchange", stuHash);
  cleanup = () => { clearInterval(timer); main.removeEventListener("click", onClick); main.removeEventListener("change", onChange); main.removeEventListener("input", onInput); removeEventListener("hashchange", stuHash); };
  await load();
  stuHash();
}

/* ---------- Данс: банкны данс холбох, орлого татах (гараар / хуваариар), орлогын статистик ---------- */
const PAY_ST = { pending: ["Хүлээгдэж буй", "chip-amber"], sending: ["Шилжүүлж байна", "chip-amber"], review: ["Шалгаж байна", "chip-amber"], paid: ["Шилжүүлсэн", "chip-teal"], rejected: ["Татгалзсан", "chip-coral"] };
const SCH_HELP = {
  manual: "Доорх «Татах» товчоор хүссэн үедээ орлогоо татна.",
  instant: "Борлуулалт бүрийн дараа үлдэгдлийг автоматаар татах хүсэлт илгээнэ.",
  daily: "Өдөрт нэг удаа үлдэгдлийг автоматаар татна.",
  weekly: "7 хоногт нэг удаа (Даваа гарагаас эхлэн) үлдэгдлийг автоматаар татна.",
  monthly: "Сард нэг удаа (сарын эхэнд) үлдэгдлийг автоматаар татна.",
  quarterly: "Улиралд нэг удаа (1, 4, 7, 10-р сарын эхэнд) үлдэгдлийг автоматаар татна.",
};
const PERIODS = [["day", "Өдрөөр"], ["week", "7 хоногоор"], ["month", "Сараар"], ["quarter", "Улирлаар"]];
const wst = { period: "month" };
async function wallet() {
  const [pay, ps] = await Promise.all([api("/api/me/payout"), loadPlan(true)]);
  const b = pay.balance, a = pay.account, min = pay.min;
  const short = (n) => (n >= 1e9 ? +(n / 1e9).toFixed(2) + " тэрбум₮" : n >= 1e6 ? +(n / 1e6).toFixed(2) + " сая₮" : n ? money(n) : "0₮");
  const bankOf = (k) => pay.banks.find((x) => x.key === k)?.name || k;
  const kpi = (ic, label, value, sub, cls = "") => `<div class="anx-kpi ${cls}"><span class="anx-ic">${ico(ic, 18)}</span><small>${label}</small><b>${short(value)}</b><div class="anx-sub">${sub}</div></div>`;
  const sch = a?.schedule || "manual";
  const tg0 = (n) => (n ? money(n) : "0₮");
  const canDraw = a && b.available >= min;
  main.innerHTML = `<div class="wl">
    ${ps?.contract ? `<section class="anx-card sp-box" id="spBox"><div class="anx-card-head"><h3>${ico("school", 18)}Байгууллагын гэрээ</h3><span class="chip chip-teal">Идэвхтэй</span></div>
      <div class="sp-now"><span class="sp-ic">${ico("school", 20)}</span><div><b>Гэрээгээр — хугацаагүй</b><small>Гүйлгээний шимтгэл <b>${ps.commission_pct}%</b> · файлын сан <b>${ps.storage_mb >= 1024 ? +(ps.storage_mb / 1024).toFixed(1) + " GB" : ps.storage_mb + " MB"}</b>. Нөхцөлийг surgalt.mn-ийн хянагч тогтооно.</small></div></div></section>`
    : ps ? `<section class="anx-card sp-box" id="spBox"><div class="anx-card-head"><h3>${ps.org ? `${ico("school", 18)}Байгууллагын эрх` : `${ico("gear", 18)}Системийн эрх`}</h3>${ps.active ? `<span class="chip ${ps.days_left <= 7 ? "chip-amber" : "chip-teal"}">Идэвхтэй</span>` : `<span class="chip chip-coral">Дууссан</span>`}</div>
      ${planNowHTML(ps)}${planCardsHTML(ps)}${planRulesHTML(ps)}</section>` : ""}
    <div class="anx-kpis">
      ${kpi("money", "Татах боломжтой", b.available, `${b.commission ? "шимтгэл хассан · " : ""}доод дүн ${money(min)}`, "wl-avail")}
      ${kpi("chart", "Нийт борлуулалт", b.earned, b.commission ? `платформын шимтгэл ${b.commission_pct}% · −${tg0(b.commission)}` : "бүх төлөгдсөн борлуулалт")}
      ${kpi("clock", "Хүлээгдэж буй", b.pending, "данс руу шилжихийг хүлээж буй")}
      ${kpi("repeat", "Данс руу шилжсэн", b.paid, "нийт татсан")}
    </div>

    <div class="wl-grid">
      <section class="anx-card"><div class="anx-card-head"><h3>${ico("lock", 18)}Орлого хүлээн авах данс</h3>${a ? `<span class="chip chip-teal">Холбогдсон</span>` : `<span class="chip chip-amber">Холбоогүй</span>`}</div>
        <form class="form wl-form" id="wlAcct">
          <div class="form-row"><label>Банк<select name="bank" required><option value="">— Банкаа сонгоно уу —</option>${pay.banks.map((x) => `<option value="${esc(x.key)}" ${a?.bank === x.key ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>
          <label>Дансны дугаар<input name="account_no" required inputmode="numeric" autocomplete="off" maxlength="34" placeholder="ж: 5000123456 эсвэл MN…" value="${esc(a?.account_no || "")}"></label></div>
          <label>Данс эзэмшигчийн нэр<input name="account_name" required maxlength="100" placeholder="Банкинд бүртгэлтэй нэрээр (ж: Бат Болд)" value="${esc(a?.account_name || "")}"></label>
          <div class="wl-sch"><span class="wl-lbl">Татах хуваарь</span>
            <div class="anx-seg wl-seg" role="radiogroup" aria-label="Татах хуваарь">${pay.schedules.map((x) => `<button type="button" role="radio" data-sch="${x.key}" aria-pressed="${x.key === sch}" aria-checked="${x.key === sch}">${esc(x.name)}</button>`).join("")}</div>
            <p class="muted small" id="wlSchHelp">${SCH_HELP[sch]}</p></div>
          <div><button class="btn btn-gold btn-sm">${a ? "Хадгалах" : "Данс холбох"}</button></div>
        </form></section>

      <section class="anx-card wl-draw"><div class="anx-card-head"><h3>${ico("money", 18)}Орлого татах</h3></div>
        <p class="wl-big"><small>Татах боломжтой</small><b>${tg0(b.available)}</b></p>
        ${b.commission ? `<dl class="wl-calc"><div><dt>Нийт борлуулалт</dt><dd>${tg0(b.earned)}</dd></div><div><dt>Платформын шимтгэл (${b.commission_pct}%)</dt><dd>−${tg0(b.commission)}</dd></div><div class="sum"><dt>Цэвэр орлого</dt><dd>${tg0(b.net)}</dd></div>${b.paid ? `<div><dt>Данс руу шилжсэн</dt><dd>−${tg0(b.paid)}</dd></div>` : ""}${b.pending ? `<div><dt>Хүлээгдэж буй</dt><dd>−${tg0(b.pending)}</dd></div>` : ""}<div class="sum"><dt>Татах боломжтой</dt><dd>${tg0(b.available)}</dd></div></dl>` : ""}
        ${a ? `<p class="muted small">${esc(bankOf(a.bank))} · ${esc(a.account_no)} · ${esc(a.account_name)}</p>` : `<p class="muted small">Эхлээд орлого хүлээн авах дансаа холбоно уу.</p>`}
        <form class="wl-drawf" id="wlDraw">
          <input name="amount" type="number" min="${min}" max="${b.available}" step="1" inputmode="numeric" placeholder="${b.available ? `Бүгд: ${b.available}` : "0"}" aria-label="Татах дүн (₮)" ${canDraw ? "" : "disabled"}>
          <button class="btn btn-gold" ${canDraw ? "" : "disabled"}>${ico("out", 16)}Татах</button>
        </form>
        <p class="muted small">${!a ? "" : b.available < min ? `Үлдэгдэл ${money(min)}-д хүрмэгц татах боломжтой.` : "Дүнгээ хоосон орхивол бүх үлдэгдлийг татна."} Хүсэлтийг платформ шалгаж таны данс руу шилжүүлнэ — шилжмэгц мэдэгдэл очно.</p>
      </section>
    </div>

    <section class="anx-card" id="wlStats"><div class="anx-card-head"><h3>${ico("chart", 18)}Орлогын статистик</h3>
      <div class="anx-seg" role="group" aria-label="Хугацаа">${PERIODS.map(([k, t]) => `<button type="button" data-per="${k}" aria-pressed="${k === wst.period}">${t}</button>`).join("")}</div></div>
      <div id="wlStatsBody"><div class="pw-load"><span class="loader"></span></div></div></section>

    <section class="anx-card"><div class="anx-card-head"><h3>${ico("list", 18)}Татсан түүх</h3>${pay.payouts.length ? `<span class="muted small">${pay.payouts.length} хүсэлт</span>` : ""}</div>
      ${pay.payouts.length ? `<div class="an-table-wrap"><table class="tbl"><thead><tr><th>Огноо</th><th>Дүн</th><th>Данс</th><th>Төрөл</th><th>Төлөв</th></tr></thead><tbody>
        ${pay.payouts.map((p) => `<tr><td class="muted">${fmtDate(p.created_at)}</td><td><strong>${money(p.amount)}</strong></td><td>${esc(bankOf(p.bank))} · ${esc(p.account_no)}</td><td>${p.auto ? "Хуваариар" : "Гараар"}</td>
          <td><span class="chip ${PAY_ST[p.status]?.[1] || ""}">${PAY_ST[p.status]?.[0] || esc(p.status)}</span>${p.note && p.status !== "review" && p.status !== "sending" ? `<div class="muted small">${esc(p.note)}</div>` : ""}</td></tr>`).join("")}</tbody></table></div>`
        : `<div class="anx-empty">${ico("money", 28)}<p>Одоогоор орлого татаагүй байна.</p></div>`}</section>
  </div>`;

  if (ps) bindPlanBuy($("#spBox", main), () => wallet());
  // Хуваарь сонгох
  let pick = sch;
  $$("[data-sch]", main).forEach((btn) => btn.addEventListener("click", () => {
    pick = btn.dataset.sch;
    $$("[data-sch]", main).forEach((x) => { const on = x === btn; x.setAttribute("aria-pressed", on); x.setAttribute("aria-checked", on); });
    $("#wlSchHelp").textContent = SCH_HELP[pick] || "";
  }));
  $("#wlAcct").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, btn = $("button.btn-gold", f); btn.disabled = true;
    try {
      await api("/api/me/payout/account", { method: "PUT", body: { bank: f.bank.value, account_no: f.account_no.value, account_name: f.account_name.value, schedule: pick } });
      toast(a ? "Дансны мэдээлэл хадгалагдлаа ✓" : "Данс холбогдлоо ✓"); wallet();
    } catch (x) { toast(x.message, true); btn.disabled = false; }
  });
  $("#wlDraw").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, btn = $("button", f), amount = Math.round(+f.amount.value || 0);
    if (!confirm(`${money(amount || b.available)}-ийг ${bankOf(a.bank)} ${a.account_no} руу татах уу?`)) return;
    btn.disabled = true;
    try { await api("/api/me/payout/withdraw", { method: "POST", body: { amount } }); toast("Татах хүсэлт илгээгдлээ ✓"); wallet(); }
    catch (x) { toast(x.message, true); btn.disabled = false; }
  });

  // Статистик: график + эх сурвалж, хамгийн их орлоготой сургалт/ном, хичээл, бүлэг.
  const bars = (rows, empty) => {
    const mx = Math.max(1, ...rows.map((x) => x.amount));
    return rows.length ? `<ul class="vs-bars wl-bars">${rows.map((x) => `<li title="${esc(x.label)}${x.sub ? " · " + esc(x.sub) : ""}: ${money(x.amount)} · ${x.count} борлуулалт"><span>${esc(x.label)}${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</span><i style="width:${x.amount / mx * 100}%"></i><b>${short(x.amount)}</b></li>`).join("")}</ul>`
      : `<p class="muted small" style="margin:0">${empty}</p>`;
  };
  const chart = (series) => {
    const mx = Math.max(0, ...series.map((d) => d.amount));
    if (!mx) return `<div class="anx-empty">${ico("chart", 28)}<p>Энэ хугацаанд борлуулалт бүртгэгдээгүй байна.</p></div>`;
    const top = [1, 2, 5].flatMap((m) => [1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9].map((p) => m * p)).sort((x, y) => x - y).find((x) => x >= mx) || mx;
    const mid = series[Math.floor((series.length - 1) / 2)];
    return `<div class="anx-chart" role="img" aria-label="Хугацаа бүрийн орлого">
      <div class="anx-y" aria-hidden="true"><span>${short(top)}</span><span>${short(top / 2)}</span><span>0</span></div>
      <div class="anx-plot"><div class="anx-cols">${series.map((d) => `<div class="anx-col" title="${esc(d.label)}: ${money(d.amount)} · ${d.count} борлуулалт"><i class="ac" style="height:${d.amount / top * 100}%"></i></div>`).join("")}</div></div>
      <div class="anx-x" aria-hidden="true"><span>${esc(series[0].label)}</span><span>${esc(mid.label)}</span><span>${esc(series[series.length - 1].label)}</span></div></div>`;
  };
  const WIN = { day: "сүүлийн 30 хоног", week: "сүүлийн 12 долоо хоног", month: "сүүлийн 12 сар", quarter: "сүүлийн 8 улирал" };
  const loadStats = async () => {
    const box = $("#wlStatsBody"); if (!box) return;
    let d; try { d = await api("/api/me/earnings?period=" + wst.period); } catch (x) { box.innerHTML = `<p class="form-error">${esc(x.message)}</p>`; return; }
    const best = d.series.reduce((m, x) => (x.amount > m.amount ? x : m), d.series[0]);
    const diff = d.prev_total ? Math.round((d.total - d.prev_total) / d.prev_total * 100) : null;
    box.innerHTML = `<div class="anx-chart-sum">
        <span><b>${money(d.total)}</b>${WIN[d.period]}</span>
        <span><b>${d.count}</b>борлуулалт</span>
        <span><b>${d.count ? money(Math.round(d.total / d.count)) : "—"}</b>дундаж үнэ</span>
        <span><b>${best.amount ? esc(best.label) : "—"}</b>хамгийн их орлоготой</span>
        ${diff === null ? "" : `<span><b class="${diff >= 0 ? "wl-up" : "wl-down"}">${diff >= 0 ? "▲" : "▼"} ${Math.abs(diff)}%</b>өмнөх ижил хугацаанаас</span>`}</div>
      ${chart(d.series)}
      <div class="wl-split">
        <div><h4>${ico("courses", 16)}Хамгийн их орлоготой</h4>${bars(d.top_items, "Борлуулалт алга")}</div>
        <div><h4>${ico("target", 16)}Орлогын эх сурвалж</h4>${bars(d.by_kind, "Борлуулалт алга")}</div>
        <div><h4>${ico("text", 16)}Хичээлээр</h4>${bars(d.top_lessons, "Дангаар зарагдсан хичээл алга")}</div>
        <div><h4>${ico("list", 16)}Бүлгээр</h4>${bars(d.top_sections, "Бүлэгтэй хичээл зарагдаагүй")}<p class="muted small wl-note">Сургалтын багцын орлого тодорхой хичээл, бүлэгт хуваагдахгүй тул энд дангаар худалдсан хичээлүүд л тооцогдоно.</p></div>
      </div>`;
  };
  $$("[data-per]", main).forEach((btn) => btn.addEventListener("click", () => {
    wst.period = btn.dataset.per;
    $$("[data-per]", main).forEach((x) => x.setAttribute("aria-pressed", x === btn));
    loadStats();
  }));
  loadStats();
}

/* ---------- Суралцагч ---------- */
async function learning() {
  const h = await api("/api/me/home");
  main.innerHTML = panel(`<div class="panel-head"><h2>Миний сургалтууд</h2><a class="btn btn-ghost btn-sm" href="/">Нүүр хуудас</a></div><div class="course-grid">${h.courses.map((c, i) => `
    <a class="course-card tilt" href="/c/${esc(c.course.id)}" style="--h:${hueOfName(c.course.title)}"><div class="course-art${c.course.cover && SG.coverKind(c.course.cover) !== "embed" ? " has-cv" : ""}">${SG.coverKind(c.course.cover) === "embed" ? "" : SG.coverHTML(c.course.cover, true)}<span class="course-num">${String(i + 1).padStart(2, "0")}</span><span class="glare"></span></div>
    <div class="course-body"><h3>${esc(c.course.title)}</h3><div class="course-meta"><span>${c.course.lesson_count} хичээл</span><span class="price free">▶ Үргэлжлүүлэх</span></div></div></a>`).join("") || `<div class="empty">Та одоогоор сургалтад элсээгүй байна</div>`}</div>`);
}

dispatchEvent(new Event("studio-ready"));
})();
