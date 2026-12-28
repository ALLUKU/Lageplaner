/* Offline-Betrieb und Aktualisierung. Beim Veröffentlichen ersetzt der Ablauf __VERSION__ durch die Commit-Nummer.
   Dadurch erkennt der Browser jede neue Fassung, lädt alle Dateien frisch und löscht die alten.
   Lokal (ohne Nummer) kommen die Dateien immer aus dem Netz, der Zwischenspeicher dient nur als Ersatz.
   Beim Hinzufügen neuer Dateien die Liste ergänzen (tests/shell.test.mjs prüft das). */
const VERSION='__VERSION__',DEV=VERSION.startsWith('__'),CACHE='lagerplaner-'+VERSION;
const FILES=['./','index.html','manifest.webmanifest','css/style.css','standard.lagerplan.json','js/koeln.js','js/osm.js','js/store.js','js/pdf.js','js/helfer.js','js/haus.js','js/scene.js','js/app.js','vendor/three.min.js','vendor/OrbitControls.js','fonts/barlow-latin-500-normal.woff2','fonts/barlow-latin-600-normal.woff2','fonts/barlow-latin-700-normal.woff2','icons/icon.svg','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('lagerplaner-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='version')e.source?.postMessage({version:DEV?'lokal':VERSION})});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 const hit=()=>caches.open(CACHE).then(c=>c.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?c.match('index.html'):undefined)));
 e.respondWith(DEV?fetch(r,{cache:'no-cache'}).catch(async x=>{const m=await hit();if(m)return m;throw x}):hit().then(m=>m||fetch(r)))});
