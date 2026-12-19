// Increment VERSION for every deployment that changes app files.
const VERSION='1.0.1';
const PREFIX='mise-studio:'+self.registration.scope+':';
const CACHE=PREFIX+VERSION;
const FILES=['./','./index.html','./style.css','./app.js','./manifest.json','./icon-192.png','./icon-512.png','./three.module.min.js','./three.core.min.js','./THREE-LICENSE.txt'];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))));
 // No automatic skipWaiting: an existing session may be editing a project.
});
self.addEventListener('message',event=>{
 if(event.data?.type==='MISE_SKIP_WAITING')event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return;
 event.respondWith(caches.open(CACHE).then(async cache=>{
  const hit=await cache.match(event.request);
  if(hit)return hit;
  if(event.request.mode==='navigate'){
   // Serve the activated shell as a coherent version, including for URLs
   // with query parameters. Never blend assets from a waiting version.
   const shell=await cache.match(new URL('./index.html',self.registration.scope));
   if(shell)return shell;
  }
  return fetch(event.request);
 }));
});
