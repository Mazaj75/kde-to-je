// Aplikace běží z uložené kopie, takže se spustí hned a i bez internetu.
// Nová verze se stáhne vedle, ověří a zapne až najednou (js/aktualizace.js).
// Blok VERZE píše tools/verze.mjs, ručně ho neměň.
/*VERZE*/const VERZE='2026-12-25-4418b',OTISKY={"css/style.css":"efddb7011aeb5a64","fonts/figtree-latin-ext.woff2":"bf7828e2c258cffc","fonts/figtree-latin.woff2":"4ba7d3d096695818","icons/icon-180.png":"9e4007fe1f7f5cf1","icons/icon-192.png":"03f52b665f1ea27c","icons/icon-512.png":"5c3614fb36104a71","icons/icon.svg":"c3370754794fb4d6","index.html":"0a5480a91617db9e","js/aktualizace.js":"a854ca6f5b4c3571","js/app.js":"5b396dec28cd9174","js/cleneni.js":"942dc3c3dc30e0f2","js/hrany.js":"932d78d8573456a0","js/rozpoznani.js":"144b5317729f5d5f","js/search.js":"47d5da8caee111b3","js/slovnik.js":"002411feb91a59c9","js/stena.js":"9797deba788cade2","js/store.js":"6408b4e997aa9baf","js/sync.js":"875656e23ab398c3","js/tipy.js":"fdb6fbda29687231","js/worker.js":"ce85f5d91ea620cc","manifest.webmanifest":"43fb97825646a45e"};/*KONEC*/
const PRE='kde-to-je-',CACHE=PRE+'app-'+VERZE,MODEL=PRE+'model-1',S=registration.scope;
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,16);
addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  // během nasazování může server chvíli vracet staré soubory; pak se instalace nezdaří a zkusí se později
  try{await Promise.all(Object.entries(OTISKY).map(async([f,h])=>{
    const r=await fetch(S+f+'?v='+VERZE,{cache:'no-store'});if(!r.ok)throw Error(f);const b=await r.arrayBuffer();
    if(hex(await crypto.subtle.digest('SHA-256',b))!==h)throw Error('jiná verze: '+f);
    await c.put(S+f,new Response(b,{headers:{'content-type':r.headers.get('content-type')||''}}))}))}
  catch(x){await caches.delete(CACHE);throw x}})()));
// mazat jen vlastní staré kopie, adresu sdílejí i jiné projekty
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith(PRE)&&n!==CACHE&&n!==MODEL).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('message',e=>{if(e.data==='zapni')skipWaiting();if(e.data==='verze')e.ports[0]?.postMessage(VERZE)});
addEventListener('fetch',e=>{
  const q=e.request;if(q.method!=='GET'||!q.url.startsWith(S))return;
  // model je velký a nemění se: jednou stáhnout, pak už jen z kopie
  if(q.url.startsWith(S+'model/'))return e.respondWith((async()=>{
    const c=await caches.open(MODEL),m=await c.match(q);if(m)return m;
    const r=await fetch(q);if(r.ok)e.waitUntil(c.put(q,r.clone()).catch(()=>{}));return r})());
  const u=new URL(q.url);u.search=u.hash='';
  e.respondWith(caches.open(CACHE).then(c=>c.match(q.mode==='navigate'?S+'index.html':u.href)).then(r=>r||fetch(q)))});
