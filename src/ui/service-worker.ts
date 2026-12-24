/// <reference lib="webworker" />

// `vite.config.ts` replaces both when it builds this file.
declare const __PRECACHE_URLS__: string[];
declare const __PRECACHE_VERSION__: string;

declare const self: ServiceWorkerGlobalScope;

// Makes this file a module, with its own `self`.
export {};

const CACHE = `app-${__PRECACHE_VERSION__}`;

const install = async () => {
  const cache = await caches.open(CACHE);
  // Skip the HTTP cache: the page's URL has no content hash.
  await cache.addAll(
    __PRECACHE_URLS__.map((url) => new Request(url, { cache: 'reload' })),
  );
  await self.skipWaiting();
};

const activate = async () => {
  const names = await caches.keys();
  await Promise.all(
    names.filter((name) => name !== CACHE).map((name) => caches.delete(name)),
  );
  await self.clients.claim();
};

// Both pages run the same app, but `/edit` has its own manifest.
const page = (url: string) =>
  /^\/edit\/?$/.test(new URL(url).pathname) ? '/edit' : '/';

const respond = async (request: Request) => {
  const key = request.mode === 'navigate' ? page(request.url) : request;
  return (await caches.match(key)) ?? fetch(request);
};

self.addEventListener('install', (event) => {
  event.waitUntil(install());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(activate());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (
    request.method === 'GET' &&
    url.origin === self.location.origin &&
    !url.pathname.startsWith('/api/')
  ) {
    event.respondWith(respond(request));
  }
});
