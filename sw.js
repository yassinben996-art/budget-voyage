const V='bv-v2';
const SHELL=['./','./index.html','./config.js','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||r.url.includes('/rest/v1/'))return;
  e.respondWith((async()=>{
    try{
      const res=await fetch(r);
      if(res&&(res.ok||res.type==='opaque')){const c=res.clone();caches.open(V).then(x=>x.put(r,c)).catch(()=>{})}
      return res;
    }catch(err){
      const m=await caches.match(r,{ignoreSearch:true});
      if(m)return m;
      if(r.mode==='navigate'){
        const p=(await caches.match('./',{ignoreSearch:true}))||(await caches.match('./index.html',{ignoreSearch:true}));
        if(p)return p;
      }
      return new Response('Hors ligne',{status:503,statusText:'Hors ligne',headers:{'Content-Type':'text/plain;charset=utf-8'}});
    }
  })());
});
