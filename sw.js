const C='hvo-v1',F=['./','index.html','style.css','manifest.json','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{if(e.request.mode==='navigate'||F.some(f=>e.request.url.endsWith(f.replace('./',''))))e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
