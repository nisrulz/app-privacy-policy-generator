(function () {
  var MOBILE_GATE_QUERY = "(max-width: 1023.98px)";
  var PAGE_SIZE = 9;
  var REVIEWS_ISSUE_URL = "https://github.com/nisrulz/app-privacy-policy-generator/issues/65";
  var WELCOME_KEY = "reviewsWelcomeDismissedAt";
  var WELCOME_TTL_MS = 30 * 24 * 60 * 60 * 1000;
  var ALLOWED_REVIEW_TAGS = new Set([
    "P", "BR", "STRONG", "EM", "A", "UL", "OL", "LI",
    "BLOCKQUOTE", "CODE", "PRE", "IMG", "H1", "H2", "H3", "H4",
  ]);
  var SAFE_IMAGE_EXTENSIONS = /\.(?:gif|jpe?g|png|webp)$/i;
  var REACTION_ICONS = {
    heart: "\u2764\uFE0F",
    thumbs_up: "\uD83D\uDC4D",
    thumbs_down: "\uD83D\uDC4E",
    laugh: "\uD83D\uDE04",
    hooray: "\uD83C\uDF89",
    confused: "\uD83D\uDE15",
    rocket: "\uD83D\uDE80",
    eyes: "\uD83D\uDC40",
  };
  var AVATAR_COLORS = [
    { bg: "#1d4ed8", fg: "#ffffff" },
    { bg: "#0e7490", fg: "#ffffff" },
    { bg: "#0f766e", fg: "#ffffff" },
    { bg: "#15803d", fg: "#ffffff" },
    { bg: "#b45309", fg: "#ffffff" },
    { bg: "#be123c", fg: "#ffffff" },
    { bg: "#475569", fg: "#ffffff" },
    { bg: "#1f2330", fg: "#ffffff" },
  ];

  function hashString(value) {
    var hash = 0;
    for (var i = 0; i < value.length; i++) {
      hash = ((hash << 5) - hash) + value.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  }

  function avatarColorFor(author) {
    return AVATAR_COLORS[hashString(author || "") % AVATAR_COLORS.length];
  }

  function parseHttpURL(value) {
    try {
      var url = new URL(String(value || ""), location.origin);
      if (url.protocol === "http:" || url.protocol === "https:") return url;
    } catch (_) {}
    return null;
  }

  function parseSameOriginURL(value) {
    try {
      var url = new URL(String(value || ""), location.origin);
      if (url.origin === location.origin) return url;
    } catch (_) {}
    return null;
  }

  function githubCommentURL(rawURL) {
    var value = String(rawURL || "");
    if (/^#issuecomment-\d+$/.test(value)) return REVIEWS_ISSUE_URL + value;
    var parsed = parseHttpURL(value);
    if (parsed && parsed.hostname === "github.com") return parsed.href;
    return REVIEWS_ISSUE_URL;
  }

  function plainText(html) {
    var template = document.createElement("template");
    template.innerHTML = String(html || "");
    return template.content.textContent || "";
  }

  function removeAllAttributes(node) {
    Array.from(node.attributes).forEach(function (attribute) {
      node.removeAttribute(attribute.name);
    });
  }

  function sanitizeReviewLink(node, href) {
    var link = parseHttpURL(href);
    if (!link) return;
    node.setAttribute("href", link.href);
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noopener noreferrer");
  }

  function sanitizeReviewImage(node, src, alt) {
    var image = parseSameOriginURL(src);
    var isAllowedImage = (
      image &&
      image.pathname.indexOf("/downloaded_images/") === 0 &&
      SAFE_IMAGE_EXTENSIONS.test(image.pathname)
    );
    if (!isAllowedImage) {
      node.remove();
      return;
    }
    node.setAttribute("src", image.pathname);
    node.setAttribute("alt", alt);
    node.setAttribute("loading", "lazy");
  }

  function sanitizeReviewNode(node) {
    if (!ALLOWED_REVIEW_TAGS.has(node.tagName)) {
      node.replaceWith(document.createTextNode(node.textContent || ""));
      return;
    }
    var href = node.getAttribute("href");
    var src = node.getAttribute("src");
    var alt = node.getAttribute("alt") || "";
    removeAllAttributes(node);
    if (node.tagName === "A") sanitizeReviewLink(node, href);
    if (node.tagName === "IMG") sanitizeReviewImage(node, src, alt);
  }

  function reviewBodyFragment(bodyHTML) {
    var template = document.createElement("template");
    template.innerHTML = String(bodyHTML || "");
    Array.from(template.content.querySelectorAll("*")).reverse().forEach(sanitizeReviewNode);
    return template.content;
  }

  function createReviewAvatar(author) {
    var avatar = document.createElement("div");
    avatar.className = "review-avatar";
    var color = avatarColorFor(author);
    avatar.style.background = color.bg;
    avatar.style.color = color.fg;
    avatar.textContent = author ? author.charAt(0) : "?";
    return avatar;
  }

  function createReviewHeader(review) {
    var header = document.createElement("a");
    header.className = "review-header";
    header.href = githubCommentURL(review.url);
    header.target = "_blank";
    header.rel = "noopener noreferrer";
    header.setAttribute("aria-label", "View review by " + (review.author || "unknown") + " on GitHub");

    var meta = document.createElement("div");
    meta.className = "review-meta";
    var author = document.createElement("div");
    author.className = "review-author";
    author.textContent = review.author || "Unknown";
    var timestamp = document.createElement("div");
    timestamp.className = "review-timestamp";
    timestamp.textContent = review.timestamp || "";
    meta.append(author, timestamp);
    header.append(createReviewAvatar(review.author), meta);
    return header;
  }

  function createReactionChips(reactions) {
    if (!reactions) return null;
    var chips = document.createElement("div");
    chips.className = "review-reactions";
    Object.keys(reactions).forEach(function (key) {
      var count = reactions[key];
      if (typeof count === "number" && count > 0 && REACTION_ICONS[key]) {
        var chip = document.createElement("span");
        chip.className = "reaction-chip";
        chip.textContent = REACTION_ICONS[key] + " " + count;
        chips.appendChild(chip);
      }
    });
    return chips.children.length ? chips : null;
  }

  function buildReviewCard(review) {
    var card = document.createElement("article");
    card.className = "review-card";

    var body = document.createElement("div");
    body.className = "review-body";
    body.append(reviewBodyFragment(review.body));
    card.append(createReviewHeader(review), body);

    var reactions = createReactionChips(review.reactions);
    if (reactions) card.appendChild(reactions);
    return card;
  }

  function normalizeReview(rawReview) {
    if (!rawReview || typeof rawReview !== "object") return null;
    var author = typeof rawReview.author === "string" ? rawReview.author : "";
    var body = typeof rawReview.body === "string" ? rawReview.body : "";
    return {
      url: typeof rawReview.url === "string" ? rawReview.url : "",
      author: author,
      timestamp: typeof rawReview.timestamp === "string" ? rawReview.timestamp : "",
      body: body,
      reactions: rawReview.reactions && typeof rawReview.reactions === "object" ? rawReview.reactions : null,
      searchText: (author + " " + plainText(body)).toLowerCase(),
    };
  }

  function normalizeReviews(payload) {
    if (!Array.isArray(payload)) return [];
    return payload.map(normalizeReview).filter(Boolean);
  }

  function readDismissedAt() {
    try {
      return Number(localStorage.getItem(WELCOME_KEY)) || 0;
    } catch (_) {
      return 0;
    }
  }

  function markWelcomeDismissed() {
    try {
      localStorage.setItem(WELCOME_KEY, String(Date.now()));
    } catch (_) {}
  }

  function removeSkeletonCards(container) {
    container.querySelectorAll(".skeleton-card").forEach(function (card) {
      card.remove();
    });
  }

  function showReviewLoadError(elements) {
    removeSkeletonCards(elements.container);
    var error = document.createElement("div");
    error.className = "loading";
    error.textContent = "Failed to load reviews.";
    elements.container.appendChild(error);
    elements.pagination.style.display = "none";
  }

  function fetchReviews() {
    return fetch("./reviews-data.json")
      .then(function (response) {
        if (!response.ok) throw new Error("Failed to load reviews");
        return response.json();
      })
      .then(normalizeReviews);
  }

  function collectElements() {
    return {
      resultCount: document.getElementById("resultCount"),
      input: document.getElementById("searchInput"),
      clear: document.getElementById("clearBtn"),
      noResults: document.getElementById("noResults"),
      pagination: document.getElementById("pagination"),
      firstBtn: document.getElementById("firstBtn"),
      prevBtn: document.getElementById("prevBtn"),
      nextBtn: document.getElementById("nextBtn"),
      lastBtn: document.getElementById("lastBtn"),
      pageInfo: document.getElementById("pageInfo"),
      container: document.getElementById("reviewContainer"),
    };
  }

  function whenDesktop(callback) {
    var gateQuery = window.matchMedia(MOBILE_GATE_QUERY);
    if (!gateQuery.matches) {
      callback();
      return;
    }
    var onGateChange = function (event) {
      if (event.matches) return;
      if (gateQuery.removeEventListener) gateQuery.removeEventListener("change", onGateChange);
      else gateQuery.removeListener(onGateChange);
      callback();
    };
    if (gateQuery.addEventListener) gateQuery.addEventListener("change", onGateChange);
    else gateQuery.addListener(onGateChange);
  }

  function debounce(callback, delay) {
    var timer = null;
    return function () {
      var context = this;
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () {
        callback.apply(context, args);
      }, delay);
    };
  }

  function startReviewsPage() {
    var elements = collectElements();
    var allReviews = [];
    var filteredReviews = [];
    var totalPages = 0;
    var currentPage = 1;

    var welcomeModal = null;
    var welcomeBrowseBtn = null;
    var welcomeReturnFocus = null;

    function clearGrid() {
      elements.container.querySelectorAll(".review-card").forEach(function (card) {
        card.remove();
      });
    }

    function renderPage(reviews, page) {
      clearGrid();
      var start = (page - 1) * PAGE_SIZE;
      var end = Math.min(start + PAGE_SIZE, reviews.length);
      for (var i = start; i < end; i++) {
        elements.container.appendChild(buildReviewCard(reviews[i]));
      }
    }

    function updatePagination() {
      elements.pageInfo.textContent = totalPages === 0 ? "0 / 0" : currentPage + " / " + totalPages;
      var firstPage = totalPages === 0 || currentPage <= 1;
      var lastPage = totalPages === 0 || currentPage >= totalPages;
      elements.firstBtn.disabled = firstPage;
      elements.prevBtn.disabled = firstPage;
      elements.nextBtn.disabled = lastPage;
      elements.lastBtn.disabled = lastPage;
    }

    function goToPage(page) {
      currentPage = totalPages === 0 ? 1 : Math.max(1, Math.min(page, totalPages));
      renderPage(filteredReviews, currentPage);
      elements.resultCount.textContent = filteredReviews.length + " reviews";
      elements.noResults.style.display = filteredReviews.length === 0 ? "block" : "none";
      elements.pagination.style.display = filteredReviews.length === 0 ? "none" : "flex";
      updatePagination();
    }

    function applySearch(query) {
      var normalizedQuery = query.trim().toLowerCase();
      filteredReviews = normalizedQuery
        ? allReviews.filter(function (review) {
            return review.searchText.includes(normalizedQuery);
          })
        : allReviews;
      totalPages = Math.ceil(filteredReviews.length / PAGE_SIZE);
      goToPage(1);
    }

    function clearSearch() {
      elements.input.value = "";
      elements.clear.style.display = "none";
      applySearch("");
      elements.input.focus();
    }

    function welcomeDismissedRecently() {
      var dismissedAt = readDismissedAt();
      return dismissedAt > 0 && (Date.now() - dismissedAt) < WELCOME_TTL_MS;
    }

    function closeWelcome() {
      if (!welcomeModal || welcomeModal.hidden) return;
      welcomeModal.hidden = true;
      document.body.classList.remove("has-open-modal");
      document.removeEventListener("keydown", handleWelcomeKeydown);
      markWelcomeDismissed();
      var returnFocus = welcomeReturnFocus;
      welcomeReturnFocus = null;
      var target = returnFocus && returnFocus !== document.body ? returnFocus : elements.input;
      if (target && target.focus) target.focus();
    }

    function handleWelcomeKeydown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeWelcome();
        return;
      }
      dialogA11y.trapTabKey(event, welcomeModal);
    }

    function openWelcome() {
      welcomeModal.hidden = false;
      document.body.classList.add("has-open-modal");
      welcomeReturnFocus = document.activeElement;
      document.addEventListener("keydown", handleWelcomeKeydown);
      welcomeBrowseBtn.focus();
    }

    function initWelcomeModal() {
      welcomeModal = document.getElementById("welcomeModal");
      welcomeBrowseBtn = welcomeModal ? welcomeModal.querySelector(".welcome-modal-browse") : null;
      if (!welcomeModal || !welcomeBrowseBtn) return;
      if (welcomeDismissedRecently()) return;
      welcomeModal.querySelectorAll("[data-welcome-close]").forEach(function (node) {
        node.addEventListener("click", closeWelcome);
      });
      openWelcome();
    }

    function bindSearchControls() {
      elements.input.addEventListener("input", debounce(function () {
        elements.clear.style.display = elements.input.value ? "flex" : "none";
        applySearch(elements.input.value);
      }, 300));
      elements.clear.addEventListener("click", clearSearch);
      elements.input.addEventListener("keydown", function (event) {
        if (event.key === "Escape") clearSearch();
      });
    }

    function bindPaginationControls() {
      elements.firstBtn.addEventListener("click", function () { goToPage(1); });
      elements.prevBtn.addEventListener("click", function () {
        if (currentPage > 1) goToPage(currentPage - 1);
      });
      elements.nextBtn.addEventListener("click", function () {
        if (currentPage < totalPages) goToPage(currentPage + 1);
      });
      elements.lastBtn.addEventListener("click", function () { goToPage(totalPages); });
    }

    function loadReviews() {
      fetchReviews()
        .then(function (reviews) {
          removeSkeletonCards(elements.container);
          allReviews = reviews;
          filteredReviews = allReviews;
          totalPages = Math.ceil(allReviews.length / PAGE_SIZE);
          elements.resultCount.textContent = allReviews.length + " reviews";
          goToPage(1);
        })
        .catch(function () {
          showReviewLoadError(elements);
        });
    }

    function initThemeToggle() {
      var themeBtn = document.getElementById("themeToggle");
      themeToggle.updateLogos();
      if (themeBtn) themeBtn.addEventListener("click", themeToggle.toggle);
    }

    initWelcomeModal();
    bindSearchControls();
    bindPaginationControls();
    loadReviews();
    initThemeToggle();
  }

  function initReviewsPage() {
    whenDesktop(startReviewsPage);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initReviewsPage);
  } else {
    initReviewsPage();
  }
})();
