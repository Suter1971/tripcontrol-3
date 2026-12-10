'use strict';
// Only the application shell is cached. User data and Firebase requests are untouched.
const VERSION = '0.4.45';
const PREFIX = 'tripcontrol-3-shell-' + self.registration.scope + '-';
const CACHE = PREFIX + VERSION;
const ROOT = new URL('./', self.registration.scope);
const INDEX = new URL('index.html', ROOT).href;
const ASSETS = ['manifest.webmanifest','icon-192.png?v=045','icon-512.png?v=045','icon-maskable-512.png'].map(p => new URL(p,ROOT).href);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const response = await fetch(INDEX, {cache:'reload'});
    if (!response.ok || !(await response.clone().text()).includes('name="tc-app-version" content="'+VERSION+'"')) {
      throw new Error('TripControl: application release is not yet fully deployed');
    }
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS.map(url => new Request(url,{cache:'reload'})));
    await cache.put(INDEX,response);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== ROOT.origin) return;
  const isApp = url.pathname === ROOT.pathname || url.pathname === new URL(INDEX).pathname;
  if (req.mode === 'navigate' && isApp) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(INDEX)) || fetch(req);
    })());
    return;
  }
  if (ASSETS.includes(url.href)) event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(req)) || fetch(req);
  })());
});
