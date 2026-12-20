// Service Worker minimal CashPlay Music pour l'installabilité PWA (Android / Desktop)
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', () => {
  // Pass-through réseau natif pour ne pas interférer avec le streaming audio ni l'API
});
