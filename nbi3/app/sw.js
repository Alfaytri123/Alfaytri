// Keeps the whole app on the phone so it opens without internet. Change VERSION with every release.
const VERSION = 'nbi3-1';
const FILES = ['./', 'index.html', 'app.css', 'manifest.json', 'js/core.js', 'js/wilayas.js', 'js/i18n.js', 'js/art.js', 'js/sample.js', 'js/poster.js', 'js/app.js',
  'fonts/lalezar-arabic.woff2', 'fonts/lalezar-latin.woff2', 'fonts/lalezar-latin-ext.woff2', 'fonts/readex-arabic.woff2', 'fonts/readex-latin.woff2', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('nbi3-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
