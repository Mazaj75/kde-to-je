// Instalace do zařízení a automatické hledání nových verzí.
export const app={prompt:null,ceka:false,stav:'',zmena:()=>{}};
let reg=null,start=performance.now(),zapinam=false,klid=()=>true;
export const nainstalovana=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
export const ios=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
const set=o=>{Object.assign(app,o);app.zmena()};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();set({prompt:e})});
addEventListener('appinstalled',()=>set({prompt:null}));
export async function nainstaluj(){const p=app.prompt;if(!p)return false;set({prompt:null});p.prompt();return(await p.userChoice).outcome==='accepted'}

export function zapni(){if(!reg?.waiting)return;zapinam=true;reg.waiting.postMessage('zapni')}
function pripravena(){
  // hned po spuštění, když se nic neděje, přepnout bez ptaní
  if(performance.now()-start<8000&&klid())return zapni();set({ceka:true,stav:''})}
function sleduj(w){w?.addEventListener('statechange',()=>{
  if(w.state==='installed'&&navigator.serviceWorker.controller)pripravena();
  if(w.state==='redundant'&&!zapinam&&!reg.waiting)set({stav:'Novou verzi se nepodařilo stáhnout, zkusím to později.'})})}
let posledni=0;
export async function hledej(rucne){
  if(!reg||!rucne&&Date.now()-posledni<6e5)return;posledni=Date.now();if(rucne)set({stav:'Hledám novou verzi…'});
  try{await reg.update();if(rucne)set({stav:reg.waiting?'':reg.installing?'Stahuji novou verzi…':'Máš nejnovější verzi.'})}
  catch{if(rucne)set({stav:'Nejde se připojit. Zkontroluj internet.'})}}
export const verze=()=>new Promise(r=>{const w=navigator.serviceWorker?.controller;if(!w)return r('');const c=new MessageChannel;c.port1.onmessage=e=>r(String(e.data));w.postMessage('verze',[c.port2]);setTimeout(()=>r(''),1500)});
export async function spust(jeKlid){
  klid=jeKlid;if(!('serviceWorker'in navigator))return;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(zapinam)location.reload()});
  try{reg=await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'})}catch{return}
  if(reg.waiting&&navigator.serviceWorker.controller)pripravena();sleduj(reg.installing);
  reg.addEventListener('updatefound',()=>sleduj(reg.installing));
  posledni=Date.now();
  setInterval(()=>{if(!document.hidden)hledej()},18e5);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)hledej();else if(app.ceka&&klid())zapni()})}
