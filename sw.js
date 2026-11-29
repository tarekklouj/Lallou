/* Petite Maline : fonctionnement hors connexion */
const CORE = 'pm-core-v5', VOIX = 'pm-voix2';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './voix2/index.json'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CORE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CORE && k !== VOIX).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Voix et polices : on garde une copie, on la réutilise ensuite
  if ((url.origin === location.origin && /\/voix2\/.+\.mp3$/.test(url.pathname)) || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(VOIX).then(c => c.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }))));
    return;
  }
  // Le reste : réseau d’abord (pour recevoir les mises à jour), copie locale si pas de connexion
  e.respondWith(fetch(req).then(res => {
    if (res.ok && (url.origin === location.origin || url.hostname === 'fonts.googleapis.com')) { const cl = res.clone(); caches.open(CORE).then(c => c.put(req, cl)); }
    return res;
  }).catch(() => caches.match(req).then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});
