import {legacyShellCleanupSource} from './legacy/shell-cache-v1.js';
// Generated at build time so each deployment has an isolated shell cache.
export function workerSource(files, version) {
  return `
const PREFIX = 'lumari:' + self.registration.scope;
const CACHE = PREFIX + ':${version}';
const FILES = ${JSON.stringify(files)};
const SHELL = new Set(FILES.map(file => new URL(file, self.registration.scope).href));
${legacyShellCleanupSource()}
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(
    FILES.map(file => new Request(new URL(file, self.registration.scope), { cache: 'reload' }))
  )));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(PREFIX + ':') && key !== CACHE).map(key => caches.delete(key))
  )).then(() => removeLegacyShellCaches()).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    // Build assets are immutable same-origin files, independent of Origin headers.
    // Preview/static servers may emit Vary: Origin; module and precache requests
    // carry different headers. Preserve Vary semantics for all other resources.
    const hit = await cache.match(event.request, { ignoreVary: SHELL.has(event.request.url) });
    if (hit) return hit;
    if (event.request.mode === 'navigate') {
      const shell = await cache.match(new URL('index.html', self.registration.scope).href);
      if (shell) return shell;
    }
    const response = await fetch(event.request);
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(cache.put(event.request, copy).catch(() => {}));
    }
    return response;
  }));
});`;
}
