import{layout}from'./cleneni.js';
// Data žijí v prohlížeči (a po zapnutí synchronizace i v soukromém repozitáři).
// Klíč má předponu, protože všechny projekty na *.github.io sdílejí jedno úložiště.
export const KEY='kde-to-je:data';
const KINDS=['rooms','cabs','items'],YEAR=366*864e5;
const str=(v,n)=>String(v??'').slice(0,n),num=(v,d,a,b)=>Math.max(a,Math.min(b,Number.isFinite(+v)&&v!==''&&v!==null?+v:d));
const oid=v=>/^[\w-]{1,64}$/.test(v)?v:null,arr=v=>Array.isArray(v)?v:[],pick=(v,l,d)=>l.includes(v)?v:d,time=v=>num(v,0,0,1e15);

// Pustí dál jen platné záznamy se správnými typy (úložiště, záloha i synchronizace).
// u = čas poslední změny záznamu, dels = kdy byl který záznam smazán.
export function clean(raw){
  const S={rooms:new Map,cabs:new Map,items:new Map,dels:new Map};
  for(const r of arr(raw?.rooms)){const id=oid(r?.id);if(id)S.rooms.set(id,{id,u:time(r.u),at:time(r.at),name:str(r.name,60)||'Místnost',w:num(r.w,400,100,2000),d:num(r.d,350,100,2000),door:pick(r.door,['t','b','l','r','n'],'n'),pos:num(r.pos,50,0,100)})}
  for(const c of arr(raw?.cabs)){
    const id=oid(c?.id),r=S.rooms.get(c?.room);if(!id||!r)continue;
    const comps=arr(c.comps).filter(p=>oid(p?.id)).slice(0,40).map(p=>({id:p.id,t:pick(p.t,['s','p','d'],'p'),n:str(p.n,60),h:num(p.h,20,3,300),s:Math.floor(num(p.s,0,0,9)),v:p.v===true}));if(!comps.length)continue;
    const w=num(c.w,80,10,r.w),d=num(c.d,40,10,r.d);
    S.cabs.set(id,{id,u:time(c.u),room:r.id,name:str(c.name,60)||'Skříň',w,d,x:num(c.x,0,0,r.w-w),y:num(c.y,0,0,r.d-d),base:num(c.base,0,0,300),side:!!c.side,...layout(comps,arr(c.cols).map(x=>num(x,0,0,2000)))})}
  for(const i of arr(raw?.items)){const id=oid(i?.id),c=S.cabs.get(i?.cab);if(id&&c?.comps.some(p=>p.id===i.comp)&&str(i.name,1))S.items.set(id,{id,u:time(i.u),name:str(i.name,120),note:str(i.note,160),cab:c.id,comp:i.comp})}
  const old=Date.now()-YEAR;
  for(const[k,t]of Object.entries(raw?.dels&&typeof raw.dels==='object'?raw.dels:{})){const[kind,id]=k.split('/');if(KINDS.includes(kind)&&oid(id)&&time(t)>old)S.dels.set(k,time(t))}
  return S}
const sorted=m=>[...m.values()].sort((a,b)=>a.id<b.id?-1:1);
export const plain=S=>({v:2,rooms:sorted(S.rooms),cabs:sorted(S.cabs),items:sorted(S.items),dels:Object.fromEntries([...S.dels].sort(([a],[b])=>a<b?-1:1))});

// Razítko změny: nikdy neklesá pod nic, co už v datech je.
let last=0;
export function stamp(){return last=Math.max(Date.now(),last+1)}
const seen=S=>{for(const k of KINDS)for(const o of S[k].values())last=Math.max(last,o.u);for(const t of S.dels.values())last=Math.max(last,t);return S};

// Sloučí dvě verze: u každého záznamu vyhrává novější změna, smazání je taky změna.
export function merge(A,B){
  const a=plain(A),b=plain(B),out={dels:{...a.dels}};
  for(const[k,t]of Object.entries(b.dels))out.dels[k]=Math.max(t,out.dels[k]||0);
  for(const k of KINDS){const m=new Map(a[k].map(o=>[o.id,o]));
    for(const o of b[k]){const p=m.get(o.id);if(!p||o.u>p.u||o.u===p.u&&JSON.stringify(o)>JSON.stringify(p))m.set(o.id,o)}
    out[k]=[...m.values()].filter(o=>{const t=out.dels[k+'/'+o.id];if(t===undefined)return true;if(t>=o.u)return false;delete out.dels[k+'/'+o.id];return true})}
  // věc v přihrádce, kterou jiné zařízení mezitím odebralo, přesunout do první
  const cabs=new Map(out.cabs.map(c=>[c.id,c]));
  out.items=out.items.map(i=>{const c=cabs.get(i.cab);return c&&!c.comps.some(p=>p.id===i.comp)?{...i,comp:c.comps[0].id}:i});
  return seen(clean(out))}

export function load(){
  const t=(()=>{try{return localStorage.getItem(KEY)}catch{return null}})();if(!t)return clean();
  // nečitelná data nepřepisovat bez kopie
  try{return seen(clean(JSON.parse(t)))}catch{try{localStorage.setItem(KEY+':poskozena',t)}catch{}return clean()}}
export function save(S){try{localStorage.setItem(KEY,JSON.stringify(plain(S)));return true}catch{return false}}
