// Synchronizace přes soubor data.json v soukromém repozitáři uživatele.
import{clean,plain,merge}from'./store.js';
const SKEY='kde-to-je:sync',API='https://api.github.com/repos/';
export const DEFREPO='kde-to-je-data';
export function getSync(){try{const c=JSON.parse(localStorage.getItem(SKEY));return c?.repo&&c.token?c:null}catch{return null}}
export function setSync(c){try{c?localStorage.setItem(SKEY,JSON.stringify(c)):localStorage.removeItem(SKEY);return true}catch{return false}}
export const SMSG={token:'GitHub token neplatí nebo vypršel. Vytvoř nový a vlož ho v nastavení.',access:'Token k repozitáři nemá přístup. Při jeho vytváření vyber tenhle repozitář a Contents: Read and write.',public:'Tenhle repozitář je veřejný, data by viděl každý. Přepni ho na soukromý.',app:'Tohle je repozitář s kódem aplikace. Použij samostatný soukromý repozitář.',name:'Repozitář zapiš ve tvaru jméno/repozitář.',net:'GitHub není dostupný. Změny se dosynchronizují později.',rate:'GitHub teď omezil počet dotazů. Zkusím to později.',big:'Data jsou na synchronizaci moc velká (přes 1 MB).',bad:'Soubor data.json v repozitáři je poškozený. Oprav ho nebo obnov starší verzi z historie, do té doby ho nepřepíšu.',conflict:'Data mezitím měnilo jiné zařízení. Zkusím to znovu.',other:'Synchronizace se nepovedla. Zkusím to znovu.'};

const enc=s=>{const b=new TextEncoder().encode(s);let o='';for(let i=0;i<b.length;i+=8192)o+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(o)};
const dec=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));

export function client(cfg,path='data.json'){
  let sha=null,etag=null,remote=null,checked=false;
  async function call(url,opt={}){
    let r;try{r=await fetch(API+cfg.repo+url,{cache:'no-store',...opt,headers:{authorization:'Bearer '+cfg.token,accept:'application/vnd.github+json',...opt.headers}})}catch{throw{code:'net'}}
    if(r.status===401)throw{code:'token'};
    if(r.status===429||r.status===403&&r.headers.get('x-ratelimit-remaining')==='0')throw{code:'rate'};
    if(r.status===403)throw{code:'access'};if(r.status>=500)throw{code:'net'};
    return r}
  async function check(){
    if(!/^[\w.-]+\/[\w.-]+$/.test(cfg.repo))throw{code:'name'};
    if(/\/kde-to-je$/i.test(cfg.repo))throw{code:'app'};
    const r=await call('');if(!r.ok)throw{code:'access'};
    if((await r.json()).private!==true)throw{code:'public'};checked=true}
  async function pull(){
    const r=await call('/contents/'+path,{headers:etag?{'if-none-match':etag}:{}});
    if(r.status===304)return;
    if(r.status===404){sha=etag=null;remote=clean();return}
    if(!r.ok)throw{code:'other'};
    const j=await r.json();if(j.encoding!=='base64')throw{code:'big'};
    let d;try{d=JSON.parse(dec(j.content));if(!Array.isArray(d.rooms)||!Array.isArray(d.cabs)||!Array.isArray(d.items))throw 0}catch{throw{code:'bad'}}
    remote=clean(d);sha=j.sha;etag=r.headers.get('etag')}
  // get() vrátí aktuální místní data, apply(M) je nahradí sloučenými
  async function run(get,apply){
    if(!checked)await check();
    for(let n=0;n<4;n++){
      await pull();
      const L=get(),M=merge(L,remote),m=JSON.stringify(plain(M));
      if(m!==JSON.stringify(plain(L)))apply(M);
      if(m===JSON.stringify(plain(remote)))return;
      const r=await call('/contents/'+path,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({message:'Synchronizace',content:enc(m),...(sha?{sha}:{})})});
      if(r.ok){sha=(await r.json()).content.sha;etag=null;remote=clean(JSON.parse(m));return}
      if(r.status===404)throw{code:'access'};
      if(r.status!==409&&r.status!==422)throw{code:'other'};
      etag=null;await new Promise(f=>setTimeout(f,400*(n+1)+Math.random()*400))}
    throw{code:'conflict'}}
  return{run,check}}
