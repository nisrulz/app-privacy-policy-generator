window.dialogA11y = (function () {
  var FOCUSABLE_SELECTOR = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "[tabindex]:not([tabindex='-1'])",
  ].join(", ");

  function isVisibleFocusable(node) {
    if (node.hidden) return false;
    if (node.getAttribute("aria-hidden") === "true") return false;
    return node.getClientRects().length > 0;
  }

  function focusableElements(container) {
    if (!container) return [];
    return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(isVisibleFocusable);
  }

  function focusFirst(container) {
    var first = focusableElements(container)[0];
    if (first) first.focus();
  }

  function trapTabKey(event, container) {
    if (event.key !== "Tab") return false;
    var focusable = focusableElements(container);
    if (!focusable.length) return false;

    var first = focusable[0];
    var last = focusable[focusable.length - 1];

    if (!container.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
      return true;
    }
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
      return true;
    }
    if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
      return true;
    }
    return false;
  }

  return {
    focusableElements: focusableElements,
    focusFirst: focusFirst,
    trapTabKey: trapTabKey,
  };
})();
