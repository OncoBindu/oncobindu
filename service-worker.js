var CACHE_NAME = 'oncobindu-shell-v1';
var APP_ROOT = new URL('./', self.registration.scope);
var SHELL_URLS = [
  APP_ROOT.href,
  new URL('manifest.json', APP_ROOT).href,
  new URL('icons/oncobindu.svg', APP_ROOT).href
];

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache) { return cache.addAll(SHELL_URLS); })
      .then(function() { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys()
      .then(function(cacheNames) {
        return Promise.all(cacheNames.filter(function(name) {
          return name.indexOf('oncobindu-shell-') === 0 && name !== CACHE_NAME;
        }).map(function(name) { return caches.delete(name); }));
      })
      .then(function() { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(event) {
  var request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(function(response) {
        if (response.ok) {
          var copy = response.clone();
          return caches.open(CACHE_NAME)
            .then(function(cache) { return cache.put(request, copy); })
            .then(function() { return response; });
        }
        return response;
      }).catch(function() {
        return caches.match(request).then(function(cached) {
          return cached || caches.match(APP_ROOT.href);
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(function(cached) {
      if (cached) return cached;
      return fetch(request).then(function(response) {
        if (response.ok) {
          var copy = response.clone();
          return caches.open(CACHE_NAME)
            .then(function(cache) { return cache.put(request, copy); })
            .then(function() { return response; });
        }
        return response;
      });
    })
  );
});
