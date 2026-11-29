// Service worker Frigo Futé — v2
// Stratégies :
//  - navigation (index.html)  : réseau d'abord, cache en secours (hors-ligne)
//  - /assets/* (noms hachés)   : cache d'abord (immuables)
//  - autres fichiers de l'app  : cache puis mise à jour en arrière-plan
// Jamais de cache pour Supabase / autres origines, ni pour une réponse non OK
// (sinon une page 401 / SSO pourrait être mémorisée).
// Pour forcer le renouvellement chez tout le monde : changer CACHE_NAME.
const CACHE_NAME = "frigo-fute-v2";
const PRECACHE = ["/", "/manifest.json", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => {})))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

function putIfOk(request, response) {
  if (response && response.ok && response.type === "basic") {
    const copy = response.clone();
    caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation : réseau d'abord
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok && res.type === "basic") {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("/", copy));
          }
          return res;
        })
        .catch(() => caches.match("/"))
    );
    return;
  }

  // Fichiers hachés : cache d'abord
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request).then((res) => putIfOk(request, res)))
    );
    return;
  }

  // Le reste : cache, rafraîchi en arrière-plan
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request).then((res) => putIfOk(request, res)).catch(() => cached);
      return cached || network;
    })
  );
});