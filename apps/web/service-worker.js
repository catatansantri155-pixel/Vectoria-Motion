/* global self, caches, Request, URL, fetch */
const prefix = 'vectoria-motion-';
const cacheName = prefix + '__BUILD_ID__';
const assets = /* PRECACHE */ [];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(
    assets.map(url => new Request(url, {cache: 'reload'}))
  )));
});

self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)))),
    self.clients.claim(),
  ]));
});

self.addEventListener('fetch', event => {
  const {request} = event;
  const url = new URL(request.url);
  if(request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if(request.mode === 'navigate'){
    event.respondWith(fetch(request).catch(async () => (await caches.open(cacheName)).match('/')));
    return;
  }
  if(assets.includes(url.pathname)){
    event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(url.pathname)) ?? fetch(request)));
  }
});
