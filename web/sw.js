const APP_VERSION = '20.4.0';
const BUILD = '2026.12.24.18';
const CACHE_PREFIX = 'treinoapp-';
const CACHE_NAME = `${CACHE_PREFIX}v${APP_VERSION}-${BUILD}`;
const FOOD_LIBRARY_ASSETS = ['./food-library.js', './food-library.css'];
const QUICK_FLOW_ASSETS = ['./quick-nutrition.js', './workout-flow.js', './quick-flow.css'];
const COMPANION_ASSETS = ['./lan-protocol.js','./lan-sync.js','./companion-features.js','./companion.css'];
const WEIGHT_PROJECTION_ASSETS = ['./weight-projection.js', './weight-projection.css'];
const MOBILE_TRAINING_ASSETS = ['./training-mobile.js', './training-mobile.css', './weight-page.js'];
const NUTRITION_DIARY_ASSETS = ['./nutrition-diary.js', './nutrition-diary.css', './hydration.js'];
const APP_SHELL = ['./editors204.js','./boot20.js','./rescue20.html','./performance.js','./tools17.js','./builder18.js','./focus183.js','./storage18.js','./backup17.js','./premium.js','./experience.js','./navigation15.js','./coach.js','./review.js','./pulse.js','./pulse.css','./visual19.css','./visual19.js','./inter-latin-wght-normal.woff2','./', './index.html', './mobile-ui.css', './mobile-fixes.css', './mobile-fixes.js', './nutrition-portions.js', './workflow-features.css', './workflow-store.js', './nutrition-workflow.js', './exercise-toolkit.js', './load-conventions.js', './muscle-goals.js', './progress-quality.js', './meal-shortcuts.js', './food-label.js', './onehand-workout.js', './recycle-bin.js', './release12100.css', './meal-entry.css', './usability.css', './usability.js', './meal-text.js', './activity.css', './personalization.css', './personalization.js', './activity.js', './meal-builder.js', './nutrition-days.js', './movement.js', './manifest.json', './VERSION', './BUILD.json', './icon-192.png', './icon-512.png', './data/taco-v4.json', './data/common-foods.js'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL.concat(FOOD_LIBRARY_ASSETS,QUICK_FLOW_ASSETS,WEIGHT_PROJECTION_ASSETS,COMPANION_ASSETS,MOBILE_TRAINING_ASSETS,NUTRITION_DIARY_ASSETS))));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const req = event.request;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then(resp => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then(c => c.put('./index.html', copy));
          }
          return resp;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(cached => {
      const network = fetch(req).then(resp => {
        if (resp && (resp.ok || resp.type === 'opaque')) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy));
        }
        return resp;
      }).catch(() => cached);
      return cached || network;
    })
  );
});

// Timer: melhor esforço enquanto o Service Worker permanecer ativo.
// O estado real do cronômetro também é persistido pela página e restaurado após recarga/retorno.
let timerId = null;
self.addEventListener('message', event => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (data.type === 'GET_VERSION') {
    event.ports?.[0]?.postMessage({ version: APP_VERSION, build: BUILD, cache: CACHE_NAME });
    return;
  }
  if (data.type === 'STOP_TIMER') {
    if (timerId) clearTimeout(timerId);
    timerId = null;
    return;
  }
  if (data.type === 'START_TIMER') {
    if (timerId) clearTimeout(timerId);
    const seconds = Math.max(0, Number(data.seconds) || 0);
    timerId = setTimeout(async () => {
      timerId = null;
      if (self.registration.showNotification) {
        await self.registration.showNotification('TreinoApp', {
          body: 'Descanso concluído. Próxima série.',
          icon: './icon-192.png',
          badge: './icon-192.png',
          tag: 'rest-timer',
          renotify: true
        });
      }
    }, seconds * 1000);
  }
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const client of list) if ('focus' in client) return client.focus();
    if (clients.openWindow) return clients.openWindow('./?tab=treinar');
  }));
});
