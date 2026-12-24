/* Offline-Betrieb: App-Dateien kommen bevorzugt frisch aus dem Netz, sonst aus dem Zwischenspeicher.
   Bibliotheken und Schriften ändern sich nie und kommen immer zuerst aus dem Zwischenspeicher.
   Beim Hinzufügen neuer Dateien die Liste ergänzen (tests/shell.test.mjs prüft das). */
const CACHE='lagerplaner-v1';
const FILES=['./','index.html','manifest.webmanifest','css/style.css','js/koeln.js','js/osm.js','js/store.js','js/scene.js','js/app.js','vendor/three.min.js','vendor/OrbitControls.js','fonts/barlow-latin-500-normal.woff2','fonts/barlow-latin-600-normal.woff2','fonts/barlow-latin-700-normal.woff2','icons/icon.svg','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('lagerplaner-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
 const hit=()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):undefined));
 const net=()=>fetch(r).then(q=>{if(q.ok){const c=q.clone();e.waitUntil(caches.open(CACHE).then(k=>k.put(r,c)))}return q});
 if(/\/(vendor|fonts)\//.test(u.pathname)){e.respondWith(hit().then(m=>m||net()));return}
 e.respondWith((async()=>{const n=net();n.catch(()=>{});try{return await Promise.race([n,new Promise((_,no)=>setTimeout(no,3000))])}catch(_){return await hit()||n}})())});
