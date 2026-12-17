window.themeToggle = (function () {
  var THEMES = { light: true, dark: true };
  var ACCENTS = { blue: true, violet: true, teal: true };

  function normalizeTheme(name) {
    return THEMES[name] ? name : null;
  }

  function normalizeAccent(name) {
    return ACCENTS[name] ? name : "blue";
  }

  function readStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (_) {}
  }

  function isDark() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  function preferredTheme() {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function applyTheme(name) {
    document.documentElement.setAttribute("data-theme", normalizeTheme(name) || preferredTheme());
  }

  function updateLogos() {
    var theme = document.documentElement.getAttribute("data-theme");
    document.querySelectorAll("img[data-theme-logo]").forEach(function (img) {
      if (!img.getAttribute("data-light-src")) {
        var lightSrc = img.getAttribute("src") || "";
        img.setAttribute("data-light-src", lightSrc);
        img.setAttribute("data-dark-src", lightSrc.replace(/(\.\w+)$/, "_dark$1"));
      }
      img.setAttribute(
        "src",
        theme === "dark" ? img.getAttribute("data-dark-src") : img.getAttribute("data-light-src")
      );
    });
  }

  function toggle() {
    var next = isDark() ? "light" : "dark";
    applyTheme(next);
    writeStorage("theme", next);
    updateLogos();
  }

  function init() {
    applyTheme(readStorage("theme") || preferredTheme());
  }

  function applyAccent(name) {
    document.documentElement.setAttribute("data-accent", normalizeAccent(name));
  }

  function setAccent(name) {
    var accent = normalizeAccent(name);
    applyAccent(accent);
    writeStorage("accent", accent);
  }

  function initAccent() {
    var name = readStorage("accent");
    if (name) applyAccent(name);
  }

  init();
  initAccent();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", updateLogos);
  } else {
    updateLogos();
  }

  return { init: init, toggle: toggle, updateLogos: updateLogos, setAccent: setAccent };
})();
