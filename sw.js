const CACHE='kroma-v12';
const ASSETS=['./','./index.html','./style.css','./app.js','./studio.js','./studio.css','./manifest.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>/^(kroma|studio-pro)-/.test(n)&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
/* network first, cache when offline: updates show without version tricks */
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.location.origin))return;
 e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r,{ignoreSearch:true})))});
