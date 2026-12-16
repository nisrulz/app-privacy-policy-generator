(function () {
  if (!("serviceWorker" in navigator)) return;
  if (window.matchMedia("(max-width: 1023.98px)").matches) return;
  navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(function (err) {
    console.warn("SW registration failed:", err);
  });
})();
