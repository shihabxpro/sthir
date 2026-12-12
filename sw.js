/* ==========================================================================
   সবর — service worker
   - the app shell is precached, so the app opens offline
   - every file is served from cache and refreshed in the background
   - navigations try the network first, then fall back to the cached shell
   - bump CACHE_VERSION whenever the shell changes; old caches are dropped
   ========================================================================== */

"use strict";

var CACHE_VERSION = "v16";
var SHELL_CACHE = "sthir-shell-" + CACHE_VERSION;

var SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./i18n.js",
  "./sos.js",
  "./manifest.webmanifest",
  "./fonts/anek-bangla.css",
  "./fonts/anek-bangla-bengali.woff2",
  "./fonts/anek-bangla-latin.woff2",
  "./fonts/anek-bangla-latin-ext.woff2",
  "./fonts/english.css",
  "./fonts/fraunces-latin.woff2",
  "./fonts/instrument-sans-latin.woff2",
  "./icons/logo.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then(function (cache) {
        return cache.addAll(SHELL);
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (key) {
              return key !== SHELL_CACHE;
            })
            .map(function (key) {
              return caches.delete(key);
            })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

function fetchAndStore(request, cacheName) {
  return fetch(request).then(function (response) {
    if (response && (response.ok || response.type === "opaque")) {
      var copy = response.clone();

      caches.open(cacheName).then(function (cache) {
        cache.put(request, copy);
      });
    }

    return response;
  });
}

function staleWhileRevalidate(request, cacheName) {
  return caches.match(request).then(function (cached) {
    var network = fetchAndStore(request, cacheName).catch(function () {
      return cached;
    });

    return cached || network;
  });
}

self.addEventListener("fetch", function (event) {
  var request = event.request;

  if (request.method !== "GET") return;

  var url = new URL(request.url);

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          var copy = response.clone();

          caches.open(SHELL_CACHE).then(function (cache) {
            cache.put("./index.html", copy);
          });

          return response;
        })
        .catch(function () {
          return caches
            .match("./index.html")
            .then(function (cached) {
              return cached || caches.match("./");
            });
        })
    );
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(request, SHELL_CACHE));
    return;
  }
});
