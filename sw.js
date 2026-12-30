'use strict';
const scope=self.registration.scope;
const prefix='wg:'+scope+':';
const release='13.0-b8b1675915';
const version=prefix+release;
self.addEventListener('message',event=>{
 if(event.data?.type==='wg-version')event.source?.postMessage({type:'wg-version',release})
});
const shell=['./','./index.html','./style.css','./app.js','./mic.js','./model.js','./landscape.svg','./app.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
const known=new Set(shell.map(x=>new URL(x,scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version);
 await Promise.all([...known].map(async url=>{
  const r=await fetch(url,{cache:'reload',credentials:'omit',redirect:'error'});
  if(!r.ok||(!(url===scope||url.endsWith('index.html'))&&(r.headers.get('content-type')||'').includes('text/html')))throw Error('Missing asset');
  if(url.endsWith('/app.js')&&!(await r.clone().text()).includes("const release='"+release+"'"))throw Error('Incomplete release');
  await cache.put(url,r)
 }));
 await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key);
 await self.clients.claim()
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const u=new URL(event.request.url);u.search='';u.hash='';
 const decoder=u.href===new URL('./vosk-008.js',scope).href;
 if(!decoder&&!known.has(u.href))return;
 event.respondWith((async()=>{
  const cached=await (await caches.open(version)).match(u.href);
  if(cached)return cached;
  const r=await fetch(event.request);
  if(decoder&&r.ok)try{await (await caches.open(version)).put(u.href,r.clone())}catch{}
  return r
 })())
});
