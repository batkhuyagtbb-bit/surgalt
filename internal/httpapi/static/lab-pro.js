/* surgalt.mn — мэргэжлийн түвшний 3D үзүүлэгч (window.SGPro): /lab-ийн туршилтад (lab.js) зүсэлттэй, x-ray бүрхүүлтэй,
   хөдөлгөөнт механизм, задлах–угсрах загварыг студийн чанараар харуулна.
   Сан: vendor/lab3d-r187.min.js → window.SG3D (three r187 — lab.js-ийн r128 THREE-ээс ТУСДАА; postprocessing, N8AO,
   camera-controls, troika-three-text, tween.js). lab.js: SF {p3d, prok, pro}, SD {prok: "p3d", pro: "prok"}.
   SGPro.view(X, …) дуудахад үзүүлэгч 3D талбайг (.lab-stage) бүхэлд нь эзэлж, r128 өрөөний рендер зогсоно (X._pro);
   хажуугийн самбар (params, actions, chart, read, steps), inst.tick хэвээр. Туршилт солигдох/хаагдахад dispose (lab.js ч дуудна).

   ─── API ───────────────────────────────────────────────────────────────────────────────────────────────────
   const V = SGPro.view(X, opts)  — синхрон; фонт ачаалагдмагц шошго гарна
     opts: {title, bg: [дээд hex, доод hex], pattern(ctx, w, h) (арын фоны бүдэг хээ, CSS px), onPlay(bool), playing, help (HTML)}
   V.THREE · V.scene · V.camera · V.cc (CameraControls) · V.renderer (бүх үзүүлэгч хуваалцана — бүү dispose хий) · V.root (1 = 1 м)
   V.quality "hi" | "lo" · V.playing (унших/бичих — onPlay дуудахгүй)
   V.M.paint(hex, {rough, metal, clear}) · metal(hex, rough) · steel() · alu() · chrome() · cast(hex) · rubber() · plastic(hex, rough)
       glass({tint, opacity}) · emissive(hex, intensity) · ghost(hex, opacity) · gas(hex, opacity)  (ghost/gas/emissive — шинэ инстанс)
   V.label(text, target, {off, size, px, prio, color, bg, bgOpacity, line, group, bold}) → {set(text), show(b), obj, remove()}
       size — үсгийн өндөр метрээр (анхдагч 0.06), дэлгэцэн дээр 11–16 px-д (жижиг дэлгэцэд 10–13) барина; px — яг пиксел.
       Давхцсан шошгоос prio өндөр, дараа нь ойрынх нь харагдана.
   V.labels(b) · V.labelGroup(group, b) · V.views([{k, n, pos, target}]) · V.fly(k | {pos, target}, sec = 1.2) → Promise
   V.tween(obj, to, sec, ease = "inout") → Promise · V.onFrame(fn(dt, t)) → off() · V.pick(fn(obj | null, e))
   V.drag(fn(phase, obj, p, e), {plane: "ground" | "view"}) — phase: "start" (false буцаавал чирэхгүй) | "move" | "end" |
       "cancel" (pointercancel — систем таслав; эд ангийг буцааж болно) · V.highlight(obj | [obj] | null) · V.toWorld(obj) · V.screenDist(a, b)
   V.inst(geom, mat, matrices) · V.merge(geoms) · V.ground(o | false) · V.confetti([x,y,z]) · V.hud(html | null, "tl"|"tr"|"bl"|"br"|"tc"|"bc")
   V.audio.engine({on, rpm, load}) · V.audio.click() · V.dispose()
   V.dom — 3D талбайн элемент (.sgp-view, position: relative): туршилт өөрийн HTML давхарга (самбар, карт)-ыг энд нэмнэ; dispose-д хамт устна
   V.background([дээд hex, доод hex]) — фоны градиентийг ажиллаж байхад солино (opts.bg-тэй ижил хэлбэр)
   V.fx({ao: {intensity, radius}, bloom: {intensity}, outline: {color, strength}}) — hi горимын дамжуулах шугамыг тохируулна
       (lo-д нөлөөгүй, чанар солигдоход хадгалагдана); утга буцаана — одоогийн тохиргоо
   V.labelAvoid(fn | null) — fn() → [[x0, y0, x1, y1], …] (3D талбайн CSS px): эдгээр тэгш өнцөгттэй (нээлттэй самбар, карт)
       давхцсан шошгыг шугамтай нь нуух — шошго HTML самбарын дээр/доор харагдахгүй
   V.idle(fn | null) — fn() true буцаавал (камер хөдлөөгүй, нисэлт/хэмжээ өөрчлөлтгүй үед) кадрыг зурахгүй: хөдөлгөөнгүй
       үзэгдэлд GPU, батарей хэмнэнэ (секунд тутам нэг удаа заавал зурна). V.wake() — дараагийн кадрыг заавал зурна
   SGPro.asset("anat/manifest.json") — static файлын хаяг (lab-pro.js-ийн ?v= хувилбартай: кэш шинэчлэгдэнэ)
   SGPro.pattern.grid / blueprint — opts.pattern-д бэлэн хээ · SGPro.release() — бүх GPU нөөцийг чөлөөлнө (lab.js closeNow)
   ─────────────────────────────────────────────────────────────────────────────────────────────────────────── */
(() => {
"use strict";
if (window.SGPro) return;
const G = window.SG3D;
const ME = document.currentScript?.src || "";
const BASE = ME ? ME.slice(0, ME.lastIndexOf("/") + 1) : "/static/";
let VER = ""; try { VER = new URL(ME).searchParams.get("v") || ""; } catch {}
const asset = (p) => BASE + p + (VER ? "?v=" + encodeURIComponent(VER) : "");
const DEV = window.SGLabDev === true || /[?&]labdev\b/.test(location.search);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { if (v == null || v === "") localStorage.removeItem(k); else localStorage.setItem(k, v); } catch {} };
const reduceMotion = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
const coarse = () => { try { return matchMedia("(pointer: coarse)").matches; } catch { return false; } };
const UA = navigator.userAgent, inWebView = /; wv\)/.test(UA) || (/iPhone|iPad|iPod/.test(UA) && !/Safari\//.test(UA));

/* ---------- фонт: зөвхөн локал (troika-гийн CDN fallback руу хэзээ ч хандахгүй) ---------- */
const FONT = { r: asset("vendor/fonts/Manrope_400Regular.ttf"), b: asset("vendor/fonts/Manrope_700Bold.ttf") };
if (G) try { G.configureTextBuilder({ useWorker: false, defaultFontURL: FONT.r, unicodeFontsURL: BASE + "vendor/fonts/" }); } catch {}
// Manrope-ийн глифийн хүрээ (cmap): эндээс гадуурх тэмдэгтийг troika fallback фонтоор хайхгүйн тулд орлуулж/хасна
const GLY = "d 20-7e a0-113 116-12b 12e-131 134-137 139-13e 141-148 14a-14d 150-17e 192 1a0-1a1 1af-1b0 218-21b 259 2c6-2c7 2d8-2dd 374-375 37e 384-38a 38c 38e-3a1 3a3-3ce 400-45f 490-491 4ae-4af 4ba-4bb 4e8-4e9 1e80-1e85 1e9e 1ea0-1ef9 2011 2013-2014 2018-201a 201c-2022 2026 2030 2039-203a 2044 2060 2070 2074-2079 2080-2089 20a3 20a9-20ac 20ae 20b1 20b4 20b9-20ba 20bd 20bf 2116 2122 2190-2193 21b5 2202 2205 220f 2211-2212 2215 221a 221e 222b 2248 2260 2264-2265 25ca"
  .split(" ").map((r) => r.split("-").map((x) => parseInt(x, 16))).map(([a, b = a]) => [a, b]);
function hasGlyph(c) {
  if (c === 10) return true;
  let lo = 0, hi = GLY.length - 1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (c < GLY[m][0]) hi = m - 1; else if (c > GLY[m][1]) lo = m + 1; else return true; }
  return false;
}
const SUBST = { "∆": "Δ", "Ω": "Ω", "∙": "·", "⋅": "·", "′": "'", "″": "\"", "↔": "–", "⇒": "→", "⇔": "–", "∼": "~", "\t": " ", "\u00ad": "" };
function glyphSafe(s) { let o = ""; for (const ch of String(s ?? "")) o += hasGlyph(ch.codePointAt(0)) ? ch : SUBST[ch] ?? ""; return o; }

/* ---------- HTML ариутгал (help, hud): зөвшөөрсөн шошго, аюулгүй атрибут; бусдыг задалж текстийг үлдээнэ ---------- */
const H_TAGS = new Set("B STRONG I EM U S SMALL SUB SUP BR SPAN DIV P UL OL LI KBD CODE BUTTON PROGRESS METER H4 H5 HR TABLE THEAD TBODY TR TD TH".split(" "));
const H_DROP = /^(SCRIPT|STYLE|TEMPLATE|IFRAME|FRAME|OBJECT|EMBED|SVG|MATH|LINK|META|BASE|FORM|INPUT|TEXTAREA|SELECT|OPTION|NOSCRIPT|NOEMBED|XMP|IMG|PICTURE|VIDEO|AUDIO|SOURCE|CANVAS|DIALOG)$/i;
const H_CSS = new Set(["color", "background", "background-color", "font-weight", "font-style", "text-decoration", "white-space", "width", "opacity", "text-align"]);
function cleanStyle(v) {
  if (!v || !/^[a-z0-9#%.,:;()\s-]*$/i.test(v) || /url|expression|image|@|\\|var\(/i.test(v)) return "";
  return v.split(";").map((d) => d.split(":")).filter((d) => d.length === 2 && H_CSS.has(d[0].trim().toLowerCase())).map((d) => d[0].trim().toLowerCase() + ":" + d[1].trim()).join(";");
}
function cleanInto(box, html) {
  const t = document.createElement("template"); t.innerHTML = html == null ? "" : String(html);
  const walk = (n) => { for (const c of [...n.childNodes]) {
    if (c.nodeType === 3) continue;
    if (c.nodeType !== 1 || H_DROP.test(c.tagName)) { c.remove(); continue; }
    walk(c);
    const tag = c.tagName.toUpperCase();
    if (!H_TAGS.has(tag)) { c.replaceWith(...c.childNodes); continue; }
    const e = document.createElement(tag.toLowerCase());
    for (const a of [...c.attributes]) {
      const n = a.name.toLowerCase(), v = a.value;
      if (n === "class") { const cls = v.split(/\s+/).filter((x) => /^[a-z][\w-]{0,40}$/i.test(x)).join(" "); if (cls) e.className = cls; }
      else if (/^data-[a-z0-9-]{1,32}$/.test(n) || n === "aria-label" || n === "title") e.setAttribute(n, v.slice(0, 300));
      else if (n === "role" && /^(status|note|img|group|list|listitem|timer)$/.test(v)) e.setAttribute(n, v);
      else if ((n === "value" || n === "max" || n === "min") && (tag === "PROGRESS" || tag === "METER") && /^-?\d+(\.\d+)?$/.test(v)) e.setAttribute(n, v);
      else if ((n === "colspan" || n === "rowspan") && /^\d{1,2}$/.test(v)) e.setAttribute(n, v);
      else if (n === "disabled" && tag === "BUTTON") e.disabled = true;
      else if (n === "style") { const s = cleanStyle(v); if (s) e.setAttribute("style", s); }
    }
    if (tag === "BUTTON") e.type = "button";
    e.append(...c.childNodes); c.replaceWith(e);
  } };
  walk(t.content); box.replaceChildren(t.content);
  return box;
}

/* ---------- дүрс (lucide хэв маяг) ---------- */
const ICO = {
  vol: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',
  mute: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>',
  play: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
  pause: '<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>',
  home: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
  views: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  full: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
  unfull: '<path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
};
const svg = (n, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n]}</svg>`;

/* ---------- загвар (CSS) — анх view() дуудахад нэг удаа ---------- */
const CSS = `
.lab-stage.lab-pro-on>:is(.lab-cv,.lab-lbls,.lab-tip,.lab-views,.lab-tools3d,.lab-hint,.lab-nogl){display:none!important}
.sgp{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;background:#2e5470;color:#fff;overflow:hidden;
  font:600 13px/1.35 Manrope,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
.sgp *{box-sizing:border-box}
.sgp[hidden],.sgp [hidden]{display:none!important}
.sgp.sgp-max{position:fixed;inset:0;z-index:2450}
.sgp-bar{flex:none;position:relative;z-index:5;display:flex;align-items:center;gap:6px;min-height:46px;padding:4px 6px 4px 14px;
  background:linear-gradient(90deg,#123352,#1c5480 55%,#2a6c9d);box-shadow:inset 0 -1px 0 rgba(255,255,255,.08),0 2px 12px -4px rgba(0,0,0,.45)}
.sgp-ttl{flex:1 1 auto;min-width:0;font-weight:800;font-size:14px;letter-spacing:-.005em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 2px rgba(0,0,0,.25)}
.sgp-tools{flex:none;display:flex;align-items:center;gap:2px}
.sgp-b{display:inline-grid;place-items:center;width:38px;height:38px;padding:0;border:0;border-radius:10px;background:transparent;color:#e3eef8;cursor:pointer;font:inherit;transition:background .15s,color .15s;touch-action:manipulation}
.sgp-b:hover{background:rgba(255,255,255,.14);color:#fff}
.sgp-b[aria-pressed="true"],.sgp-b[aria-expanded="true"]{background:rgba(255,255,255,.22);color:#fff}
.sgp :focus-visible{outline:2px solid #ffd166;outline-offset:1px}
.sgp-snd{position:relative;display:flex}
.sgp-vol{position:absolute;left:50%;top:100%;z-index:7;padding-top:6px;transform:translateX(-50%);visibility:hidden;opacity:0;transition:opacity .15s,visibility 0s linear .15s}
.sgp-snd.on:is(:hover,:focus-within,.peek) .sgp-vol{visibility:visible;opacity:1;transition:opacity .15s}
.sgp-vol label{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 12px 8px;border-radius:12px;background:#0f2740;box-shadow:0 12px 28px -10px rgba(0,0,0,.6);font-size:11.5px;color:#cfe0f0;white-space:nowrap}
.sgp-vol input{width:118px;accent-color:#ffd166;cursor:pointer}
.sgp-view{position:relative;flex:1 1 auto;min-height:0;overflow:hidden}
.sgp-bg,.sgp-cv{position:absolute;inset:0;display:block;width:100%;height:100%}
.sgp-cv{touch-action:none;outline:0}
.sgp-cv:focus-visible{outline:2px solid #ffd166;outline-offset:-3px}
.sgp-hud{position:absolute;z-index:4;max-width:min(340px,calc(100% - 20px));padding:8px 12px;border-radius:12px;background:rgba(8,22,40,.74);color:#f8fafc;font-size:13px;font-weight:600;line-height:1.4;pointer-events:none;box-shadow:0 10px 24px -12px rgba(0,0,0,.6)}
.sgp-hud.tl{left:10px;top:10px}.sgp-hud.tr{right:10px;top:10px}.sgp-hud.bl{left:10px;bottom:10px}.sgp-hud.br{right:10px;bottom:10px}
.sgp-hud.tc{left:50%;top:10px;transform:translateX(-50%)}.sgp-hud.bc{left:50%;bottom:10px;transform:translateX(-50%)}
.sgp-hud b,.sgp-hud strong{color:#ffd166}
.sgp-hud :is(button,[data-hit]){pointer-events:auto}
.sgp-hud button{min-height:36px;margin:6px 4px 0 6px;padding:6px 12px;border:0;border-radius:10px;background:#ffd166;color:#1d2a38;font:inherit;font-weight:800;cursor:pointer}
.sgp-hud progress{width:100%;height:6px;accent-color:#ffd166}
.sgp-msg{position:absolute;left:50%;top:50%;z-index:6;transform:translate(-50%,-50%);width:max-content;max-width:min(440px,calc(100% - 32px));padding:14px 16px;border-radius:14px;background:rgba(8,20,36,.88);color:#f1f5f9;font-weight:600;text-align:center;line-height:1.5}
.sgp-note{position:absolute;left:50%;bottom:14px;z-index:6;transform:translateX(-50%);max-width:calc(100% - 24px);padding:7px 12px;border-radius:10px;background:rgba(8,20,36,.84);color:#e2e8f0;font-size:12px;pointer-events:none;transition:opacity .3s}
.sgp-pop{position:absolute;z-index:8;min-width:196px;max-width:min(360px,calc(100% - 16px));max-height:calc(100% - 16px);overflow:auto;padding:6px;border-radius:14px;
  background:#fff;color:#0f172a;box-shadow:0 18px 44px -12px rgba(2,8,23,.6);font-weight:500;font-size:13px;-webkit-user-select:text;user-select:text}
.sgp-pop [role=menuitem]{display:flex;align-items:center;gap:8px;width:100%;min-height:38px;padding:7px 10px;border:0;border-radius:9px;background:transparent;color:#0f172a;font:inherit;font-weight:700;text-align:left;cursor:pointer}
.sgp-pop [role=menuitem]:hover,.sgp-pop [role=menuitem]:focus-visible{background:#e8f0fb;outline:0}
.sgp-pop [role=menuitem] i{display:inline-grid;place-items:center;min-width:20px;height:20px;border-radius:6px;background:#e2e8f0;color:#334155;font-style:normal;font-size:11px;font-weight:800}
.sgp-help{padding:6px 8px 4px}
.sgp-help h4{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 6px;font-size:14.5px;font-weight:800}
.sgp-help h5{margin:12px 0 4px;font-size:12px;font-weight:800;color:#475569;text-transform:uppercase;letter-spacing:.04em}
.sgp-help p{margin:0 0 6px;line-height:1.5}
.sgp-help ul{margin:0;padding-left:18px;line-height:1.55}
.sgp-help kbd{display:inline-block;min-width:20px;padding:0 5px;border:1px solid #cbd5e1;border-bottom-width:2px;border-radius:5px;background:#f8fafc;font:700 11px/18px ui-monospace,Menlo,Consolas,monospace;text-align:center}
.sgp-help .sgp-x{width:32px;height:32px;color:#475569}
.sgp-help .sgp-x:hover{background:#eef2f7;color:#0f172a}
.sgp-q{display:flex;flex-direction:column;gap:2px}
.sgp-q label{display:flex;align-items:center;gap:8px;min-height:34px;padding:4px 6px;border-radius:8px;cursor:pointer}
.sgp-q label:hover{background:#f1f5f9}
.sgp-q input{accent-color:#1c5480;width:16px;height:16px}
.sgp-stats{position:absolute!important;left:6px!important;bottom:6px!important;top:auto!important;z-index:6!important}
@media (max-width:560px){
  .sgp-bar{min-height:42px;padding:3px 3px 3px 10px;gap:2px}
  .sgp-b{width:36px;height:36px;border-radius:9px}
  .sgp-ttl{font-size:13px}
  .sgp-hud{font-size:12px;padding:6px 10px}
  .sgp-pop{max-width:calc(100% - 12px)}
}
@media (prefers-reduced-motion:reduce){.sgp-b,.sgp-vol,.sgp-note{transition:none}}
`;
let cssDone = false;
function addCSS() { if (cssDone) return; cssDone = true; const s = document.createElement("style"); s.id = "sgp-css"; s.textContent = CSS; document.head.append(s); }

/* ---------- хуваалцсан renderer (нэг WebGL2 контекст — нээж хаахад контекст өсөхгүй) ---------- */
const K = { ren: null, cv: null, env: null, glOK: null, lost: false, cur: null, gpu: "" };
function makeEnv(ren) {
  const T = G.THREE, pm = new T.PMREMGenerator(ren), env = pm.fromScene(new G.RoomEnvironment(), 0.04).texture; pm.dispose(); return env;
}
function getRenderer() {
  if (K.ren) return K.ren;
  if (K.glOK === false || !G) return null;
  const T = G.THREE, cv = document.createElement("canvas");
  cv.className = "sgp-cv"; cv.tabIndex = 0; cv.setAttribute("role", "img");
  let gl = null;
  try { gl = cv.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, depth: true, stencil: false, powerPreference: "high-performance" }); } catch {}
  if (!gl) { K.glOK = false; return null; }
  let ren;
  try { ren = new T.WebGLRenderer({ canvas: cv, context: gl, antialias: true, alpha: true, premultipliedAlpha: true }); }
  catch (err) { console.error(err); K.glOK = false; return null; }
  ren.outputColorSpace = T.SRGBColorSpace;
  ren.setClearColor(0x000000, 0);
  ren.shadowMap.type = T.PCFShadowMap;
  ren.localClippingEnabled = true; // зүсэлт (material.clippingPlanes)
  try { const ext = gl.getExtension("WEBGL_debug_renderer_info"); K.gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch {}
  try { K.env = makeEnv(ren); } catch (err) { console.error(err); K.env = null; }
  // release() дараах forceContextLoss-ийн үйл явдал асинхрон ирдэг: хуучин canvas-ийнх бол шинэ контекстод нөлөөлөхгүй
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (K.cv !== cv) return; K.lost = true; K.cur?._lost(true); });
  cv.addEventListener("webglcontextrestored", () => {
    if (K.cv !== cv) return;
    K.lost = false;
    try { K.env?.dispose(); K.env = makeEnv(ren); } catch { K.env = null; }
    K.cur?._lost(false);
  });
  K.ren = ren; K.cv = cv; K.glOK = true; K.lost = false;
  return ren;
}
function release() {
  if (K.cur) try { K.cur.dispose(); } catch {}
  if (K.ren) { try { K.env?.dispose(); K.ren.dispose(); K.ren.forceContextLoss(); } catch {} }
  K.ren = null; K.cv = null; K.env = null; K.glOK = null; K.lost = false;
  if (AU.ctx) { try { AU.ctx.close(); } catch {} AU.ctx = null; AU.n = null; }
  AU.on = false; // дараагийн нээлтэд дуу унтраалттай (toolbar-ийн дүрстэй тохирно)
}
// Эхний чанар: localStorage sg_pro_q (тусламжийн цэснээс) эсвэл төхөөрөмжөөр — утас, сул/программ GPU, хэмнэлтийн горим → lo
function autoQuality() {
  const small = Math.min(screen.width || 9999, screen.height || 9999) < 700;
  if ((coarse() && small) || (navigator.deviceMemory || 8) < 4 || navigator.connection?.saveData) return "lo";
  if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mali-[GT]?[2-7]\d\b|Adreno \(TM\) [2-5]\d\d|PowerVR|Intel\(R\) HD Graphics [2-5]\d{3}\b/i.test(K.gpu)) return "lo";
  return "hi";
}

/* ---------- дуу (WebAudio синтез) — нэг AudioContext бүх үзүүлэгчид, анх унтраалттай ---------- */
const AU = { ctx: null, n: null, on: false, vol: clamp(+(lsGet("sg_pro_vol") ?? 0.6) || 0, 0, 1), eng: { on: false, rpm: 0, load: 0 } };
function audioInit() {
  if (AU.ctx) return AU.ctx;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  let ctx; try { ctx = new AC(); } catch { return null; }
  const sr = ctx.sampleRate, R0 = 1200, cyc = (60 / R0) * 2, NC = 12, len = Math.round(sr * cyc * NC);
  // 4 цилиндрийн асаалтын импульс (1-3-4-2, 180° тутам), бага зэрэг санамсаргүй — 12 мөчлөг давтагдана; эргэлтээр playbackRate
  const buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0), cylA = [1, 0.9, 0.96, 0.86];
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < NC * 4; k++) {
    const t0 = k * cyc / 4 + (rnd() - 0.5) * 0.0008, a = cylA[k % 4] * (0.82 + rnd() * 0.18), i0 = Math.round(t0 * sr);
    for (let i = 0, n = Math.round(0.034 * sr); i < n; i++) {
      const t = i / sr, env = Math.exp(-t / 0.0062) * (1 - Math.exp(-t / 0.0004));
      const s = env * a * (0.58 * Math.sin(2 * Math.PI * 92 * t) + 0.22 * Math.sin(2 * Math.PI * 211 * t + 1.3) + 0.3 * (rnd() * 2 - 1));
      d[(i0 + i + len) % len] += s;
    }
  }
  for (let i = 0; i < len; i++) d[i] += 0.07 * Math.sin(2 * Math.PI * (R0 / 120) * (i / sr)); // тахир голын хагас эрэмбийн гуугиа
  let pk = 0; for (let i = 0; i < len; i++) pk = Math.max(pk, Math.abs(d[i])); for (let i = 0; i < len; i++) d[i] *= 0.9 / (pk || 1);
  const nb = ctx.createBuffer(1, sr, sr), nd = nb.getChannelData(0); for (let i = 0; i < sr; i++) nd[i] = rnd() * 2 - 1;
  const master = ctx.createGain(); master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  master.connect(comp); comp.connect(ctx.destination);
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 600; lp.Q.value = 0.8;
  const eg = ctx.createGain(); eg.gain.value = 0;
  src.connect(lp); lp.connect(eg); eg.connect(master);
  const ns = ctx.createBufferSource(); ns.buffer = nb; ns.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 800; bp.Q.value = 0.7;
  const ng = ctx.createGain(); ng.gain.value = 0;
  ns.connect(bp); bp.connect(ng); ng.connect(master);
  src.start(); ns.start();
  AU.ctx = ctx; AU.n = { master, src, lp, eg, bp, ng, nb };
  return ctx;
}
function audioApply() {
  const n = AU.n; if (!n) return;
  const t = AU.ctx.currentTime, e = AU.eng, rpm = clamp(+e.rpm || 0, 0, 9000), load = clamp(+e.load || 0, 0, 1);
  n.master.gain.setTargetAtTime(AU.on ? AU.vol * 0.85 : 0, t, 0.04);
  n.src.playbackRate.setTargetAtTime(clamp(rpm / 1200, 0.25, 6), t, 0.06);
  n.lp.frequency.setTargetAtTime(320 + 1500 * load + rpm * 0.22, t, 0.08);
  n.eg.gain.setTargetAtTime(e.on && rpm > 30 ? 0.32 + 0.55 * load : 0, t, e.on ? 0.05 : 0.22);
  n.bp.frequency.setTargetAtTime(450 + rpm * 0.35, t, 0.08);
  n.ng.gain.setTargetAtTime(e.on && rpm > 30 ? 0.015 + 0.09 * load * Math.min(1, rpm / 5000) : 0, t, 0.08);
}
function audioClick() {
  if (!AU.on || !AU.ctx || AU.ctx.state !== "running") return;
  const c = AU.ctx, t = c.currentTime, s = c.createBufferSource(); s.buffer = AU.n.nb;
  const hp = c.createBiquadFilter(); hp.type = "bandpass"; hp.frequency.value = 2600; hp.Q.value = 1.4;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
  s.connect(hp); hp.connect(g); g.connect(AU.n.master); s.start(t, Math.random() * 0.5, 0.06); s.onended = () => { try { s.disconnect(); hp.disconnect(); g.disconnect(); } catch {} };
}
document.addEventListener("visibilitychange", () => {
  if (!AU.ctx) return;
  if (document.hidden) AU.ctx.suspend().catch(() => {}); else if (AU.on && K.cur) AU.ctx.resume().catch(() => {});
});

/* ---------- бэлэн хээ (opts.pattern) ---------- */
const pattern = {
  grid(ctx, w, h) {
    const s = 26, cx = w / 2, cy = h / 2;
    for (const [step, a] of [[s, 0.05], [s * 5, 0.09]]) {
      ctx.beginPath(); ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 1;
      for (let x = cx % step; x < w; x += step) { ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, h); }
      for (let y = cy % step; y < h; y += step) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(w, Math.round(y) + 0.5); }
      ctx.stroke();
    }
  },
  blueprint(ctx, w, h) {
    pattern.grid(ctx, w, h);
    ctx.strokeStyle = "rgba(255,255,255,.07)"; ctx.lineWidth = 1; const r = Math.min(w, h) * 0.36;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2); ctx.moveTo(w / 2 - r * 1.15, h / 2); ctx.lineTo(w / 2 + r * 1.15, h / 2); ctx.moveTo(w / 2, h / 2 - r * 1.15); ctx.lineTo(w / 2, h / 2 + r * 1.15); ctx.stroke();
  },
};

/* ---------- шошгоны дэвсгэр: бөөрөнхий тэгш өнцөгт (SDF, хэмжээнээс үл хамааран тогтмол булантай) ---------- */
const RR_VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const RR_FS = `uniform vec3 uColor; uniform float uOpacity; uniform vec2 uSize; uniform float uR; varying vec2 vUv;
  void main(){ vec2 p = (vUv - 0.5) * uSize; vec2 q = abs(p) - uSize * 0.5 + uR; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uR;
    float aa = max(fwidth(d), 1e-5); float a = 1.0 - smoothstep(-aa, aa, d); if (a <= 0.0) discard; gl_FragColor = vec4(uColor, uOpacity * a);
    #include <colorspace_fragment>
  }`;

const EASE_K = { linear: ["Linear", "None"], in: ["Cubic", "In"], out: ["Cubic", "Out"], inout: ["Cubic", "InOut"], sine: ["Sinusoidal", "InOut"],
  back: ["Back", "Out"], elastic: ["Elastic", "Out"], bounce: ["Bounce", "Out"], quad: ["Quadratic", "InOut"] };
const ease = (k) => { const [a, b] = EASE_K[k] || EASE_K.inout; return G.TWEEN.Easing[a][b]; };
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* ===================== үзүүлэгч ===================== */
function view(X, o = {}) {
  if (!G) {
    const st = typeof X?.size === "function" ? document.querySelector(".lab .lab-stage") : null;
    if (st) {
      st.querySelectorAll(".sgp-nolib").forEach((n) => n.remove());
      const m = document.createElement("div"); m.className = "lab-nogl sgp-nolib"; m.textContent = "3D сан ачаалагдсангүй — хуудсаа дахин ачаална уу."; st.append(m);
      // lab.js туршилт солигдох/хаагдахад X._huds-ийг устгадаг — мессеж дараагийн (r128) лабораторид үлдэхгүй
      if (Array.isArray(X._huds)) X._huds.push(m);
    }
    throw new Error("SG3D (three r187) ачаалагдаагүй");
  }
  addCSS();
  if (K.cur) try { K.cur.dispose(); } catch {}
  const T = G.THREE, PP = G.PP;
  const ren = getRenderer();
  let dead = false;

  /* ---- DOM ---- */
  const title = String(o.title || "");
  const el = document.createElement("div"); el.className = "sgp"; el.setAttribute("role", "region");
  el.setAttribute("aria-label", "3D загвар" + (title ? ": " + title : ""));
  el.innerHTML = `<div class="sgp-bar">
      <b class="sgp-ttl"></b>
      <div class="sgp-tools">
        <div class="sgp-snd" hidden><button type="button" class="sgp-b" data-k="snd" aria-pressed="false">${svg("mute")}</button>
          <div class="sgp-vol"><label><span>Дууны түвшин</span><input type="range" min="0" max="100" step="5" aria-label="Дууны түвшин"></label></div></div>
        <button type="button" class="sgp-b" data-k="play" aria-pressed="false" hidden>${svg("play")}</button>
        <button type="button" class="sgp-b" data-k="home" title="Камерыг анхны байрлалд" aria-label="Камерыг анхны байрлалд">${svg("home")}</button>
        <button type="button" class="sgp-b" data-k="lbl" aria-pressed="true" title="Шошго нуух (L)" aria-label="Шошго харуулах" hidden>${svg("tag")}</button>
        <button type="button" class="sgp-b" data-k="views" aria-haspopup="menu" aria-expanded="false" title="Харагдац сонгох" aria-label="Харагдац сонгох" hidden>${svg("views")}</button>
        <button type="button" class="sgp-b" data-k="full" aria-pressed="false" title="Бүтэн дэлгэц (F)" aria-label="Бүтэн дэлгэц">${svg("full")}</button>
        <button type="button" class="sgp-b" data-k="help" aria-haspopup="dialog" aria-expanded="false" title="Тусламж" aria-label="Тусламж">${svg("help")}</button>
      </div>
    </div>
    <div class="sgp-view"><canvas class="sgp-bg" aria-hidden="true"></canvas><div class="sgp-hud tl" hidden></div><div class="sgp-msg" role="alert" hidden></div><div class="sgp-pop" hidden></div></div>`;
  el.querySelector(".sgp-ttl").textContent = title;
  const $ = (s) => el.querySelector(s);
  const vw = $(".sgp-view"), bgc = $(".sgp-bg"), hudEl = $(".sgp-hud"), msgEl = $(".sgp-msg"), popEl = $(".sgp-pop");
  const btn = (k) => el.querySelector(`[data-k="${k}"]`);
  const cv = ren ? K.cv : document.createElement("canvas");
  if (!ren) cv.className = "sgp-cv";
  cv.setAttribute("aria-label", (title ? title + " — " : "") + "3D загвар: чирж эргүүлнэ, хоёр хуруугаар (дугуйгаар) томруулна");
  vw.insertBefore(cv, hudEl);
  const msg = (t) => { msgEl.textContent = t || ""; msgEl.hidden = !t; };
  if (!ren) for (const k of ["home", "lbl", "views", "full"]) btn(k).hidden = true; // 3D-гүй үед хамааралгүй товч
  if (!ren) msg("Таны хөтөч WebGL2 дэмжихгүй байна — мэргэжлийн 3D загварыг харуулах боломжгүй. Хөтчөө шинэчлэх эсвэл өөр төхөөрөмжөөр нээнэ үү. Туршилтын тохиргоо, заалт хажуугийн самбарт ажиллана.");

  // lab.js-д холбогдох: 3D талбайг эзэлж, r128 өрөөний рендерийг зогсооно; lab.js кадр бүр H.frame дуудна
  const H = { frame: (dt, now, noDraw) => frame(dt, now, noDraw), dispose: () => dispose(), capture: () => capture() };
  let stage = null, ownLoop = 0;
  try { stage = typeof X?._pro === "function" ? X._pro(H) : null; } catch {}
  if (!stage) { // хуучин lab.js (X._pro алга): өөрийн кадрын давталт
    stage = document.querySelector(".lab:not([hidden]) .lab-stage") || document.body;
    let lt = 0; const loop = (t) => { if (dead) return; ownLoop = requestAnimationFrame(loop); if (!document.hidden) frame(Math.min(0.05, (t - lt) / 1000 || 0.016), t, false); lt = t; };
    ownLoop = requestAnimationFrame(loop);
  }
  stage.append(el);

  /* ---- үзэгдэл ---- */
  const scene = new T.Scene(), overlay = new T.Scene();
  scene.environment = K.env; scene.environmentIntensity = 0.85;
  const camera = new T.PerspectiveCamera(35, 1, 0.02, 400); camera.position.set(4.2, 2.3, 5.6);
  const root = new T.Group(); root.name = "root"; scene.add(root);
  const hemi = new T.HemisphereLight(0xe9f1fb, 0x39424f, 0.55); scene.add(hemi);
  const sun = new T.DirectionalLight(0xffffff, 2.3); sun.position.set(4, 8, 3); scene.add(sun, sun.target);
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
  const SUN_DIR = new T.Vector3(0.42, 0.82, 0.38).normalize();

  /* ---- камер ---- */
  const cc = new G.CameraControls(camera, cv);
  cc.smoothTime = 0.22; cc.draggingSmoothTime = 0.09; cc.minDistance = 0.12; cc.maxDistance = 60; cc.maxPolarAngle = Math.PI * 0.56;
  cc.dollyToCursor = true; cc.dollySpeed = 0.9; cc.azimuthRotateSpeed = 0.9; cc.polarRotateSpeed = 0.9;
  cc.setLookAt(4.2, 2.3, 5.6, 0, 0.6, 0, false);
  let camSet = false, home = null, flyS = null, idleFn = null;
  const drawn = { t: 0, w: 0, h: 0, wake: 0, m: new T.Matrix4() }; // сүүлд зурсан кадр (V.idle)
  const wake = () => { drawn.wake = performance.now() + 150; };
  cc.addEventListener("controlstart", () => { if (flyS) flyS.done(false); closePop(); });

  /* ---- чанар, дамжуулах шугам (post-processing) ---- */
  const qPref = () => { const v = lsGet("sg_pro_q"); return v === "hi" || v === "lo" ? v : ""; };
  let quality = ren ? qPref() || autoQuality() : "lo", P = null, W = 1, Hh = 1, dpr = 1;
  const pickDpr = () => { const d = devicePixelRatio || 1, cap = quality === "hi" ? 2 : 1.5; let r = Math.min(d, cap); const px = W * Hh * r * r; if (px > 3.9e6) r = Math.max(1, Math.sqrt(3.9e6 / (W * Hh))); return r; };
  function buildHi() {
    const comp = new PP.EffectComposer(ren, { frameBufferType: T.HalfFloatType, multisampling: 0 });
    comp.addPass(new PP.RenderPass(scene, camera));
    const sz = ren.getDrawingBufferSize(new T.Vector2());
    const n8 = new G.N8AOPostPass(scene, camera, sz.x, sz.y);
    n8.setQualityMode("Medium");
    Object.assign(n8.configuration, { aoRadius: 22 * dpr, distanceFalloff: 0.28, intensity: 2.2, screenSpaceRadius: true, halfRes: dpr > 1.3, gammaCorrection: false, color: new T.Color(0x0a1220) });
    comp.addPass(n8);
    const bloom = new PP.BloomEffect({ luminanceThreshold: 1.05, luminanceSmoothing: 0.35, intensity: 0.85, radius: 0.62, mipmapBlur: true, levels: 6 });
    const tone = new PP.ToneMappingEffect({ mode: PP.ToneMappingMode.ACES_FILMIC });
    comp.addPass(new PP.EffectPass(camera, bloom, tone));
    const smaa = new PP.SMAAEffect({ preset: PP.SMAAPreset.HIGH });
    const outline = new PP.OutlineEffect(scene, camera, { blendFunction: PP.BlendFunction.SCREEN, edgeStrength: 3.4, pulseSpeed: 0, visibleEdgeColor: 0xffb02e, hiddenEdgeColor: 0xb07a20, xRay: true, blur: true, kernelSize: PP.KernelSize.VERY_SMALL });
    // Фоныг шугаман орон зайд нийлүүлнэ: premultiplied өнгийг sRGB болгоход хагас тунгалаг (x-ray) гадаргуу хэт цайрдаг тул
    // canvas-ийн alpha-гаар биш энд бүрхэнэ (фон tone mapping-д орохгүй, өнгө нь яг хэвээр)
    if (!bgTex) { bgTex = new T.CanvasTexture(bgc); bgTex.colorSpace = T.SRGBColorSpace; bgTex.generateMipmaps = false; bgTex.minFilter = bgTex.magFilter = T.LinearFilter; bgDirty = true; }
    const bgFx = new PP.Effect("SgpBackground", "uniform sampler2D tBg;\nvoid mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {\n  outputColor = vec4(inputColor.rgb + texture2D(tBg, uv).rgb * (1.0 - clamp(inputColor.a, 0.0, 1.0)), 1.0);\n}\n",
      { blendFunction: PP.BlendFunction.NORMAL, uniforms: new Map([["tBg", new T.Uniform(bgTex)]]) });
    comp.addPass(new PP.EffectPass(camera, smaa, outline, bgFx));
    comp.setSize(W, Hh, false);
    const r = { comp, n8, bloom, tone, smaa, outline, bgFx };
    applyFx(r);
    return r;
  }
  // V.fx: туршилтын тохируулга (AO, bloom, outline) — дамжуулах шугамыг дахин барихад (чанар солих, контекст сэргэх) хадгалагдана
  const fxCfg = { ao: {}, bloom: {}, outline: {} };
  function applyFx(r) {
    if (!r) return;
    try {
      const a = fxCfg.ao, c = r.n8.configuration;
      if (a.intensity != null) c.intensity = clamp(+a.intensity || 0, 0, 10);
      if (a.radius != null) c.aoRadius = clamp(+a.radius || 1, 1, 200) * dpr;
      if (fxCfg.bloom.intensity != null) r.bloom.intensity = clamp(+fxCfg.bloom.intensity || 0, 0, 5);
      const ol = fxCfg.outline;
      if (ol.color != null) { r.outline.visibleEdgeColor.set(ol.color); r.outline.hiddenEdgeColor.set(ol.color).multiplyScalar(0.62); }
      if (ol.strength != null) r.outline.edgeStrength = clamp(+ol.strength || 0, 0, 20);
    } catch (err) { console.error(err); }
  }
  // N8AO-ийн гүний mip атлас (depthMipAtlas) нь pass.dispose()-д ордоггүй → дамжуулах шугамыг солих бүрт 1 GPU бүтэц үлдэнэ
  function dropHi() { if (!P) return; try { P.outline.selection.clear(); P.comp.dispose(); } catch {} try { P.n8.depthMipAtlas?.dispose?.(); } catch {} P = null; }
  function setQuality(q, note) {
    if (!ren || dead) { quality = q; return; }
    quality = q === "lo" ? "lo" : "hi"; drawn.wake = performance.now() + 300;
    dropHi();
    dpr = pickDpr(); ren.setPixelRatio(dpr); ren.setSize(W, Hh, false);
    const hi = quality === "hi";
    ren.toneMapping = hi ? T.NoToneMapping : T.ACESFilmicToneMapping; ren.toneMappingExposure = 1;
    ren.shadowMap.enabled = hi; sun.castShadow = hi; shadowPlane.visible = hi && ground.on && ground.shadow;
    if (hi) { try { P = buildHi(); } catch (err) { console.error(err); P = null; quality = "lo"; ren.toneMapping = T.ACESFilmicToneMapping; ren.shadowMap.enabled = false; sun.castShadow = false; shadowPlane.visible = false; } }
    syncOutline(); perf.reset(1.5);
    if (note) toastNote(note);
  }
  const perf = { t: 0, n: 0, skip: 0, reset(s = 0) { this.t = 0; this.n = 0; this.skip = s; }, last: 0 };

  /* ---- шал: зөөлөн contact shadow (blob) + ShadowMaterial (hi) ---- */
  const ground = { on: true, y: null, opacity: 0.45, shadow: true, blob: true, size: null };
  const blobCv = document.createElement("canvas"); blobCv.width = blobCv.height = 128;
  { const c = blobCv.getContext("2d"), g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(0,0,0,0.85)"); g.addColorStop(0.45, "rgba(0,0,0,0.42)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
  const blobTex = new T.CanvasTexture(blobCv);
  const blob = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, toneMapped: false, opacity: ground.opacity }));
  blob.rotation.x = -Math.PI / 2; blob.renderOrder = -2; blob.userData.noPick = true;
  const shadowPlane = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShadowMaterial({ opacity: 0.32, depthWrite: false }));
  shadowPlane.rotation.x = -Math.PI / 2; shadowPlane.receiveShadow = true; shadowPlane.renderOrder = -1; shadowPlane.userData.noPick = true;
  const gGroup = new T.Group(); gGroup.add(blob, shadowPlane); scene.add(gGroup);
  const bounds = { box: new T.Box3(), c: new T.Vector3(), r: 0, ok: false, sig: "" };
  function measure() {
    const b = bounds.box.makeEmpty();
    root.updateMatrixWorld(true);
    root.traverseVisible((m) => {
      if (!(m.isMesh || m.isLine || m.isPoints) || m.userData.noBounds || !m.geometry) return;
      if (m.isInstancedMesh) { if (!m.boundingBox) m.computeBoundingBox(); _bx.copy(m.boundingBox); } else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); _bx.copy(m.geometry.boundingBox); }
      if (!_bx.isEmpty()) b.union(_bx.applyMatrix4(m.matrixWorld));
    });
    if (b.isEmpty()) { bounds.ok = false; return false; }
    b.getCenter(bounds.c); bounds.r = Math.max(0.05, b.getSize(_v1).length() / 2); bounds.ok = true;
    return true;
  }
  function fitGround(force) {
    if (!measure()) { gGroup.visible = false; return; }
    const b = bounds.box, sig = [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map((v) => v.toFixed(2)).join();
    if (!force && sig === bounds.sig) return; bounds.sig = sig;
    if (ground.y == null) ground.y = b.min.y; // анх хэмжсэн доод түвшин (хөдөлгөөнт эд ангиар шал «үсрэхгүй»); V.ground({y}) — тогтмол
    const sx = ground.size?.[0] ?? Math.max(0.2, b.max.x - b.min.x), sz = ground.size?.[1] ?? Math.max(0.2, b.max.z - b.min.z);
    gGroup.visible = ground.on; gGroup.position.set(bounds.c.x, ground.y, bounds.c.z);
    blob.visible = ground.blob; blob.position.y = 0.002; blob.scale.set(sx * 1.35, sz * 1.35, 1); blob.material.opacity = ground.opacity;
    const big = Math.max(sx, sz) * 5 + bounds.r * 2; shadowPlane.scale.set(big, big, 1); shadowPlane.position.y = 0.001;
    shadowPlane.visible = quality === "hi" && ground.shadow;
    // нарны сүүдрийн камерыг загварт тааруулна
    const R = bounds.r * 1.15;
    sun.target.position.copy(bounds.c); sun.position.copy(bounds.c).addScaledVector(SUN_DIR, R * 4);
    Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: R * 1.5, far: R * 6.5 }); sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 0.012 * Math.max(0.3, Math.min(3, bounds.r));
  }
  function autoFit() {
    if (!bounds.ok && !measure()) return false;
    const r = bounds.r, d = r / Math.sin((camera.fov * Math.PI) / 360) * 0.92, dir = _v1.set(0.62, 0.36, 0.74).normalize();
    const c = bounds.c, pos = [c.x + dir.x * d, c.y + dir.y * d, c.z + dir.z * d];
    home = { pos, target: [c.x, c.y, c.z], auto: true }; cc.setLookAt(...pos, c.x, c.y, c.z, false); return true;
  }
  // Шинэ mesh-үүдэд сүүдэр (тунгалаг бус бол) — 30 кадр тутам.
  // Зүсэлт (material.clippingPlanes) нь AO ба сүүдрийн оролттой нийцэх ёстой:
  //  · сүүдрийн зураг тайрсан хэсгийг үл тоомсорлоно (clipShadows) — авсан хагас нь зүсэлтийн дотор сүүдэр хаяхгүй;
  //  · арын нүүрээр «таглах» mesh (BackSide + clippingPlanes): өнгө нь тайрсан хавтгай мэт боловч гүн нь арын хананых тул
  //    N8AO түүнийг гүн хөндий гэж үзэж харанхуйлна → AO-гоос хасна (cannotReceiveAO), сүүдрийг эх mesh нь хаяна.
  function shadowFlags() {
    let caps = 0;
    root.traverse((m) => {
      if (!m.isMesh) return;
      const ms = [].concat(m.material), mt = ms[0]; let cap = false;
      for (const x of ms) if (x && x.clippingPlanes && x.clippingPlanes.length) { if (!x.clipShadows) x.clipShadows = true; if (x === mt && x.side === T.BackSide) cap = true; }
      if (cap) { caps++; if (!m.userData._sgCap) { m.userData._sgCap = 1; if (!m.userData.cannotReceiveAO) { m.userData.cannotReceiveAO = true; m.userData._sgAO = 1; } m.castShadow = false; } }
      else if (m.userData._sgCap) { m.userData._sgCap = 0; if (m.userData._sgAO) { m.userData.cannotReceiveAO = false; m.userData._sgAO = 0; } m.userData._sg = 0; }
      if (m.userData._sg) return; m.userData._sg = 1; const see = !!mt && mt.transparent && !mt.depthWrite;
      if (m.userData.noShadow || cap) return; m.castShadow = !see; m.receiveShadow = !see;
    });
    // cannotReceiveAO нь N8AO-ийн тунгалгийн дамжлагаар ажилладаг — тагтай үед заавал асаана
    if (caps && P && !P.n8.configuration.transparencyAware) P.n8.configuration.transparencyAware = true;
  }

  /* ---- фон (2D canvas): градиент + төв гэрэл + хээ + vignette ---- */
  const bg = Array.isArray(o.bg) && o.bg.length >= 2 ? o.bg.map(String) : ["#6f98b4", "#2e5470"];
  let bgDirty = true, bgTex = null; // bgTex: hi горимд фоныг дамжуулах шугамын төгсгөлд нийлүүлэх бүтэц
  function drawBg(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const r = c.createRadialGradient(w * 0.5, h * 0.46, 0, w * 0.5, h * 0.46, Math.max(w, h) * 0.62); r.addColorStop(0, "rgba(255,255,255,0.17)"); r.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = r; c.fillRect(0, 0, w, h);
    if (typeof o.pattern === "function") { c.save(); try { o.pattern(c, w, h); } catch (err) { console.error(err); } c.restore(); }
    const v = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.38, w / 2, h / 2, Math.hypot(w, h) * 0.62); v.addColorStop(0, "rgba(4,14,28,0)"); v.addColorStop(1, "rgba(4,14,28,0.3)"); c.fillStyle = v; c.fillRect(0, 0, w, h);
  }
  function paintBg() {
    bgDirty = false; const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(W * d), h = Math.round(Hh * d);
    if (bgc.width !== w || bgc.height !== h) { bgc.width = w; bgc.height = h; bgTex?.dispose(); } // хэмжээ өөрчлөгдвөл GPU бүтцийг шинээр үүсгэнэ
    const c = bgc.getContext("2d"); c.setTransform(d, 0, 0, d, 0, 0); drawBg(c, W, Hh);
    if (bgTex) bgTex.needsUpdate = true;
  }

  /* ---- хэмжээ ---- */
  function resize() {
    const r = vw.getBoundingClientRect(); W = Math.max(1, Math.round(r.width)); Hh = Math.max(1, Math.round(r.height));
    // Босоо (утасны) дэлгэцэд босоо өнцгийг томруулж, хэвтээ харах өнцгийг ойролцоо хадгална — загвар хажуу тийш тасрахгүй
    const a = W / Hh; camera.aspect = a; camera.fov = a >= 1 ? 35 : Math.min(72, (2 * Math.atan(Math.tan((35 * Math.PI) / 360) / a) * 180) / Math.PI); camera.updateProjectionMatrix();
    if (ren && !dead) { dpr = pickDpr(); ren.setPixelRatio(dpr); if (P) { P.comp.setSize(W, Hh, false); P.n8.configuration.halfRes = dpr > 1.3; P.n8.configuration.aoRadius = (fxCfg.ao.radius != null ? clamp(+fxCfg.ao.radius || 1, 1, 200) : 22) * dpr; } else ren.setSize(W, Hh, false); }
    bgDirty = true; if (popEl && !popEl.hidden) placePop();
  }
  const ro = new ResizeObserver(() => resize()); ro.observe(vw);

  /* ---- материалууд ---- */
  const memo = new Map(), owned = new Set();
  const own = (m) => (owned.add(m), m);
  const mm = (key, mk) => { let m = memo.get(key); if (!m) { m = own(mk()); memo.set(key, m); } return m; };
  let noiseTex = null;
  const noise = () => {
    if (noiseTex) return noiseTex;
    const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"), im = x.createImageData(256, 256);
    let s = 11; for (let i = 0; i < im.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = 150 + ((s % 90) - 45) * (s % 7 === 0 ? 1.6 : 0.7); im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    x.putImageData(im, 0, 0); noiseTex = new T.CanvasTexture(c); noiseTex.wrapS = noiseTex.wrapT = T.RepeatWrapping; noiseTex.repeat.set(3, 3); noiseTex.colorSpace = T.NoColorSpace; return noiseTex;
  };
  const M = {
    paint: (hex = "#c62828", p = {}) => { const r = p.rough ?? 0.36, mt = p.metal ?? 0.35, cl = p.clear ?? 1;
      return mm(`paint|${hex}|${r}|${mt}|${cl}`, () => new T.MeshPhysicalMaterial({ color: hex, roughness: r, metalness: mt, clearcoat: cl, clearcoatRoughness: 0.06, envMapIntensity: 1.05 })); },
    metal: (hex = "#b8c0c8", rough = 0.35) => mm(`metal|${hex}|${rough}`, () => new T.MeshStandardMaterial({ color: hex, metalness: 1, roughness: rough })),
    steel: () => M.metal("#b9c0c7", 0.32),
    alu: () => M.metal("#d6dbe1", 0.27),
    chrome: () => M.metal("#f0f3f6", 0.06),
    cast: (hex = "#6c7279") => mm(`cast|${hex}`, () => new T.MeshStandardMaterial({ color: hex, metalness: 0.72, roughness: 0.62, bumpMap: noise(), bumpScale: 0.6 })),
    rubber: () => mm("rubber", () => new T.MeshStandardMaterial({ color: "#1d2024", metalness: 0, roughness: 0.88 })),
    plastic: (hex = "#2b2f36", rough = 0.5) => mm(`plastic|${hex}|${rough}`, () => new T.MeshStandardMaterial({ color: hex, metalness: 0, roughness: rough })),
    glass: (p = {}) => { const tint = p.tint || "#d6ecf7", op = p.opacity ?? 0.22;
      return mm(`glass|${tint}|${op}`, () => new T.MeshPhysicalMaterial({ color: tint, metalness: 0, roughness: 0.04, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.5, ior: 1.5, specularIntensity: 1 })); },
    emissive: (hex = "#ff8a00", intensity = 3.2) => own(new T.MeshStandardMaterial({ color: "#151515", emissive: hex, emissiveIntensity: intensity, roughness: 0.45, metalness: 0 })),
    // x-ray бүрхүүл: тунгалаг, гүн бичихгүй, хоёр тал; хажуу ирмэг (fresnel) тодорно — m.userData.rim.{color, power, strength}
    ghost: (hex = "#9cc8ee", opacity = 0.18) => {
      const m = own(new T.MeshStandardMaterial({ color: hex, metalness: 0.05, roughness: 0.22, transparent: true, opacity, depthWrite: false, side: T.DoubleSide }));
      const rim = { uRim: { value: new T.Color(hex).lerp(new T.Color(0xffffff), 0.45) }, uPow: { value: 2.2 }, uStr: { value: 0.85 } };
      m.userData.rim = { get color() { return rim.uRim.value; }, set power(v) { rim.uPow.value = v; }, set strength(v) { rim.uStr.value = v; } };
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, rim);
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uRim; uniform float uPow; uniform float uStr;")
          .replace("#include <opaque_fragment>", "#include <opaque_fragment>\n{ float fr = pow(1.0 - abs(dot(normalize(-vViewPosition), normal)), uPow); gl_FragColor.rgb += uRim * fr * uStr; gl_FragColor.a = clamp(gl_FragColor.a + fr * 0.5 * uStr, 0.0, 1.0); }");
      };
      m.customProgramCacheKey = () => "sgp-ghost";
      return m;
    },
    // хийн эзэлхүүн: гэрэлд үл хамаарах, төв хэсэг өтгөн, ирмэг зөөлөн; m.color / m.opacity-г кадр бүр сольж болно
    gas: (hex = "#7dd3fc", opacity = 0.45) => {
      const m = own(new T.MeshBasicMaterial({ color: hex, transparent: true, opacity, depthWrite: false, side: T.DoubleSide }));
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vGV; varying vec3 vGN;")
          .replace("#include <project_vertex>", "#include <project_vertex>\nvGV = -mvPosition.xyz; vGN = normalMatrix * normal;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vGV; varying vec3 vGN;")
          .replace("#include <opaque_fragment>", "#include <opaque_fragment>\n{ float gf = abs(dot(normalize(vGN), normalize(vGV))); gl_FragColor.a *= mix(0.22, 1.0, pow(gf, 1.4)); }");
      };
      m.customProgramCacheKey = () => "sgp-gas";
      return m;
    },
  };

  /* ---- шошго (troika SDF, billboard, дэвсгэр, хөтлөх шугам) ---- */
  const labels = new Set(), offGroups = new Set(); let labelsOn = true, avoidFn = null;
  const txtMat = own(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  const lineMats = new Map(), dotMats = new Map(), planeGeo = new T.PlaneGeometry(1, 1), dotGeo = new T.CircleGeometry(1, 20);
  const lineMat = (c) => { let m = lineMats.get(c); if (!m) { m = own(new G.LineMaterial({ color: c, linewidth: 1.6, transparent: true, opacity: 0.92, depthTest: false, depthWrite: false, toneMapped: false })); lineMats.set(c, m); } return m; };
  const dotMat = (c) => { let m = dotMats.get(c); if (!m) { m = own(new T.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); dotMats.set(c, m); } return m; };
  function label(text, target, lo = {}) {
    const size = +lo.size > 0 ? +lo.size : 0.06, off = Array.isArray(lo.off) ? lo.off.map(Number) : [0, size * 2.4, 0], hasLine = Math.hypot(off[0], off[1], off[2]) > 1e-6;
    const lineC = lo.line || "#e8f0f8";
    const g = new T.Group(); g.renderOrder = 100;
    const t = new G.Text(); t.font = lo.bold === false ? FONT.r : FONT.b; t.fontSize = size; t.anchorX = "center"; t.anchorY = "middle"; t.color = lo.color || "#ffffff";
    t.material = txtMat; t.renderOrder = 2; t.letterSpacing = 0.005; t.maxWidth = +lo.maxWidth > 0 ? +lo.maxWidth : size * 18; t.textAlign = "center"; t.lineHeight = 1.2;
    const noBg = lo.bg === false || lo.bg === null;
    const bgM = own(new T.ShaderMaterial({ vertexShader: RR_VS, fragmentShader: RR_FS, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { uColor: { value: new T.Color(typeof lo.bg === "string" ? lo.bg : "#0b1a2c") }, uOpacity: { value: lo.bgOpacity ?? 0.84 }, uSize: { value: new T.Vector2(1, 1) }, uR: { value: size * 0.42 } } }));
    const bgMesh = new T.Mesh(planeGeo, bgM); bgMesh.renderOrder = 1; bgMesh.visible = false;
    g.add(bgMesh, t);
    let line = null, dot = null;
    if (hasLine) {
      const lg = new G.LineGeometry(); lg.setPositions([0, 0, 0, 0, 1, 0]);
      line = new G.Line2(lg, lineMat(lineC)); line.frustumCulled = false; line.renderOrder = 19;
      dot = new T.Mesh(dotGeo, dotMat(lineC)); dot.renderOrder = 19;
      overlay.add(line, dot);
    }
    overlay.add(g);
    const L = { g, t, bgMesh, line, dot, target, off, size, px: +lo.px > 0 ? +lo.px : 0, prio: +lo.prio || 0, group: String(lo.group || ""), shown: true, synced: false, w: 0, h: 0, r: [0, 0, 0, 0] };
    t.addEventListener("synccomplete", () => {
      const bb = t.textRenderInfo?.blockBounds; if (!bb || dead) return;
      const pad = size * 0.42, w = bb[2] - bb[0] + pad * 2, h = bb[3] - bb[1] + pad * 1.2;
      bgMesh.scale.set(w, h, 1); bgMesh.position.set((bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2, -size * 0.01); bgM.uniforms.uSize.value.set(w, h); bgM.uniforms.uR.value = Math.min(size * 0.42, h / 2);
      bgMesh.visible = !noBg; L.synced = true; L.h = h; L.w = w;
      wake(); // V.idle: синк дууссан шошгыг (бичвэр, дэвсгэр) дараагийн кадрт зурна
    });
    const set = (s) => { if (dead) return; t.text = glyphSafe(s); if (ren) t.sync(); };
    set(text);
    labels.add(L); syncLblBtn();
    return { set, show: (b) => { L.shown = !!b; }, obj: g, remove: () => { if (!labels.delete(L)) return; overlay.remove(g); if (line) overlay.remove(line, dot); line?.geometry.dispose(); t.dispose(); bgM.dispose(); syncLblBtn(); } };
  }
  const _v1 = new T.Vector3(), _v2 = new T.Vector3(), _v3 = new T.Vector3(), _v4 = new T.Vector3(), _bx = new T.Box3();
  const shown = (ob) => { for (let q = ob; q; q = q.parent) if (!q.visible) return false; return true; };
  const order = [];
  function updLabels() {
    if (!labels.size) return;
    const tanF = Math.tan((camera.fov * Math.PI) / 360), fwd = camera.getWorldDirection(_v3);
    const small = Math.min(W, Hh) < 420, pxMin = small ? 10 : 11, pxMax = small ? 13 : 16;
    for (const m of lineMats.values()) m.linewidth = 1.6 * dpr;
    order.length = 0;
    for (const L of labels) {
      const tg = L.target, isObj = !!tg?.isObject3D;
      let vis = labelsOn && L.shown && L.synced && !offGroups.has(L.group) && (!isObj || (!!tg.parent && shown(tg)));
      if (vis) {
        if (isObj) tg.getWorldPosition(_v1); else if (Array.isArray(tg)) _v1.set(+tg[0] || 0, +tg[1] || 0, +tg[2] || 0); else if (tg?.isVector3) _v1.copy(tg); else _v1.set(0, 0, 0);
        _v2.set(_v1.x + L.off[0], _v1.y + L.off[1], _v1.z + L.off[2]); // шошгоны цэг (дэлхийн)
        const dist = _v4.copy(_v2).sub(camera.position).dot(fwd);
        if (dist <= camera.near) vis = false;
        else {
          // хэмжээ: дэлхийн size, гэхдээ дэлгэцэн дээр 11–16 px (жижиг дэлгэцэд 10–13; o.px өгвөл яг тэр px)
          const pxU = Hh / (2 * dist * tanF), px = L.size * pxU, want = L.px || clamp(px, pxMin, pxMax), k = want / px;
          L.g.position.copy(_v2); L.g.quaternion.copy(camera.quaternion); L.g.scale.setScalar(k); L.d = dist; order.push(L);
          // дэлгэц дээрх тэгш өнцөгт (давхцал шалгахад)
          _v4.copy(_v2).project(camera); const sx = ((_v4.x + 1) / 2) * W, sy = ((1 - _v4.y) / 2) * Hh, s = k * pxU, hw = (L.w * s) / 2, hh = (L.h * s) / 2;
          L.r[0] = sx - hw; L.r[1] = sy - hh; L.r[2] = sx + hw; L.r[3] = sy + hh;
          if (L.line) {
            const a = L.line.geometry.attributes.instanceStart.data; a.array[0] = _v1.x; a.array[1] = _v1.y; a.array[2] = _v1.z; a.array[3] = _v2.x; a.array[4] = _v2.y; a.array[5] = _v2.z; a.needsUpdate = true;
            const dA = Math.max(camera.near, _v4.copy(_v1).sub(camera.position).dot(fwd)); // зангууны цэг: ~2.6 px радиустай дугуй
            L.dot.position.copy(_v1); L.dot.quaternion.copy(camera.quaternion); L.dot.scale.setScalar((2.6 * 2 * dA * tanF) / Hh);
          }
        }
      }
      L.g.visible = vis; if (L.line) { L.line.visible = vis; L.dot.visible = vis; }
    }
    // V.labelAvoid: самбар, картын тэгш өнцөгттэй давхцсан шошго нуугдана (бусдын байрыг эзлэхгүй)
    if (avoidFn && order.length) {
      let av = null; try { av = avoidFn(); } catch (err) { console.error(err); }
      if (Array.isArray(av) && av.length) for (let k = order.length - 1; k >= 0; k--) {
        const r = order[k].r, L = order[k];
        if (av.some((q) => q && r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) { L.g.visible = false; if (L.line) { L.line.visible = false; L.dot.visible = false; } L.hid = true; order.splice(k, 1); }
      }
    }
    // Давхцал арилгах: чухал (o.prio), өмнөх кадрт харагдаж байсан (анивчихгүй), дараа нь ойрын шошго түрүүлж байраа эзэлнэ;
    // бусадтай давхцсан шошго шугамтайгаа нуугдана
    if (order.length > 1) {
      order.sort((a, b) => b.prio - a.prio || (a.hid ? 1 : 0) - (b.hid ? 1 : 0) || a.d - b.d);
      const placed = [];
      for (const L of order) {
        const r = L.r; L.hid = placed.some((q) => r[0] < q[2] + 3 && r[2] > q[0] - 3 && r[1] < q[3] + 2 && r[3] > q[1] - 2);
        if (L.hid) { L.g.visible = false; if (L.line) { L.line.visible = false; L.dot.visible = false; } } else placed.push(r);
      }
    } else for (const L of order) L.hid = false;
    // алсаас ойр руу: шошго бүр дэвсгэр+текстээрээ бүтэн зурагдана (Group.renderOrder = groupOrder)
    order.sort((a, b) => b.d - a.d); order.forEach((L, i) => { L.g.renderOrder = 100 + i; });
  }
  function syncLblBtn() { const b = btn("lbl"); if (!b) return; b.hidden = !labels.size || !ren; b.setAttribute("aria-pressed", String(labelsOn)); const t = labelsOn ? "Шошго нуух (L)" : "Шошго харуулах (L)"; b.title = t; b.setAttribute("aria-label", "Шошго харуулах"); }

  /* ---- харагдац, камер шилжүүлэх ---- */
  let views = [];
  function fly(k, sec = 1.2) {
    if (dead) return Promise.resolve(false);
    const v = typeof k === "string" ? views.find((x) => x.k === k) : k;
    if (!v || !Array.isArray(v.pos) || !Array.isArray(v.target)) return Promise.resolve(false);
    camSet = true; if (flyS) flyS.done(false);
    const p1 = new T.Vector3(...v.pos.map(Number)), t1 = new T.Vector3(...v.target.map(Number));
    if (!(sec > 0) || reduceMotion()) { cc.setLookAt(p1.x, p1.y, p1.z, t1.x, t1.y, t1.z, false); return Promise.resolve(true); }
    const p0 = cc.getPosition(new T.Vector3()), t0 = cc.getTarget(new T.Vector3());
    return new Promise((res) => { const s = { p0, t0, p1, t1, t: 0, d: +sec, done(ok) { pend.delete(s); if (flyS === s) flyS = null; res(ok); } }; flyS = s; pend.add(s); });
  }
  const _s0 = new T.Spherical(), _s1 = new T.Spherical(), _tt = new T.Vector3();
  function flyStep(dt) {
    const s = flyS; if (!s) return;
    s.t += dt; const u = Math.min(1, s.t / s.d), k = easeIO(u);
    _tt.lerpVectors(s.t0, s.t1, k);
    _s0.setFromVector3(_v1.copy(s.p0).sub(s.t0)); _s1.setFromVector3(_v2.copy(s.p1).sub(s.t1));
    let dth = _s1.theta - _s0.theta; dth = Math.atan2(Math.sin(dth), Math.cos(dth));
    const r = Math.exp(lerp(Math.log(Math.max(1e-4, _s0.radius)), Math.log(Math.max(1e-4, _s1.radius)), k));
    _v1.setFromSphericalCoords(r, lerp(_s0.phi, _s1.phi, k), _s0.theta + dth * k).add(_tt);
    cc.setLookAt(_v1.x, _v1.y, _v1.z, _tt.x, _tt.y, _tt.z, false);
    if (u >= 1) s.done(true);
  }
  function goHome() {
    if (home) return fly(home, 1);
    if (views[0]) return fly(views[0].k, 1);
    if (autoFit()) return Promise.resolve(true);
    return Promise.resolve(false);
  }

  /* ---- tween (кадрын цагаар — лаборатори харагдахгүй үед зогсоно) ---- */
  const tg = new G.TWEEN.Group(), pend = new Set(); let kt = 0;
  function tween(obj, to, sec = 0.6, ez = "inout") {
    return new Promise((res) => {
      if (dead || !obj || !to) return res(false);
      const r = { done: (ok) => { pend.delete(r); res(ok); } }; pend.add(r);
      const tw = new G.TWEEN.Tween(obj, tg).to(to, Math.max(0, +sec || 0) * 1000).easing(ease(ez))
        .onComplete(() => { tg.remove(tw); r.done(true); }).onStop(() => { tg.remove(tw); r.done(false); });
      tw.start(kt * 1000);
    });
  }
  const frames = [];

  /* ---- сонгох, чирэх, тодруулах ---- */
  let pickFn = null, dragFn = null, dragPlane = "ground", selObj = null, hovObj = null;
  const rc = new T.Raycaster(), ndc = new T.Vector2();
  function setRay(e) { const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / (r.width || 1)) * 2 - 1, -((e.clientY - r.top) / (r.height || 1)) * 2 + 1); camera.updateMatrixWorld(); rc.setFromCamera(ndc, camera); }
  function hitAt(e) {
    setRay(e);
    for (const h of rc.intersectObject(root, true)) {
      const ob = h.object; if (!shown(ob) || ob.userData.noPick) continue;
      let pk = null, dg = null; for (let q = ob; q; q = q.parent) { if (!pk && q.userData.pick) pk = q; if (!dg && q.userData.drag === true) dg = q; if (q === root) break; }
      const mt = [].concat(ob.material)[0], see = !!mt && mt.transparent && (!mt.depthWrite || mt.opacity < 0.35);
      if (see && !pk && !dg) continue; // x-ray бүрхүүл, хий — цаадах эд анги руу нэвтэрнэ
      return { obj: ob, pick: pk, drag: dg, point: h.point.clone() };
    }
    return null;
  }
  // Тодруулга: материалыг өнгө нэмсэн хуулбараар түр солино (хуваалцсан материал бусдыг өөрчлөхгүй); hi-д сонгосонд outline
  const tinted = new Map(), tintCache = new Map();
  const TINT = { sel: new T.Color(0xff9a1a), hov: new T.Color(0x3fb8ff) };
  function tintMat(m, kind) {
    if (Array.isArray(m)) return m.map((x) => tintMat(x, kind));
    if (!m) return m;
    const key = m.uuid + kind; let c = tintCache.get(key);
    if (!c) {
      c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; if (m.userData?.rim) c.userData.rim = m.userData.rim;
      if (c.emissive) { c.emissive = c.emissive.clone().lerp(TINT[kind], 1); c.emissiveIntensity = Math.max(c.emissiveIntensity || 0, kind === "sel" ? 0.45 : 0.2); }
      else if (c.color) c.color = c.color.clone().lerp(TINT[kind], kind === "sel" ? 0.4 : 0.25);
      tintCache.set(key, c); owned.add(c);
    }
    return c;
  }
  const under = (m, top) => { if (!top) return false; const list = Array.isArray(top) ? top : [top]; for (let q = m; q; q = q.parent) if (list.includes(q)) return true; return false; };
  function setTint(m, kind) {
    let r = tinted.get(m);
    if (!kind) { if (r) { if (m.material === r.cur) m.material = r.orig; tinted.delete(m); } return; }
    if (!r) { r = { orig: m.material, cur: null, kind }; tinted.set(m, r); } else if (m.material !== r.cur) r.orig = m.material;
    r.kind = kind; m.material = r.cur = tintMat(r.orig, kind);
  }
  // Тодруулсан хуулбарыг кадр бүр эхтэй нь тааруулна: туршилт өнгө, тунгалаг, гэрэлтэлтийг хөдөлгөж байвал тодруулгын үед ч харагдана
  function syncTints() {
    for (const [m, r] of tinted) {
      if (m.material !== r.cur) { r.orig = m.material; m.material = r.cur = tintMat(r.orig, r.kind); }
      const o = r.orig, c = r.cur; if (!o || !c || Array.isArray(o) || o === c) continue;
      c.opacity = o.opacity; c.visible = o.visible; if (c.map !== o.map) c.map = o.map;
      if (c.emissive && o.color) { c.color.copy(o.color); c.emissiveIntensity = Math.max(o.emissiveIntensity || 0, r.kind === "sel" ? 0.45 : 0.2); }
      else if (c.color && o.color) c.color.copy(o.color).lerp(TINT[r.kind], r.kind === "sel" ? 0.4 : 0.25);
    }
  }
  function retint(objs) {
    const seen = new Set();
    for (const top of objs) if (top) for (const t of [].concat(top)) t?.traverse?.((m) => { if (!m.isMesh || seen.has(m)) return; seen.add(m); setTint(m, under(m, selObj) ? "sel" : under(m, hovObj) ? "hov" : null); });
  }
  function syncOutline() {
    if (!P) return; const sel = P.outline.selection; sel.clear();
    if (selObj) for (const t of [].concat(selObj)) t?.traverse?.((m) => { if (m.isMesh && shown(m)) sel.add(m); });
  }
  function highlight(ob) { const old = selObj; selObj = ob || null; retint([old, hovObj, selObj]); syncOutline(); wake(); }
  function setHover(ob) { if (ob === hovObj) return; const old = hovObj; hovObj = ob || null; retint([old, hovObj]); wake(); }

  let down = null, drag = null, hoverT = 0;
  const ptrs = new Set();
  const plane = new T.Plane(), _pp = new T.Vector3();
  function planeHit(e) { setRay(e); return rc.ray.intersectPlane(plane, _pp) ? _pp.clone() : null; }
  function onDown(e) {
    ptrs.add(e.pointerId);
    if (drag) { e.stopPropagation(); e.preventDefault(); return; } // чирж байхад 2-р хуруу камерт очихгүй
    if (e.target !== cv || dead) return;
    closePop();
    if (ptrs.size > 1) { down = null; return; }
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
    if (e.pointerType === "mouse" && e.button !== 0) { down = null; return; }
    if (!dragFn) return;
    const h = hitAt(e); if (!h?.drag) return;
    // чирэх хавтгай: ground — барьсан цэгийн өндөрт хэвтээ; view — камерт перпендикуляр, объектын төвөөр
    if (dragPlane === "view") { h.drag.getWorldPosition(_v1); plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(_v2).negate(), _v1); }
    else plane.setFromNormalAndCoplanarPoint(_v2.set(0, 1, 0), h.point);
    const p0 = rc.ray.intersectPlane(plane, _pp) ? _pp.clone() : h.point.clone();
    drag = { id: e.pointerId, obj: h.drag, pick: h.pick, p0, last: p0, x: e.clientX, y: e.clientY, started: false };
    e.stopPropagation(); e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch {}
    setHover(h.drag);
  }
  function onMove(e) {
    if (drag && e.pointerId === drag.id) {
      if (!drag.started) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
        let r; try { r = dragFn?.("start", drag.obj, drag.p0.clone(), e); } catch (err) { console.error(err); }
        if (r === false) { endDrag(e, true); return; }
        drag.started = true; cv.style.cursor = "grabbing";
      }
      const p = planeHit(e); if (!p) return; drag.last = p;
      try { dragFn?.("move", drag.obj, p, e); } catch (err) { console.error(err); }
      return;
    }
    if (e.pointerType !== "mouse" || e.buttons || e.target !== cv || dead) return;
    const now = performance.now(); if (now - hoverT < 60) return; hoverT = now;
    if (!pickFn && !dragFn) return;
    const h = hitAt(e), dg = dragFn ? h?.drag : null, pk = h?.pick && (pickFn || typeof h.pick.userData.pick === "function") ? h.pick : null;
    cv.style.cursor = dg ? "grab" : pk ? "pointer" : ""; setHover(dg || pk || null);
  }
  function endDrag(e, cancel) {
    const d = drag; drag = null; try { cv.releasePointerCapture(d.id); } catch {}
    cv.style.cursor = "";
    // "end" — суллав; "cancel" — систем таслав (pointercancel: дуудлага, гүйлгээ, олон хуруу) → туршилт эд ангийг буцааж болно
    if (d.started) { try { dragFn?.(cancel ? "cancel" : "end", d.obj, d.last.clone(), e); } catch (err) { console.error(err); } X?.sync?.(); }
    if (e.pointerType !== "mouse") setHover(null);
    return d;
  }
  function onUp(e) {
    ptrs.delete(e.pointerId);
    if (drag && e.pointerId === drag.id) { const d = endDrag(e, e.type === "pointercancel"); if (!d.started && e.type === "pointerup") doPick(e); down = null; return; }
    if (down && e.pointerId === down.id) { const ok = e.type === "pointerup" && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5 && performance.now() - down.t < 700; down = null; if (ok && e.target === cv) doPick(e); }
  }
  function doPick(e) {
    if (dead) return; const h = hitAt(e), ob = h?.pick || null;
    try { pickFn?.(ob, e); } catch (err) { console.error(err); }
    if (ob && typeof ob.userData.pick === "function") try { ob.userData.pick(ob, e); } catch (err) { console.error(err); }
    if (pickFn || ob) X?.sync?.();
  }
  const onLeave = () => { if (!drag) { setHover(null); cv.style.cursor = ""; } };
  vw.addEventListener("pointerdown", onDown, true);
  window.addEventListener("pointermove", onMove, true);
  window.addEventListener("pointerup", onUp, true);
  window.addEventListener("pointercancel", onUp, true);
  cv.addEventListener("pointerleave", onLeave);

  /* ---- toolbar, цэс ---- */
  let playing = !!o.playing;
  const bPlay = btn("play");
  function setPlay(b, fire) {
    playing = !!b; bPlay.innerHTML = svg(playing ? "pause" : "play"); bPlay.setAttribute("aria-pressed", String(playing));
    const t = playing ? "Түр зогсоох (Space)" : "Тоглуулах (Space)"; bPlay.title = t; bPlay.setAttribute("aria-label", playing ? "Түр зогсоох" : "Тоглуулах");
    if (fire) try { o.onPlay?.(playing); } catch (err) { console.error(err); }
  }
  bPlay.hidden = typeof o.onPlay !== "function"; setPlay(playing, false);
  const sndBox = el.querySelector(".sgp-snd"), bSnd = btn("snd"), volIn = sndBox.querySelector("input");
  volIn.value = String(Math.round(AU.vol * 100));
  function syncSnd() { bSnd.innerHTML = svg(AU.on ? "vol" : "mute"); bSnd.setAttribute("aria-pressed", String(AU.on)); const t = AU.on ? "Дуу унтраах" : "Дуу асаах"; bSnd.title = t; bSnd.setAttribute("aria-label", t); sndBox.classList.toggle("on", AU.on); }
  syncSnd();
  let peekT = 0;
  const useSnd = () => { if (sndBox.hidden) sndBox.hidden = false; }; // дуу ашигладаг туршилтад л товч харагдана
  function sound(on) {
    AU.on = !!on;
    if (AU.on) { const c = audioInit(); if (!c) { AU.on = false; toastNote("Энэ хөтөч дуу тоглуулах боломжгүй"); } else c.resume().catch(() => {}); }
    audioApply(); syncSnd();
    if (AU.on) { sndBox.classList.add("peek"); clearTimeout(peekT); peekT = setTimeout(() => sndBox.classList.remove("peek"), 2800); }
  }
  volIn.addEventListener("input", () => { AU.vol = clamp(+volIn.value / 100, 0, 1); lsSet("sg_pro_vol", String(AU.vol)); audioApply(); sndBox.classList.add("peek"); clearTimeout(peekT); peekT = setTimeout(() => sndBox.classList.remove("peek"), 2200); });
  const bFull = btn("full");
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  function syncFull() { const on = fsEl() === el || el.classList.contains("sgp-max"); bFull.innerHTML = svg(on ? "unfull" : "full"); bFull.setAttribute("aria-pressed", String(on)); const t = on ? "Бүтэн дэлгэцээс гарах (F)" : "Бүтэн дэлгэц (F)"; bFull.title = t; bFull.setAttribute("aria-label", on ? "Бүтэн дэлгэцээс гарах" : "Бүтэн дэлгэц"); }
  function setMax(b) { el.classList.toggle("sgp-max", !!b); syncFull(); resize(); }
  function toggleFull() {
    if (fsEl() === el) { (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {}); return; }
    if (el.classList.contains("sgp-max")) return setMax(false);
    const req = el.requestFullscreen || el.webkitRequestFullscreen, ok = document.fullscreenEnabled ?? document.webkitFullscreenEnabled;
    if (req && ok && !inWebView) { try { const p = req.call(el, { navigationUI: "hide" }); if (p?.catch) p.catch(() => setMax(true)); } catch { setMax(true); } }
    else setMax(true); // iPhone, аппын WebView: CSS-ээр бүтэн цонх
  }
  const onFs = () => { syncFull(); resize(); };
  document.addEventListener("fullscreenchange", onFs); document.addEventListener("webkitfullscreenchange", onFs);
  syncFull();

  let popKind = "", popBtn = null;
  function placePop() {
    if (!popBtn) return; const br = popBtn.getBoundingClientRect(), vr = vw.getBoundingClientRect(); // .sgp-pop нь .sgp-view дотор
    popEl.style.top = Math.max(6, Math.round(br.bottom - vr.top + 6)) + "px"; popEl.style.right = Math.max(6, Math.round(vr.right - br.right - 2)) + "px"; popEl.style.left = "auto";
  }
  function closePop(focusBack) {
    if (!popKind) return; popEl.hidden = true; popEl.replaceChildren(); popBtn?.setAttribute("aria-expanded", "false");
    if (focusBack) popBtn?.focus({ preventScroll: true }); popKind = ""; popBtn = null;
  }
  function openPop(kind, b) {
    if (popKind === kind) return closePop(true);
    closePop(false); popKind = kind; popBtn = b; b.setAttribute("aria-expanded", "true");
    if (kind === "views") {
      popEl.setAttribute("role", "menu"); popEl.setAttribute("aria-label", "Харагдац"); popEl.removeAttribute("aria-modal");
      popEl.replaceChildren(...views.map((v, i) => { const it = document.createElement("button"); it.type = "button"; it.setAttribute("role", "menuitem"); it.tabIndex = -1; it.dataset.v = v.k;
        const n = document.createElement("i"); n.textContent = i < 9 ? String(i + 1) : "·"; const s = document.createElement("span"); s.textContent = v.n || v.k; it.append(n, s); return it; }));
    } else {
      popEl.setAttribute("role", "dialog"); popEl.setAttribute("aria-label", "Тусламж"); popEl.removeAttribute("aria-modal");
      const box = document.createElement("div"); box.className = "sgp-help";
      const tch = coarse();
      box.innerHTML = `<h4><span></span><button type="button" class="sgp-b sgp-x" data-k="x" aria-label="Хаах" title="Хаах">${svg("x", 18)}</button></h4><div class="sgp-hx"></div>
        <h5>Удирдлага</h5><ul>
          <li><b>Эргүүлэх</b> — ${tch ? "нэг хуруугаар чирэх" : "хулганы зүүн товчоор чирэх"}</li>
          <li><b>Зөөх</b> — ${tch ? "хоёр хуруугаар чирэх" : "баруун товчоор чирэх"}</li>
          <li><b>Томруулах</b> — ${tch ? "хоёр хуруугаар чимхэх" : "хулганы дугуй (заасан цэг рүү)"}</li>
          ${pickFn || dragFn ? `<li><b>Эд анги</b> — дээр нь ${tch ? "товшиж" : "дарж"} сонгоно${dragFn ? "; чирж зөөнө" : ""}</li>` : ""}
        </ul>
        ${tch ? "" : `<h5>Товчлуур</h5><p>${o.onPlay ? "<kbd>Space</kbd> тоглуулах · " : ""}<kbd>L</kbd> шошго · <kbd>H</kbd> анхны харагдац · <kbd>F</kbd> бүтэн дэлгэц${views.length ? " · <kbd>1</kbd>–<kbd>" + Math.min(9, views.length) + "</kbd> харагдац" : ""} · сум — эргүүлэх, <kbd>+</kbd>/<kbd>−</kbd> — томруулах (загвар дээр фокустай үед)</p>`}
        <h5>Дүрслэлийн чанар</h5><div class="sgp-q" role="radiogroup" aria-label="Дүрслэлийн чанар">
          <label><input type="radio" name="sgpq" value=""> Автомат</label>
          <label><input type="radio" name="sgpq" value="hi"> Өндөр — сүүдэр, гэрэлтүүлэг, зөөлөн булан</label>
          <label><input type="radio" name="sgpq" value="lo"> Хэмнэлттэй — утас, сул төхөөрөмж</label></div>`;
      box.querySelector("h4 span").textContent = title || "Тусламж";
      cleanInto(box.querySelector(".sgp-hx"), o.help || "");
      const cur = qPref(); for (const r of box.querySelectorAll("input[name=sgpq]")) r.checked = r.value === cur;
      popEl.replaceChildren(box);
    }
    popEl.hidden = false; placePop();
    (popEl.querySelector('[role=menuitem], input[name=sgpq]:checked, button') || popEl).focus({ preventScroll: true });
  }
  popEl.addEventListener("click", (e) => {
    const it = e.target.closest("[role=menuitem]"); if (it) { const k = it.dataset.v; closePop(true); fly(k); return; }
    if (e.target.closest("[data-k=x]")) closePop(true);
  });
  popEl.addEventListener("change", (e) => {
    const r = e.target.closest("input[name=sgpq]"); if (!r) return;
    lsSet("sg_pro_q", r.value); const q = r.value || autoQuality();
    if (q !== quality) setQuality(q, q === "hi" ? "Өндөр чанарын дүрслэл" : "Хэмнэлттэй дүрслэл");
  });
  popEl.addEventListener("keydown", (e) => {
    if (popKind !== "views") return; const its = [...popEl.querySelectorAll("[role=menuitem]")], i = its.indexOf(document.activeElement);
    const go = (j) => { e.preventDefault(); its[(j + its.length) % its.length]?.focus(); };
    if (e.key === "ArrowDown") go(i + 1); else if (e.key === "ArrowUp") go(i - 1); else if (e.key === "Home") go(0); else if (e.key === "End") go(its.length - 1);
    else if (e.key === "Tab") closePop(false);
  });
  const onDocDown = (e) => { if (popKind && !popEl.contains(e.target) && !popBtn?.contains(e.target)) closePop(false); };
  document.addEventListener("pointerdown", onDocDown, true);
  el.querySelector(".sgp-bar").addEventListener("click", (e) => {
    const b = e.target.closest("[data-k]"); if (!b) return; const k = b.dataset.k;
    if (k === "play") setPlay(!playing, true);
    else if (k === "snd") sound(!AU.on);
    else if (k === "home") { closePop(); goHome(); }
    else if (k === "lbl") api.labels(!labelsOn);
    else if (k === "views") openPop("views", b);
    else if (k === "full") { closePop(); toggleFull(); }
    else if (k === "help") openPop("help", b);
  });
  // Гарын товчлуур: Space — тоглуулах, L — шошго, H — анхны харагдац, F — бүтэн дэлгэц, 1–9 — харагдац; загвар фокустай үед сум, +/−
  function onKey(e) {
    if (dead || !el.isConnected || e.ctrlKey || e.metaKey || e.altKey) return;
    const vis = el.classList.contains("sgp-max") || fsEl() === el || el.offsetParent !== null; if (!vis) return;
    if (e.key === "Escape") {
      if (popKind) { e.preventDefault(); e.stopPropagation(); closePop(true); return; }
      if (el.classList.contains("sgp-max")) { e.preventDefault(); e.stopPropagation(); setMax(false); bFull.focus({ preventScroll: true }); }
      return;
    }
    const t = e.target;
    if (t && t !== document.body && t !== cv && t.closest?.("input, textarea, select, button, a, summary, [contenteditable], [role=menuitem], [role=slider], [role=tab], .lab-zoom")) return;
    if (t && t !== document.body && !el.contains(t) && !t.closest?.(".lab")) return;
    let ok = true;
    if (!ren && e.code !== "Space") return; // WebGL2-гүй: зөвхөн тоглуулах товчлуур
    switch (e.code) {
      case "Space": if (!bPlay.hidden) setPlay(!playing, true); else ok = false; break;
      case "KeyL": if (labels.size) api.labels(!labelsOn); else ok = false; break;
      case "KeyH": case "Home": goHome(); break;
      case "KeyF": toggleFull(); break;
      default:
        if (/^Digit[1-9]$/.test(e.code) && views[+e.code.slice(5) - 1]) fly(views[+e.code.slice(5) - 1].k);
        else if (t === cv && /^Arrow/.test(e.key)) { const a = Math.PI / 12; if (e.key === "ArrowLeft") cc.rotate(a, 0, true); else if (e.key === "ArrowRight") cc.rotate(-a, 0, true); else if (e.key === "ArrowUp") cc.rotate(0, a * 0.6, true); else cc.rotate(0, -a * 0.6, true); }
        else if (t === cv && (e.key === "+" || e.key === "=" || e.key === "-" || e.key === "_" || e.key === "−")) { cc.dolly(cc.distance * (e.key === "+" || e.key === "=" ? 0.18 : -0.18), true); }
        else ok = false;
    }
    if (ok) { e.preventDefault(); e.stopPropagation(); }
  }
  document.addEventListener("keydown", onKey, true);

  let noteT = 0, noteEl = null;
  function toastNote(t) {
    if (!noteEl) { noteEl = document.createElement("div"); noteEl.className = "sgp-note"; noteEl.setAttribute("role", "status"); vw.append(noteEl); }
    noteEl.textContent = t; noteEl.style.opacity = "1"; clearTimeout(noteT); noteT = setTimeout(() => { if (noteEl) noteEl.style.opacity = "0"; }, 2800);
  }

  /* ---- HUD ---- */
  function hud(html, pos = "tl") {
    if (dead) return hudEl;
    if (html == null || html === false || html === "") { hudEl.hidden = true; hudEl.replaceChildren(); return hudEl; }
    hudEl.className = "sgp-hud " + (/^(tl|tr|bl|br|tc|bc)$/.test(pos) ? pos : "tl");
    cleanInto(hudEl, html); hudEl.hidden = false; return hudEl;
  }

  /* ---- оч (амжилтын эффект) ---- */
  const bursts = new Set();
  function confetti(at = [0, 1, 0]) {
    if (dead) return;
    const p = Array.isArray(at) ? new T.Vector3(+at[0] || 0, +at[1] || 0, +at[2] || 0) : at?.isObject3D ? at.getWorldPosition(new T.Vector3()) : at?.isVector3 ? at.clone() : new T.Vector3();
    const n = quality === "hi" ? 90 : 48, s = Math.max(0.05, camera.position.distanceTo(p) / 6);
    const geo = new T.PlaneGeometry(0.05 * s, 0.03 * s), mat = new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: true });
    const im = new T.InstancedMesh(geo, mat, n); im.frustumCulled = false; im.userData.noPick = true;
    const pal = ["#ffd166", "#ef476f", "#06d6a0", "#4cc9f0", "#ffffff", "#f78c6b"], col = new T.Color(), parts = [];
    for (let i = 0; i < n; i++) {
      const th = Math.random() * Math.PI * 2, up = 0.55 + Math.random() * 0.45, sp = (1.6 + Math.random() * 1.8) * s;
      parts.push({ p: p.clone(), v: new T.Vector3(Math.cos(th) * (1 - up) * 1.6, up * 1.9, Math.sin(th) * (1 - up) * 1.6).multiplyScalar(sp), r: new T.Euler(Math.random() * 6, Math.random() * 6, 0), w: (Math.random() - 0.5) * 18 });
      im.setColorAt(i, col.set(pal[i % pal.length]).multiplyScalar(quality === "hi" ? 2.6 : 1));
    }
    scene.add(im); const b = { im, parts, t: 0, s }; bursts.add(b);
  }
  const _q = new T.Quaternion(), _m = new T.Matrix4(), _sc = new T.Vector3();
  function stepBursts(dt) {
    for (const b of bursts) {
      b.t += dt; const fade = clamp(1 - (b.t - 0.9) / 0.7, 0, 1);
      b.parts.forEach((q, i) => { q.v.y -= 4.2 * b.s * dt; q.v.multiplyScalar(1 - 1.1 * dt); q.p.addScaledVector(q.v, dt); q.r.x += q.w * dt; q.r.y += q.w * 0.6 * dt;
        b.im.setMatrixAt(i, _m.compose(q.p, _q.setFromEuler(q.r), _sc.setScalar(fade))); });
      b.im.instanceMatrix.needsUpdate = true;
      if (b.t > 1.6) { scene.remove(b.im); b.im.geometry.dispose(); b.im.material.dispose(); b.im.dispose(); bursts.delete(b); }
    }
  }

  /* ---- кадр ---- */
  let stats = null, hk = 0, first = true, fitted = false;
  if (DEV && ren && G.Stats) try { stats = new G.Stats(); stats.dom.classList.add("sgp-stats"); vw.append(stats.dom); } catch {}
  function render() {
    if (bgDirty) paintBg();
    if (!ren || K.lost) return;
    if (tinted.size) syncTints();
    ren.setRenderTarget(null);
    if (P) P.comp.render(perf.dt || 0.016);
    else { ren.autoClear = false; ren.clear(); ren.render(scene, camera); }
    ren.autoClear = false; ren.clearDepth(); ren.render(overlay, camera);
  }
  function frame(dt, now, noDraw) {
    if (dead) return;
    kt += dt;
    try { tg.update(kt * 1000); } catch (err) { console.error(err); }
    flyStep(dt);
    for (const f of frames.slice()) { try { f(dt, kt); } catch (err) { console.error(err); } if (dead) return; }
    const camMv = cc.update(dt);
    if (bursts.size) stepBursts(dt);
    if (noDraw) return;
    // Зурах шаардлагагүй кадр (V.idle): камер, нисэлт, хэмжээ, фон өөрчлөгдөөгүй ба туршилт «хөдөлгөөнгүй» гэвэл алгасна
    if (idleFn && ren && !first && !camMv && !flyS && !pend.size && !bursts.size && !bgDirty && W === drawn.w && Hh === drawn.h && now > drawn.wake && performance.now() - drawn.t < 1000 && camera.matrixWorld.equals(drawn.m)) {
      let idle = false; try { idle = !!idleFn(); } catch (err) { console.error(err); }
      // алгассан кадр: адаптив чанарын хэмжүүр зөвхөн дараалан зурсан кадрын хоорондох хугацааг тоолно (сийрэг ганц зураг «удаан төхөөрөмж» биш)
      if (idle) { perf.last = 0; return; }
    }
    if (first || ++hk >= 30) { hk = 0; shadowFlags(); fitGround(first); if (!camSet && !fitted) fitted = autoFit(); first = false; }
    camera.updateMatrixWorld();
    updLabels();
    const t0 = performance.now(); perf.dt = dt;
    render();
    drawn.t = t0; drawn.w = W; drawn.h = Hh; drawn.m.copy(camera.matrixWorld);
    stats?.update();
    // Адаптив чанар: hi-д 2 сек дараалан 40 FPS-ээс доош бол lo (хэрэглэгч гараар сонгоогүй үед)
    if (ren && quality === "hi" && !qPref()) {
      const rd = perf.last ? (t0 - perf.last) / 1000 : 0; perf.last = t0;
      if (rd > 0 && rd < 0.25) { if (perf.skip > 0) perf.skip -= rd; else { perf.t += rd; perf.n++; if (perf.t >= 2) { const fps = perf.n / perf.t; perf.reset(); if (fps < 40) setQuality("lo", "Төхөөрөмж удаан тул хэмнэлттэй дүрслэлд шилжлээ"); } } }
      else if (rd >= 0.25) perf.reset(0.5);
    }
  }
  // Зураг (PNG): фон + 3D + шошго нэг canvas-д
  function capture() {
    if (!ren || dead || K.lost) return null;
    camera.updateMatrixWorld(); updLabels(); render();
    const c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; const x = c.getContext("2d");
    x.save(); x.scale(c.width / W, c.height / Hh); drawBg(x, W, Hh); x.restore(); x.drawImage(cv, 0, 0);
    return c;
  }

  /* ---- цэвэрлэгээ ---- */
  function dispose() {
    if (dead) return; dead = true;
    if (ownLoop) cancelAnimationFrame(ownLoop);
    for (const p of [...pend]) try { p.done(false); } catch {} pend.clear(); flyS = null;
    try { tg.removeAll(); } catch {}
    frames.length = 0; pickFn = dragFn = null;
    document.removeEventListener("keydown", onKey, true); document.removeEventListener("pointerdown", onDocDown, true);
    document.removeEventListener("fullscreenchange", onFs); document.removeEventListener("webkitfullscreenchange", onFs);
    window.removeEventListener("pointermove", onMove, true); window.removeEventListener("pointerup", onUp, true); window.removeEventListener("pointercancel", onUp, true);
    vw.removeEventListener("pointerdown", onDown, true); cv.removeEventListener("pointerleave", onLeave);
    clearTimeout(noteT); clearTimeout(peekT);
    ro.disconnect();
    if (fsEl() === el) try { (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {}); } catch {}
    try { cc.dispose(); } catch {}
    AU.eng = { on: false, rpm: 0, load: 0 }; audioApply();
    for (const [m, r] of tinted) if (m.material === r.cur) m.material = r.orig; tinted.clear();
    dropHi();
    for (const L of labels) { try { L.t.dispose(); L.line?.geometry.dispose(); } catch {} } labels.clear();
    for (const b of bursts) { b.im.geometry.dispose(); b.im.material.dispose(); b.im.dispose(); } bursts.clear();
    const texs = new Set(), geos = new Set(), mats = new Set(owned);
    for (const s of [scene, overlay]) s.traverse((m) => {
      if (m.geometry) geos.add(m.geometry); if (m.isInstancedMesh) m.dispose?.();
      for (const mt of [].concat(m.material || [])) mats.add(mt);
    });
    // хөдөлгүүрийн үүсгэсэн текстур (map, CanvasTexture г.м.) — troika-гийн хуваалцсан SDF атлас, орчны гэрэл (K.env) хэвээр
    for (const mt of mats) { if (!mt) continue; for (const k of Object.keys(mt)) { const v = mt[k]; if (v?.isTexture && v !== K.env) texs.add(v); }
      if (mt.uniforms) for (const [k, u] of Object.entries(mt.uniforms)) if (!/^uTroika/.test(k) && u?.value?.isTexture && u.value !== K.env) texs.add(u.value); }
    for (const g of geos) try { g.dispose(); } catch {}
    for (const mt of mats) try { mt.dispose(); } catch {}
    for (const t of texs) try { t.dispose(); } catch {}
    try { sun.shadow.dispose(); } catch {}
    blobTex.dispose(); noiseTex?.dispose(); bgTex?.dispose(); planeGeo.dispose(); dotGeo.dispose();
    scene.clear(); overlay.clear(); scene.environment = null;
    if (ren && !K.lost) { try { ren.renderLists.dispose(); ren.setRenderTarget(null); ren.setClearColor(0x000000, 0); ren.clear(); ren.setPixelRatio(1); ren.setSize(1, 1, false); ren.info.reset(); } catch {} }
    cv.style.cursor = ""; cv.remove(); el.remove(); stats = null;
    if (K.cur === api) K.cur = null;
    // үзүүлэгч үлдээгүй бол дууны контекстыг (дуу сөнөсний дараа) түр зогсооно; шинэ үзүүлэгч AU.on бол сэргээнэ
    setTimeout(() => { if (!K.cur && AU.ctx && AU.ctx.state === "running") AU.ctx.suspend().catch(() => {}); }, 400);
    try { X?._pro?.(null); } catch {}
  }
  function _lost(b) { if (dead) return; msg(b ? "3D дүрслэл түр тасарлаа — сэргээж байна…" : ""); if (!b) { scene.environment = K.env; bgDirty = true; wake(); if (quality === "hi") setQuality("hi"); } }

  /* ---- нийтийн API ---- */
  const api = {
    THREE: T, scene, camera, cc, renderer: ren, root, M, dom: vw,
    get quality() { return quality; },
    background(b) { if (dead || !Array.isArray(b) || b.length < 2) return; bg[0] = String(b[0]); bg[1] = String(b[1]); bgDirty = true; wake(); },
    idle(fn) { idleFn = typeof fn === "function" ? fn : null; wake(); }, wake,
    labelAvoid(fn) { avoidFn = typeof fn === "function" ? fn : null; wake(); },
    fx(f = {}) {
      for (const k of ["ao", "bloom", "outline"]) if (f[k] && typeof f[k] === "object") Object.assign(fxCfg[k], f[k]);
      applyFx(P); wake(); return { ao: { ...fxCfg.ao }, bloom: { ...fxCfg.bloom }, outline: { ...fxCfg.outline } };
    },
    get playing() { return playing; }, set playing(b) { setPlay(b, false); },
    label, labels(b) { labelsOn = !!b; syncLblBtn(); wake(); },
    labelGroup(g, b) { const k = String(g || ""); if (b) offGroups.delete(k); else offGroups.add(k); wake(); },
    views(list) { views = (Array.isArray(list) ? list : []).filter((v) => v && v.k != null && Array.isArray(v.pos) && Array.isArray(v.target)).map((v) => ({ ...v, k: String(v.k) }));
      btn("views").hidden = !views.length || !ren; if (views.length && (!home || home.auto)) home = views[0]; if (views.length && !camSet) fly(views[0].k, 0); },
    fly, tween,
    onFrame(fn) { if (typeof fn !== "function") return () => {}; frames.push(fn); return () => { const i = frames.indexOf(fn); if (i >= 0) frames.splice(i, 1); }; },
    pick(fn) { pickFn = typeof fn === "function" ? fn : null; },
    drag(fn, d = {}) { dragFn = typeof fn === "function" ? fn : null; dragPlane = d.plane === "view" ? "view" : "ground"; },
    highlight,
    toWorld(ob) { if (ob?.isObject3D) return ob.getWorldPosition(new T.Vector3()); if (ob?.isVector3) return ob.clone(); if (Array.isArray(ob)) return new T.Vector3(+ob[0] || 0, +ob[1] || 0, +ob[2] || 0); return new T.Vector3(); },
    screenDist(a, b) {
      camera.updateMatrixWorld(); const pa = api.toWorld(a).project(camera), pb = api.toWorld(b).project(camera);
      return Math.hypot(((pa.x - pb.x) / 2) * W, ((pa.y - pb.y) / 2) * Hh);
    },
    inst(geom, mat, ms = []) {
      const list = Array.isArray(ms) ? ms : [], im = new T.InstancedMesh(geom, mat, Math.max(1, list.length)); im.count = list.length;
      const m4 = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion(), pv = new T.Vector3(), sv = new T.Vector3();
      list.forEach((m, i) => {
        if (m?.isMatrix4) im.setMatrixAt(i, m);
        else if (Array.isArray(m) && m.length === 16) im.setMatrixAt(i, m4.fromArray(m));
        else { const pos = m?.pos || [0, 0, 0], rot = m?.rot || [0, 0, 0], s = m?.scale ?? 1; pv.set(+pos[0] || 0, +pos[1] || 0, +pos[2] || 0); q.setFromEuler(e.set(+rot[0] || 0, +rot[1] || 0, +rot[2] || 0));
          if (Array.isArray(s)) sv.set(+s[0] || 1, +s[1] || 1, +s[2] || 1); else sv.setScalar(+s || 1); im.setMatrixAt(i, m4.compose(pv, q, sv)); }
      });
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.computeBoundingBox?.(); return im;
    },
    merge(geoms) {
      let gs = (geoms || []).filter((g) => g?.isBufferGeometry); if (!gs.length) return new T.BufferGeometry();
      if (gs.some((g) => !!g.index) && gs.some((g) => !g.index)) gs = gs.map((g) => (g.index ? g.toNonIndexed() : g));
      const common = Object.keys(gs[0].attributes).filter((k) => gs.every((g) => g.attributes[k]));
      gs = gs.map((g) => { if (Object.keys(g.attributes).every((k) => common.includes(k))) return g; const c = g.clone(); for (const k of Object.keys(c.attributes)) if (!common.includes(k)) c.deleteAttribute(k); return c; });
      return G.BufferGeometryUtils.mergeGeometries(gs, false) || new T.BufferGeometry();
    },
    ground(gp = {}) {
      if (gp === false) gp = { on: false };
      if (gp.on != null) ground.on = !!gp.on; if (gp.off) ground.on = false;
      if (gp.y != null && Number.isFinite(+gp.y)) ground.y = +gp.y;
      if (gp.opacity != null) ground.opacity = clamp(+gp.opacity, 0, 1);
      if (gp.shadow != null) ground.shadow = !!gp.shadow; if (gp.blob != null) ground.blob = !!gp.blob;
      if (Array.isArray(gp.size)) ground.size = [+gp.size[0] || 1, +gp.size[1] || +gp.size[0] || 1];
      fitGround(true); gGroup.visible = ground.on && bounds.ok; wake(); return { ...ground };
    },
    confetti, hud,
    audio: {
      engine(s = {}) {
        if (dead) return; useSnd();
        const e = AU.eng, on = !!s.on, rpm = Math.max(0, +s.rpm || 0), load = clamp(+s.load || 0, 0, 1);
        if (e.on === on && Math.abs(e.rpm - rpm) < 2 && Math.abs(e.load - load) < 0.01) return; // кадр бүр дуудахад хямд
        Object.assign(e, { on, rpm, load }); if (AU.n) audioApply();
      },
      click() { if (dead) return; useSnd(); audioClick(); },
      get on() { return AU.on; },
    },
    dispose, _lost,
  };
  K.cur = api;
  if (AU.on && AU.ctx && !document.hidden) AU.ctx.resume().catch(() => {}); // өмнөх үзүүлэгчийн dispose түр зогсоосон байж болно
  resize(); setQuality(quality);
  if (!ren) { cv.style.display = "none"; }
  return api;
}

// stats() — хуваалцсан рендерерийн санах ой (геометр, бүтэц, програм): туршилт солигдоход алдагдал шалгах (зөвхөн уншина)
const stats = () => { const r = K.ren; if (!r) return null; const i = r.info; return { geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs ? i.programs.length : 0, calls: i.render.calls, triangles: i.render.triangles }; };
window.SGPro = Object.freeze({ view, release, pattern, asset, stats, get ready() { return !!G; }, get gl() { return K.glOK; } });
})();
