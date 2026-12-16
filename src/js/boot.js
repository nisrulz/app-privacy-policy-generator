(function () {
  var MOBILE_QUERY = "(max-width: 1023.98px)";
  var source = document.currentScript;
  var urls = ((source && source.getAttribute("data-app-scripts")) || "")
    .split(",")
    .map(function (url) { return url.trim(); })
    .filter(isSafeAppScriptPath);

  if (!urls.length) return;

  var query = window.matchMedia(MOBILE_QUERY);
  var started = false;

  function isSafeAppScriptPath(url) {
    return url.charAt(0) === "/" && url.charAt(1) !== "/" && url.indexOf("\\") === -1;
  }

  function loadNext(index) {
    if (index >= urls.length) return;
    var script = document.createElement("script");
    script.src = urls[index];
    script.onload = function () { loadNext(index + 1); };
    script.onerror = function () { loadNext(index + 1); };
    document.body.appendChild(script);
  }

  function load() {
    if (started) return;
    started = true;
    loadNext(0);
  }

  function onGateChange(event) {
    if (!event.matches) load();
  }

  if (!query.matches) {
    load();
  } else if (query.addEventListener) {
    query.addEventListener("change", onGateChange);
  } else if (query.addListener) {
    query.addListener(onGateChange);
  }
})();
