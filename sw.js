// A complete release is installed atomically. No mixing of runtime files between releases.
const PREFIX='fafa-quest-';
const CACHE=PREFIX+'v1.0.6-'+encodeURIComponent(new URL(self.registration.scope).pathname);
const ASSETS=[
  './index.html','./assets/app.css','./app.webmanifest',
  './runtime/boot.js','./runtime/app.js','./runtime/data.js','./runtime/engine.js','./runtime/session.js','./runtime/storage.js','./runtime/ui.js','./runtime/accessibility.js','./runtime/host-auth.js','./runtime/share.js','./runtime/qrcode.js',
  './assets/icon-192.png','./assets/icon-512.png'
];
const assetUrls=new Set(ASSETS.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&(k.startsWith(PREFIX)&&k.endsWith('-'+encodeURIComponent(new URL(self.registration.scope).pathname))||/^fafa-quest-v\d+\.\d+\.\d+$/.test(k))).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data?.type==='SKIP_WAITING')e.waitUntil(self.skipWaiting())});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url),scope=new URL(self.registration.scope);
  if(url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  if(e.request.mode==='navigate'){
    e.respondWith(caches.open(CACHE).then(c=>c.match(new URL('./index.html',scope))).then(r=>r||fetch(e.request)).catch(()=>new Response('FAFA QUEST est indisponible hors connexion sur cet appareil.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})));return;
  }
  url.search='';url.hash='';if(!assetUrls.has(url.href))return;
  e.respondWith(caches.open(CACHE).then(c=>c.match(url.href)).then(r=>r||fetch(e.request)).catch(()=>new Response('Ressource indisponible hors connexion.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})));
});
