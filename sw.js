/* Dyna Play: newest files when online, saved copy when offline */
var CACHE = 'dyna-v1';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  var ours = url.origin === location.origin || url.hostname === 'www.gstatic.com' || url.hostname === 'cdnjs.cloudflare.com';
  if (e.request.method !== 'GET' || !ours) return;
  e.respondWith(fetch(e.request).then(function (res) {
    if (res.status === 200) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
    }
    return res;
  }).catch(function () { return caches.match(e.request); }));
});
