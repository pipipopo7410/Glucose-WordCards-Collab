// v0.9.2: retire old collaboration-only offline cache.
const prefix='bio-glucose-class-'+new URL(self.registration.scope).pathname+'-';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(prefix))await caches.delete(k);await self.clients.claim();await self.registration.unregister();})()));
