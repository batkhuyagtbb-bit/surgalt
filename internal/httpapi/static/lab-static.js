/* /lab: серверээс гарсан каталогийн жагсаалт (#labStatic — хайлтын систем, JS-гүй уншигчид) нь интерактив апп
   (lab.js → <div class="lab lab-page">, бүтэн дэлгэц) нээгдмэгц нуугдана: давхар агуулга, арын гүйлгэлт, Tab-аар
   далд холбоосоор явах зүйл үлдэхгүй. lab.js ачаалагдаагүй бол жагсаалт хэвээр харагдана. */
(function () {
  var el = document.getElementById("labStatic");
  if (!el) return;
  function check() {
    if (!document.querySelector("body > .lab")) return false;
    el.hidden = true;
    return true;
  }
  function watch() {
    if (check() || !window.MutationObserver) return;
    var mo = new MutationObserver(function () { if (check()) mo.disconnect(); });
    mo.observe(document.body, { childList: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch); else watch();
})();
