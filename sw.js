// Nejdřív síť (aby se nová verze projevila hned), bez ní uložená kopie.
const PRE='kde-to-je-',CACHE=PRE+'v5',MODEL=PRE+'model-1';
const FILES=['./','css/style.css','js/app.js','js/store.js','js/sync.js','js/search.js','js/tipy.js','js/slovnik.js','js/hrany.js','js/cleneni.js','js/stena.js','js/rozpoznani.js','js/worker.js','fonts/figtree-latin.woff2','fonts/figtree-latin-ext.woff2','manifest.webmanifest','icons/icon-192.png'];
addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
// mazat jen vlastní staré kopie, adresu sdílejí i jiné projekty
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith(PRE)&&n!==CACHE&&n!==MODEL).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{
  const q=e.request;if(q.method!=='GET'||!q.url.startsWith(registration.scope))return;
  // model je velký a nemění se: jednou stáhnout, pak už jen z kopie
  if(q.url.startsWith(registration.scope+'model/'))return e.respondWith((async()=>{
    const c=await caches.open(MODEL),m=await c.match(q);if(m)return m;
    const r=await fetch(q);if(r.ok)e.waitUntil(c.put(q,r.clone()).catch(()=>{}));return r})());
  e.respondWith((async()=>{
    const c=await caches.open(CACHE),old=()=>c.match(q,{ignoreSearch:true}).then(r=>r||(q.mode==='navigate'?c.match('./'):undefined));
    const net=fetch(q,{cache:'no-cache'}).then(r=>{if(r.ok&&!r.redirected)e.waitUntil(c.put(q,r.clone()).catch(()=>{}));return r});
    // pomalá síť: po 3 s stačí uložená kopie
    const slow=new Promise(r=>setTimeout(r,3000)).then(old).then(r=>r||net);
    try{return await Promise.race([net,slow])}catch{return await old()||Response.error()}})())});
