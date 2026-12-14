// Offline-Speicher der Fitness-App
const V='fit-v1';
const SHELL=['./','index.html','manifest.webmanifest','icons/apple-touch-icon.png','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='fit-cdn').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// Erinnerung: der Server stösst an, den Text holt die App selbst
self.addEventListener('push',e=>{e.waitUntil(fetch('api/nag',{cache:'no-store'}).then(r=>r.ok?r.json():{}).catch(()=>({})).then(d=>self.registration.showNotification(d.t||'Fitness',{body:d.b||'Heute schon alles eingetragen?',icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:'fit'})))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>cs.length?cs[0].focus():self.clients.openWindow('./')))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  if(u.pathname.includes('/api/'))return; // Abgleich mit dem Server: immer live
  if(u.hostname.includes('openfoodfacts'))return; // immer live
  if(u.hostname==='cdn.jsdelivr.net'){ // Bibliothek, Bilder, Scanner: einmal laden, dann offline
    e.respondWith(caches.open('fit-cdn').then(async c=>{const hit=await c.match(e.request);if(hit)return hit;const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}));
    return;
  }
  if(u.origin===location.origin){ // App selbst: zuerst Netz (Updates), sonst Speicher
    e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cl=r.clone();caches.open(V).then(c=>c.put(e.request,cl))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));
  }
});
