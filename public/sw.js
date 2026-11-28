// Money Book service worker: makes the app open offline.
// Bump VERSION whenever you deploy a new index.html, loans.html, app.css, core.js or app.js so phones pick it up.
const VERSION = "money-book-20261128182417";
const SHELL = [
  "/",
  "/index.html",
  "/loans",
  "/app.css",
  "/core.js",
  "/app.js",
  "/manifest.webmanifest",
  "/icons/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/icons/favicon-32.png"
];
const RUNTIME = "loan-book-runtime"; // fonts and avatars, kept across versions

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== RUNTIME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Never touch the data API or Cloudflare's sign-in pages.
  if (url.origin === self.location.origin && (url.pathname.startsWith("/api/") || url.pathname.startsWith("/cdn-cgi/"))) return;

  // The pages open instantly from the copy saved with this version; a new deploy ships a new
  // VERSION, which saves fresh copies and the page reloads once onto them.
  // "?fresh" goes straight to the network so Cloudflare's sign-in can run.
  if (req.mode === "navigate") {
    if (url.searchParams.has("fresh")) return;
    const page = /^\/loans(\.html)?$/.test(url.pathname) ? "/loans" : "/";
    event.respondWith(
      caches.match(page).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok && res.type === "basic" && !res.redirected) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(page, copy));
        }
        return res;
      }))
    );
    return;
  }

  // Fonts and avatars: use the saved copy if there is one, otherwise fetch and save it.
  if (["fonts.googleapis.com", "fonts.gstatic.com", "api.dicebear.com"].includes(url.hostname)) {
    event.respondWith(
      caches.open(RUNTIME).then((c) =>
        c.match(req).then((hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok || res.type === "opaque") c.put(req, res.clone());
            return res;
          })
        )
      )
    );
    return;
  }

  // Everything else from this site (styles, code, icons, manifest): the copy saved with this version, so it always matches the pages.
  if (url.origin === self.location.origin) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req, { credentials: "same-origin" })));
  }
});
