const PREFIX='crimed-slide-';
const VERSION='v1';
const CACHE=PREFIX+VERSION;
const scope=new URL(self.registration.scope);
const model=new URL('models/nissan-240sx.glb',scope).href;
self.addEventListener('install',event=>{event.waitUntil(self.skipWaiting());});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})());});
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname)||req.headers.has('range'))return;
 const versionedModel=/\/models\/[^/]+\.glb$/.test(url.pathname)&&url.searchParams.has('v');
 const immutable=versionedModel||(/\/models\/(nissan_180sx|nissan_s15_drift|porsche_911_rauh-welt)\.glb$/.test(url.pathname)&&url.searchParams.has('v'))||(/\/basis\/basis_transcoder\.(js|wasm)$/.test(url.pathname)&&url.searchParams.has('v'))||/\/assets\/[^/]+-[\w-]+\.(js|css|png|webp|woff2)$/.test(url.pathname);
 if(req.mode==='navigate'||url.href===model){
  event.respondWith((async()=>{
   try{
    const cache=await caches.open(CACHE),old=await cache.match(req);
    if(url.href===model&&old){
     // Revalidate using browser HTTP cache; fall back to stored bytes offline.
     try{const response=await fetch(req,{cache:'no-cache'});if(response.ok&&response.status===200)await cache.put(req,response.clone());return response.ok?response:old;}catch{return old;}
    }
    const response=await fetch(req);
    if(response.ok&&response.status===200)await cache.put(req,response.clone());
    return response;
   }catch(e){const old=await caches.match(req);if(old)return old;throw e;}
  })());return;
 }
 if(immutable)event.respondWith((async()=>{try{const cache=await caches.open(CACHE),old=await cache.match(req);if(old)return old;const response=await fetch(req);if(response.ok&&response.status===200){try{await cache.put(req,response.clone());if(versionedModel){for(const key of await cache.keys()){const u=new URL(key.url);if(u.pathname===url.pathname&&u.searchParams.get('v')!==url.searchParams.get('v'))await cache.delete(key);}}}catch{/* quota failure must not trigger a second download */}}return response;}catch{return fetch(req);}})());
});
