/* Offline support: the site's own files are cached on first visit and served
   from the cache, then refreshed in the background (stale-while-revalidate).
   Change VERSION to drop old caches after a release. Nothing from other sites is cached. */
'use strict';
const VERSION = 'jam-2026.12.18b';
const CORE = ['./', 'index.html', 'styles.css', 'chords.js', 'i18n.js', 'songs.js', 'sources.js', 'jams.js', 'recordings.js', 'charts.js', 'setlist.js', 'app.js',
  'vendor/qrcode.js', 'manifest.webmanifest', 'assets/icon.svg', 'assets/icon-192.png', 'assets/rehearsal.webp',
  'assets/fonts/gveret-levin-hebrew.woff2', 'assets/fonts/gveret-levin-latin.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/live/') || url.pathname.includes('/api/') || /\.(mp4|mp3)$/i.test(url.pathname)) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const key = url.pathname.endsWith('/') ? req : new Request(url.origin + url.pathname);
    const hit = await cache.match(key);
    const fresh = fetch(req).then(res => { if (res.ok) cache.put(key, res.clone()); return res; }).catch(() => hit || cache.match('index.html'));
    if (hit) { e.waitUntil(fresh); return hit; }
    return fresh;
  }));
});
