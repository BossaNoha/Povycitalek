const version = "5a13a55d5975ba0907980927817a26841f7608ad7a62bdbc4ea767c5db1ecfdc";
const files = ["./icon.png","./index.html","./manifest.webmanifest","./metadata.json","./_expo/static/js/web/index-834f52d8e07d298ea9a2efe40ea78a56.js"];
const prefix = 'povycitalek:' + self.registration.scope + ':';
const current = prefix + version;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(current).then(cache =>
    cache.addAll(files.map(file => new Request(new URL(file, self.registration.scope), { cache: 'reload' })))
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== current) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const key = request.mode === 'navigate' ? './index.html' : request;
  event.respondWith(caches.open(current).then(async cache =>
    (await cache.match(key)) || fetch(request)
  ));
});
