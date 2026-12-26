/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core';
import { ExpirationPlugin } from 'workbox-expiration';
import {
  cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute, type PrecacheEntry,
} from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst, NetworkFirst } from 'workbox-strategies';
import { checkInBackground } from './lib/releases';
import { API_CACHE, IMAGE_CACHE, LIBRARY_CACHE, LIBRARY_POSTER_SIZE } from './lib/cacheNames';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: (string | PrecacheEntry)[] };

const DAY = 24 * 60 * 60;

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
clientsClaim();

// The page asks the user first, then sends this message.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting();
});

// Every route is client-side, so any navigation can open from the cached shell.
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')));

const fromLibrary = (url: string) => caches.match(url, { cacheName: LIBRARY_CACHE });

// Fresh data when the network answers, the last good copy when it does not.
registerRoute(
  // /configuration is the app's connectivity probe and must reach the network.
  ({ url }) => url.origin === 'https://api.themoviedb.org' && url.pathname !== '/3/configuration',
  new NetworkFirst({
    cacheName: API_CACHE,
    networkTimeoutSeconds: 6,
    plugins: [
      new ExpirationPlugin({ maxEntries: 250, maxAgeSeconds: 7 * DAY, purgeOnQuotaError: true }),
      { handlerDidError: ({ request }) => fromLibrary(request.url) },
    ],
  }),
);

// TMDB image files never change, so the cache can answer first.
registerRoute(
  ({ url }) => url.origin === 'https://image.tmdb.org',
  new CacheFirst({
    cacheName: IMAGE_CACHE,
    plugins: [
      new ExpirationPlugin({ maxEntries: 600, maxAgeSeconds: 30 * DAY, purgeOnQuotaError: true }),
      {
        // Library posters are stored in one size; serve it whichever size was asked for.
        handlerDidError: ({ request }) =>
          fromLibrary(request.url.replace(/\/t\/p\/\w+\//, `/t/p/${LIBRARY_POSTER_SIZE}/`)),
      },
    ],
  }),
);

// Daily release check, run by the browser while the app is closed.
self.addEventListener('periodicsync' as 'sync', (event) => {
  const { tag } = event as unknown as { tag: string };
  if (tag === 'new-releases') (event as ExtendableEvent).waitUntil(checkInBackground(self.registration));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const { path } = event.notification.data as { path: string };
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then(async ([open]) => {
      if (!open) return self.clients.openWindow(path);
      await open.focus();
      return open.navigate(path);
    }),
  );
});
