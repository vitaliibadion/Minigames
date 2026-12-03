const CACHE_PREFIX = "our-little-arcade-";
const CACHE = CACHE_PREFIX + "v8";
const LOCAL_PREVIEW = ["localhost", "127.0.0.1", "[::1]"].includes(self.location.hostname);
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./core/progress.js",
  "./core/storage.js",
  "./core/sound.js",
  "./games/index.js",
  "./games/car-logos/car-logos.css",
  "./games/car-logos/game.js",
  "./games/car-logos/logos.js",
  "./games/car-logos/questions.js",
  "./games/car-logos/records.js",
  "./games/car-logos/round.js",
  "./games/car-logos/screens.js",
  "./games/car-logos/speech.js",
  "./public/logos/brands.json",
  "./public/logos/audi.png",
  "./public/logos/bmw.png",
  "./public/logos/porsche.png",
  "./games/tanks/art.js",
  "./games/tanks/engine.js",
  "./games/tanks/game.js",
  "./games/tanks/tanks.css",
  "./games/dragon-cave/art.js",
  "./games/dragon-cave/board.js",
  "./games/dragon-cave/game.js",
  "./games/dragon-cave/records.js",
  "./games/dragon-cave/round.js",
  "./games/dragon-cave/dragon-cave.css",
  "./games/star-garden/star-garden.js",
  "./games/star-garden/star-garden.css",
  "./assets/comic-patrol.webp",
  "./assets/dragon-rainbow.webp",
  "./assets/icons/icon.svg",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  const ready = LOCAL_PREVIEW ? Promise.resolve() : caches.open(CACHE).then((cache) => cache.addAll(ASSETS));
  event.waitUntil(ready.then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && (LOCAL_PREVIEW || key !== CACHE)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (LOCAL_PREVIEW || event.request.method !== "GET" || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(event.request);
      if (cached) return cached;
      try {
        const response = await fetch(event.request);
        const logos = new URL("public/logos/", self.registration.scope);
        if (response.ok && event.request.destination === "image" && event.request.url.startsWith(logos.href)) {
          event.waitUntil(cache.put(event.request, response.clone()).catch(() => {}));
        }
        return response;
      } catch {
        if (event.request.mode === "navigate") return (await cache.match("./index.html")) ?? Response.error();
        return Response.error();
      }
    })
  );
});
