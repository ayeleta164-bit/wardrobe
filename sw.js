const C='wardrobe-shell-18',F=['./','app.css','app.js','glitter.webp','stars-l.svg','stars-r.svg','cover.svg','edge.svg'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('wardrobe-shell-')&&n!=C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// תמיד בודקים מול השרת אם הקובץ השתנה; בלי רשת מוגש העותק השמור
self.addEventListener('fetch',e=>{if(e.request.method!='GET'||new URL(e.request.url).origin!=location.origin)return;e.respondWith(fetch(e.request.url,{cache:'no-cache',credentials:'same-origin'}).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request.url,k)))}return r}).catch(()=>caches.match(e.request.url,{ignoreSearch:true})))});
