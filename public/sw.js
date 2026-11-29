// Despensa: guarda o app para abrir sem internet. Dados ficam no navegador e no Firebase.
const CACHE='despensa-v15';
const CORE=['./','./index.html','./app.js','./app.css','./manifest.webmanifest','./icon-192.png','./icon-512.png','./fonts/outfit-latin.woff2','./fonts/instrument-serif-italic-latin.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  // Firebase/Google: sempre pela rede (o próprio Firestore cuida do modo offline)
  if(/googleapis\.com|firebaseio|identitytoolkit|securetoken|firebaseapp\.com/.test(u.host))return;
  // páginas do app: rede primeiro, cache se estiver offline
  if(u.origin===location.origin){e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c));return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html'))));return}
  // fontes e bibliotecas (gstatic, cdnjs): cache primeiro
  if(/fonts\.(googleapis|gstatic)\.com|gstatic\.com\/firebasejs|cdnjs\.cloudflare\.com/.test(u.href)){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c));return res})))}
});
