(function () {
  "use strict";

  function start() {
    var main = document.getElementById("card-root");
    if (!main) return;
    window.CardShell.mount(main, {
      title: "Not Authorized",
      subtitle: "You do not have permission to access this page.",
      closeHref: "/"
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
