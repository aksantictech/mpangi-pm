// Service worker minimal — cache des écrans essentiels et repli hors-ligne.
// Volontairement simple : conforme à l'exigence "application légère, faible
// connectivité" du cahier des charges (pas de librairie tierce).

const CACHE_NAME = "mpangi-pm-v2";
// Uniquement des assets vraiment statiques : /dashboard et /contracts sont
// des pages authentifiées et personnalisées — les précacher à l'installation
// risquerait de servir un tableau de bord périmé après une mise à jour du
// code. Elles sont mises en cache "à la volée" par le gestionnaire fetch
// ci-dessous, dès la première visite (réseau d'abord, cache en repli).
const APP_SHELL = ["/offline.html", "/manifest.webmanifest", "/icons/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Réseau d'abord pour les pages HTML, avec repli sur le cache puis la page hors-ligne.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match("/offline.html")))
    );
    return;
  }

  // Cache d'abord pour les assets statiques (polices, icônes, JS/CSS Next).
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request)
          .then((response) => {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            return response;
          })
          .catch(() => cached)
    )
  );
});
