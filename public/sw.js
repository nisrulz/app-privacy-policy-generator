/*
  App Privacy Policy Generator — Service Worker
  Caches static assets for offline use and reduced server load.
*/

const CACHE_NAME = "app-privacy-policy-v11";

const PRECACHE_URLS = [
  "/index.html",
  "/404.html",
  "/de/index.html",
  "/css/style.min.css",
  "/css/404.min.css",
  "/js/boot.min.js",
  "/js/a11y.min.js",
  "/js/main.min.js",
  "/js/themeToggle.min.js",
  "/js/swRegister.min.js",
  "/js/utils.min.js",
  "/js/thirdpartyservices.min.js",
  "/js/locale.min.js",
  "/de/js/locale.min.js",
  "/js/locales.min.js",
  "/js/flycricket.min.js",
  "/js/vendor/vue.global.prod.js",
  "/favicon-32x32.png",
  "/favicon-16x16.png",
  "/android-chrome-192x192.png",
  "/android-chrome-512x512.png",
  "/apple-touch-icon.png",
  "/site.webmanifest",
  "/images/app_graphics/girl_img.png",
  "/images/app_graphics/girl_img_dark.png",
  "/images/app_graphics/404.svg",
  "/images/app_icons/disclaimer.svg"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          cache.add(new Request(url, { cache: "no-cache" }))
        )
      )
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.allSettled(
        names
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (url.origin !== location.origin) return;
  if (request.method !== "GET") return;
  if (url.pathname.startsWith("/cdn-cgi/")) return;

  if (
    request.mode === "navigate" ||
    request.destination === "script" ||
    request.destination === "style"
  ) {
    event.respondWith(networkFirst(request));
  } else {
    event.respondWith(staleWhileRevalidate(event));
  }
});

function isCacheableResponse(response) {
  return response.status === 200 && response.type === "basic";
}

async function staleWhileRevalidate(event) {
  const { request } = event;
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  const fetchPromise = fetch(request).then(async (response) => {
    if (isCacheableResponse(response)) {
      try {
        await cache.put(request, response.clone());
      } catch (_) {}
    }
    return response;
  }).catch(() => null);

  if (cached) {
    event.waitUntil(fetchPromise);
    return cached;
  }
  return (await fetchPromise) || new Response("", { status: 504 });
}

async function networkFirst(request) {
  const url = new URL(request.url);
  const locale = url.pathname.match(/^\/([a-z]{2})(?:\/|\/index\.html)?$/);
  const cacheKey = url.pathname === "/"
    ? "/index.html"
    : locale
      ? `/${locale[1]}/index.html`
      : request;
  const cache = await caches.open(CACHE_NAME);

  try {
    const response = await fetch(request);
    if (isCacheableResponse(response)) {
      await cache.put(cacheKey, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
    if (request.mode === "navigate") {
      const offlineShell = await cache.match("/index.html");
      if (offlineShell) return offlineShell;
    }
    return new Response("Offline", { status: 503 });
  }
}
