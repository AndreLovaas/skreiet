// Cache only Mysteriet i Henningsvær. Other games use their own directories on the same domain.
const C='skreiet-v40',root=new URL('./',self.location.href);
const shell=['./','index.html','skrei-en.js','manifest.webmanifest','img/vik-hus.webp','img/vik-sundet.webp','img/viks-laas.webp','img/naust-funn.webp','img/lyra-key.webp','img/avhor.webp','img/morgengry.webp','icon-192.png','icon-512.png','icon-maskable-512.png','vendor/peerjs.min.js','vendor/qrcode.min.js'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(C);
 await cache.addAll(shell.map(p=>new Request(new URL(p,root),{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const n of await caches.keys())if(/^skreiet-v\d+$/.test(n)&&n!==C)await caches.delete(n);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==root.origin||!u.pathname.startsWith(root.pathname))return;
 const path=u.pathname.slice(root.pathname.length)||'./';
 if(!shell.includes(path)&&!path.startsWith('img/'))return;
 e.respondWith((async()=>{
  const cache=await caches.open(C),key=new URL(path,root).href;
  if(path.startsWith('img/')){const saved=await cache.match(key);if(saved)return saved}
  try{
   const res=await fetch(r);
   if(res.ok)await cache.put(key,res.clone()).catch(()=>{});
   return res;
  }catch(err){
   const saved=await cache.match(key);
   if(saved)return saved;
   throw err;
  }
 })());
});
