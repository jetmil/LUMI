const SHELL='lumi-pocket-0.1.0';
const FILES=['./','index.html','app.js','style.css','manifest.webmanifest','mark.svg',
 'icon-192.png','icon-512.png','idle-scenes.js','idle-life.js','terminal-eyes.js',
 'eye-acting.js','pocket.js','rover.js','models.js','local-vision.js','vision-engine.js',
 'vision-worker.js','vision-geometry.js'];
const base = self.registration.scope;
const known = new Set(FILES.map(name=>new URL(name,base).href));
self.addEventListener('install', e=>e.waitUntil((async()=>{
  const shell=await caches.open(SHELL);
  await shell.addAll(FILES.map(name=>new Request(new URL(name,base),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e=>{
  const {url,method}=e.request;
  if (method!=='GET'||!url.startsWith(base)) return;
  if (known.has(url)) {
    e.respondWith(caches.open(SHELL).then(async c=>await c.match(url) || fetch(e.request)));
  } else if (/^(models|vendor\/mediapipe)\//.test(url.slice(base.length))) {
    e.respondWith(caches.open('lumi-vision-1.1.1-1').then(async c=>await c.match(url) || Response.error()));
  }
});
