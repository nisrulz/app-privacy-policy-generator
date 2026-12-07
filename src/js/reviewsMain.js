document.addEventListener("DOMContentLoaded", function () {
  var el = {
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

  var REACTION_ICONS = {
    heart: "\u2764\uFE0F", thumbs_up: "\uD83D\uDC4D", thumbs_down: "\uD83D\uDC4E",
    laugh: "\uD83D\uDE04", hooray: "\uD83C\uDF89", confused: "\uD83D\uDE15",
    rocket: "\uD83D\uDE80", eyes: "\uD83D\uDC40"
  };

  var GRADIENTS = [
    "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
    "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
    "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
    "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
    "linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)",
    "linear-gradient(135deg, #fccb90 0%, #d57eeb 100%)",
    "linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)",
    "linear-gradient(135deg, #f5576c 0%, #ff6a88 100%)",
    "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    "linear-gradient(135deg, #89f7fe 0%, #66a6ff 100%)",
    "linear-gradient(135deg, #fddb92 0%, #d1fdff 100%)",
    "linear-gradient(135deg, #9890e3 0%, #b1f4cf 100%)",
    "linear-gradient(135deg, #ebc0fd 0%, #d9ded8 100%)",
    "linear-gradient(135deg, #f6d365 0%, #fda085 100%)",
    "linear-gradient(135deg, #fbc2eb 0%, #a6c1ee 100%)",
    "linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)",
    "linear-gradient(135deg, #cfd9df 0%, #e2ebf0 100%)",
    "linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)",
    "linear-gradient(135deg, #d4fc79 0%, #96e6a1 100%)"
  ];

  function hashString(str) {
    var hash = 0;
    for (var i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  }

  function applyGradients() {
    var avatars = document.querySelectorAll(".review-avatar[data-author]");
    for (var i = 0; i < avatars.length; i++) {
      var author = avatars[i].dataset.author || "";
      var gradient = GRADIENTS[hashString(author) % GRADIENTS.length];
      avatars[i].style.background = gradient;
    }
  }

  var PAGE_SIZE = 9;
  var allReviews = [];
  var filteredReviews = [];
  var totalPages = 0;
  var currentPage = 1;

  function githubCommentURL(rawURL) {
    try {
      var parsed = new URL(rawURL);
      if (parsed.protocol === "https:" && parsed.hostname === "github.com") return parsed.href;
    } catch (_) {}
    return "https://github.com/nisrulz/app-privacy-policy-generator/issues/65";
  }

  function plainText(html) {
    var template = document.createElement("template");
    template.innerHTML = String(html || "");
    return template.content.textContent || "";
  }

  function reviewBodyFragment(bodyHTML) {
    var template = document.createElement("template");
    template.innerHTML = String(bodyHTML || "");
    var allowedTags = new Set(["P", "BR", "STRONG", "EM", "A", "UL", "OL", "LI", "BLOCKQUOTE", "CODE", "PRE", "IMG", "H1", "H2", "H3", "H4"]);
    Array.from(template.content.querySelectorAll("*")).reverse().forEach(function (node) {
      if (!allowedTags.has(node.tagName)) {
        node.replaceWith(document.createTextNode(node.textContent || ""));
        return;
      }
      var href = node.getAttribute("href");
      var src = node.getAttribute("src");
      var alt = node.getAttribute("alt") || "";
      Array.from(node.attributes).forEach(function (attribute) {
        node.removeAttribute(attribute.name);
      });
      if (node.tagName === "A" && href) {
        try {
          var link = new URL(href, location.origin);
          if (["http:", "https:"].includes(link.protocol)) {
            node.setAttribute("href", link.href);
            node.setAttribute("target", "_blank");
            node.setAttribute("rel", "noopener noreferrer");
          }
        } catch (_) {}
      }
      if (node.tagName === "IMG" && src) {
        try {
          var image = new URL(src, location.origin);
          if (image.origin === location.origin && image.pathname.startsWith("/downloaded_images/")) {
            node.setAttribute("src", image.pathname);
            node.setAttribute("alt", alt);
            node.setAttribute("loading", "lazy");
          }
        } catch (_) {}
      }
    });
    return template.content;
  }

  function buildReviewCard(r) {
    var card = document.createElement("article");
    card.className = "review-card";

    var header = document.createElement("a");
    header.className = "review-header";
    header.href = githubCommentURL(r.url);
    header.target = "_blank";
    header.rel = "noopener noreferrer";
    header.setAttribute("aria-label", "View review by " + (r.author || "unknown") + " on GitHub");

    var avatar = document.createElement("div");
    avatar.className = "review-avatar";
    avatar.style.background = GRADIENTS[hashString(r.author || "") % GRADIENTS.length];
    avatar.dataset.author = r.author || "";
    avatar.textContent = r.author ? r.author.charAt(0) : "?";

    var meta = document.createElement("div");
    meta.className = "review-meta";
    var author = document.createElement("div");
    author.className = "review-author";
    author.textContent = r.author || "Unknown";
    var timestamp = document.createElement("div");
    timestamp.className = "review-timestamp";
    timestamp.textContent = r.timestamp || "";
    meta.append(author, timestamp);
    header.append(avatar, meta);

    var body = document.createElement("div");
    body.className = "review-body";
    body.append(reviewBodyFragment(r.body));
    card.append(header, body);

    if (r.reactions) {
      var chips = document.createElement("div");
      chips.className = "review-reactions";
      Object.keys(r.reactions).forEach(function (key) {
        if (r.reactions[key] > 0 && REACTION_ICONS[key]) {
          var chip = document.createElement("span");
          chip.className = "reaction-chip";
          chip.textContent = REACTION_ICONS[key] + " " + r.reactions[key];
          chips.appendChild(chip);
        }
      });
      if (chips.children.length) card.appendChild(chips);
    }

    return card;
  }

  function clearGrid() {
    el.container.querySelectorAll(".review-card").forEach(function (c) { c.remove(); });
  }

  function buildHeaderCard() {
    var header = document.createElement("a");
    header.href = "https://github.com/nisrulz/app-privacy-policy-generator/issues/65";
    header.target = "_blank";
    header.rel = "noopener noreferrer";
    header.className = "review-card header-card";

    var body = document.createElement("div");
    body.className = "review-body";
    var image = document.createElement("img");
    image.src = "./downloaded_images/banner.jpg";
    image.alt = "Banner Image";
    image.loading = "lazy";
    var message = document.createElement("p");
    message.textContent = "Welcome to our virtual Guest Book! Feel free to leave some kind words about App Privacy Policy Generator, share your success stories, or even brag about the big names using our app.";
    var action = document.createElement("p");
    action.className = "click-here";
    action.textContent = "Click on this card to comment";
    body.append(image, message, action);
    header.appendChild(body);
    return header;
  }

  function renderPage(reviews, page) {
    clearGrid();
    if (page === 1) el.container.appendChild(buildHeaderCard());
    var start = (page - 1) * PAGE_SIZE;
    var end = Math.min(start + PAGE_SIZE, reviews.length);
    for (var i = start; i < end; i++) {
      el.container.appendChild(buildReviewCard(reviews[i]));
    }
  }

  function updatePagination() {
    el.pageInfo.textContent = totalPages === 0 ? "0 / 0" : currentPage + " / " + totalPages;
    el.firstBtn.disabled = totalPages === 0 || currentPage <= 1;
    el.prevBtn.disabled = totalPages === 0 || currentPage <= 1;
    el.nextBtn.disabled = totalPages === 0 || currentPage >= totalPages;
    el.lastBtn.disabled = totalPages === 0 || currentPage >= totalPages;
  }

  function goToPage(page) {
    currentPage = totalPages === 0 ? 1 : Math.max(1, Math.min(page, totalPages));
    renderPage(filteredReviews, currentPage);
    el.resultCount.textContent = filteredReviews.length + " reviews";
    el.noResults.style.display = filteredReviews.length === 0 ? "block" : "none";
    el.pagination.style.display = filteredReviews.length === 0 ? "none" : "flex";
    updatePagination();
  }

  function search(query) {
    var q = query.trim().toLowerCase();
    if (q) {
      filteredReviews = allReviews.filter(function (r) {
        return r.searchText.includes(q);
      });
    } else {
      filteredReviews = allReviews;
    }
    totalPages = Math.ceil(filteredReviews.length / PAGE_SIZE);
    goToPage(1);
  }

  function clearSearch() {
    el.input.value = "";
    el.clear.style.display = "none";
    filteredReviews = allReviews;
    totalPages = Math.ceil(filteredReviews.length / PAGE_SIZE);
    goToPage(1);
    el.input.focus();
  }

  function debounce(fn, delay) {
    var timer, leading = false;
    return function () {
      var ctx = this, args = arguments;
      if (!leading) { leading = true; fn.apply(ctx, args); }
      clearTimeout(timer);
      timer = setTimeout(function () { leading = false; fn.apply(ctx, args); }, delay);
    };
  }

  function init() {
    el.input.addEventListener("input", debounce(function () {
      el.clear.style.display = el.input.value ? "flex" : "none";
      search(el.input.value);
    }, 300));
    el.clear.addEventListener("click", clearSearch);
    el.input.addEventListener("keydown", function (e) { if (e.key === "Escape") clearSearch(); });
    el.firstBtn.addEventListener("click", function () { goToPage(1); });
    el.prevBtn.addEventListener("click", function () { if (currentPage > 1) goToPage(currentPage - 1); });
    el.nextBtn.addEventListener("click", function () { if (currentPage < totalPages) goToPage(currentPage + 1); });
    el.lastBtn.addEventListener("click", function () { goToPage(totalPages); });

    applyGradients();

    fetch("./reviews-data.json")
      .then(function (res) { return res.json(); })
      .then(function (reviews) {
        el.container.querySelectorAll(".skeleton-card").forEach(function (s) { s.remove(); });
        allReviews = Array.isArray(reviews) ? reviews.map(function (review) {
          review.searchText = ((review.author || "") + " " + plainText(review.body)).toLowerCase();
          return review;
        }) : [];
        filteredReviews = allReviews;
        totalPages = Math.ceil(allReviews.length / PAGE_SIZE);
        el.resultCount.textContent = allReviews.length + " reviews";
        goToPage(1);
        applyGradients();
      })
      .catch(function () {
        el.container.querySelectorAll(".skeleton-card").forEach(function (s) { s.remove(); });
        var error = document.createElement("div");
        error.className = "loading";
        error.textContent = "Failed to load reviews.";
        el.container.appendChild(error);
        el.pagination.style.display = "none";
      });
  }

  init();

  var themeBtn = document.getElementById("themeToggle");
  themeToggle.updateGlyphs();
  themeToggle.updateLogos();
  themeBtn.addEventListener("click", themeToggle.toggle);
});
