/* Resonancia — Service Worker */
const CACHE = 'resonancia-v1';
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

// Instala: guarda la interfaz base
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

// Activa: limpia versiones viejas del caché
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Peticiones:
// - Last.fm (ws.audioscrobbler.com): siempre a la red (datos en vivo).
// - Resto (interfaz, fuentes, librería Excel): intenta red y si falla usa caché.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.hostname.includes('audioscrobbler.com')) {
    return; // deja pasar la petición de la API a la red
  }

  e.respondWith(
    fetch(req)
      .then((res) => {
        // Cachea una copia de lo que sí se pueda (misma-origen y CDNs)
        const copia = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copia)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
  );
});
