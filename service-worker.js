const CACHE_PREFIX = "our-little-arcade-";
const CACHE = CACHE_PREFIX + "v15";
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
  "./games/first-flight/game.js",
  "./games/first-flight/cover.webp",
  "./games/carols/carols.css",
  "./games/carols/game.js",
  "./games/carols/lesson-data.js",
  "./games/carols/nova-radist.js",
  "./games/carols/song.js",
  "./assets/shchedryk/swallow.webp",
  "./assets/shchedryk/pictures.webp",
  "./assets/shchedryk/solomiya/complete.mp3",
  ...Array.from({ length: 12 }, (_, index) => `./assets/shchedryk/solomiya/line-${index + 1}.mp3`),
  "./assets/nova-radist/star.webp",
  "./assets/nova-radist/pictures-a.webp",
  "./assets/nova-radist/pictures-b.webp",
  "./assets/nova-radist/shepherds.webp",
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

async function cachedAudioRange(cached, range) {
  const file = await cached.blob();
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range);
  if (!match || (!match[1] && !match[2])) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${file.size}` } });
  const start = match[1] ? Number(match[1]) : Math.max(0, file.size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), file.size - 1) : file.size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${file.size}` } });
  const body = file.slice(start, end + 1);
  return new Response(body, {
    status: 206,
    headers: {
      "Accept-Ranges": "bytes",
      "Content-Type": file.type || "audio/mpeg",
      "Content-Length": String(body.size),
      "Content-Range": `bytes ${start}-${end}/${file.size}`,
    },
  });
}

self.addEventListener("fetch", (event) => {
  if (LOCAL_PREVIEW || event.request.method !== "GET" || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(event.request);
      if (cached) {
        const range = event.request.headers.get("Range");
        return range && event.request.destination === "audio" ? cachedAudioRange(cached, range) : cached;
      }
      const flight = new URL("games/first-flight/Flight.html", self.registration.scope);
      const flightDocument = event.request.url === flight.href;
      try {
        const response = await fetch(event.request);
        const logos = new URL("public/logos/", self.registration.scope);
        const logoImage = event.request.destination === "image" && event.request.url.startsWith(logos.href);
        if (response.ok && (logoImage || flightDocument)) {
          event.waitUntil(cache.put(event.request, response.clone()).catch(() => {}));
        }
        return response;
      } catch {
        if (event.request.mode === "navigate" && !flightDocument) return (await cache.match("./index.html")) ?? Response.error();
        return Response.error();
      }
    })
  );
});
