/* botguard (botguard.go): JS ажиллуулдаг хөтөчид хөтчийн «клиент» cookie (sg_bc, HttpOnly) авна — сургуулийн нэг NAT IP-ийн
   ард хүүхэд бүр тусдаа тоологдож, нэгнийх нь буруугаас бусад нь хоригт өртөхгүй. Лабораторийн хуудас (app.js-гүй) болон
   хоригийн хуудсанд ачаалагдана; хоригийн хуудсанд cookie шинээр авбал нэг удаа дахин ачаална. */
(function () {
  var ban = !!document.getElementById("bgBan");
  try {
    var t = +localStorage.getItem("sg_bgc") || 0;
    if (!ban && Date.now() - t < 30 * 864e5) return;
  } catch (e) {}
  fetch("/api/bgc", { method: "POST", credentials: "same-origin" }).then(function (r) {
    try { localStorage.setItem("sg_bgc", String(Date.now())); } catch (e) {}
    if (!ban || r.headers.get("X-BG") !== "1") return;
    try { if (sessionStorage.getItem("sg_bgr")) return; sessionStorage.setItem("sg_bgr", "1"); } catch (e) { return; }
    location.reload();
  }).catch(function () {});
})();
