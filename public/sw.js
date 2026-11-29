// Despensa: guarda o app para abrir sem internet. Dados ficam no navegador e no Firebase.
const CACHE='despensa-__BUILD_VERSION__';
const CORE=['./','./index.html','./app.js','./app.css','./manifest.webmanifest','./icon-192.png','./icon-512.png','./fonts/outfit-latin.woff2','./fonts/instrument-serif-italic-latin.woff2','./fonts/outfit-latin-ext.woff2','./fonts/instrument-serif-italic-latin-ext.woff2','./icon-maskable.png',...['suino-laranja','risoto','parmegiana','merluza','linguica-feijao','frango-pure','frango-legumes','estrogonofe','empanado','curry','carne-polenta','carne-moida-ovo','bife-acebolado','almondegas'].map(n=>'./fotos/'+n+'.jpg')];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('despensa-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  // Firebase/Google: sempre pela rede (o próprio Firestore cuida do modo offline)
  if(/googleapis\.com|firebaseio|identitytoolkit|securetoken|firebaseapp\.com/.test(u.host))return;
  // Recursos do app usam o mesmo cache da versão instalada, inclusive a página inicial.
  if(u.origin===location.origin){e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const core=CORE.some(path=>new URL(path,self.registration.scope).href===u.href);
    if(r.mode==='navigate'||core){const cached=await cache.match(r.mode==='navigate'?'./index.html':r);if(cached)return cached}
    try{const res=await fetch(r);if(res.ok){try{await cache.put(r,res.clone())}catch(err){}}return res}
    catch(err){return await cache.match(r)||Response.error()}
  })());return}
  // fontes e bibliotecas (gstatic, cdnjs): cache primeiro
  if(/fonts\.(googleapis|gstatic)\.com|gstatic\.com\/firebasejs|cdnjs\.cloudflare\.com/.test(u.href)){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(async res=>{if(res.ok){try{const c=res.clone();const cache=await caches.open(CACHE);await cache.put(r,c)}catch(err){}}return res})))}
});



