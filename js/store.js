// Data žijí jen v tomhle prohlížeči. Klíč má předponu, protože všechny
// projekty na stejné adrese *.github.io sdílejí jedno úložiště.
export const KEY='kde-to-je:data';
const str=(v,n)=>String(v??'').slice(0,n),num=(v,d,a,b)=>Math.max(a,Math.min(b,Number.isFinite(+v)&&v!==''&&v!==null?+v:d));
const oid=v=>/^[\w-]{1,64}$/.test(v)?v:null,arr=v=>Array.isArray(v)?v:[],pick=(v,l,d)=>l.includes(v)?v:d;

// Pustí dál jen platné záznamy se správnými typy (úložiště i nahraná záloha).
export function clean(raw){
  const S={rooms:new Map,cabs:new Map,items:new Map};
  for(const r of arr(raw?.rooms)){const id=oid(r?.id);if(id)S.rooms.set(id,{id,at:num(r.at,0,0,1e15),name:str(r.name,60)||'Místnost',w:num(r.w,400,100,2000),d:num(r.d,350,100,2000),door:pick(r.door,['t','b','l','r','n'],'n'),pos:num(r.pos,50,0,100)})}
  for(const c of arr(raw?.cabs)){
    const id=oid(c?.id),r=S.rooms.get(c?.room);if(!id||!r)continue;
    const comps=arr(c.comps).filter(p=>oid(p?.id)).slice(0,40).map(p=>({id:p.id,t:pick(p.t,['s','p','d'],'p'),n:str(p.n,60),h:num(p.h,20,3,300)}));if(!comps.length)continue;
    const w=num(c.w,80,10,r.w),d=num(c.d,40,10,r.d);
    S.cabs.set(id,{id,room:r.id,name:str(c.name,60)||'Skříň',w,d,x:num(c.x,0,0,r.w-w),y:num(c.y,0,0,r.d-d),base:num(c.base,0,0,300),side:!!c.side,comps})}
  for(const i of arr(raw?.items)){const id=oid(i?.id),c=S.cabs.get(i?.cab);if(id&&c?.comps.some(p=>p.id===i.comp)&&str(i.name,1))S.items.set(id,{id,name:str(i.name,120),note:str(i.note,160),cab:c.id,comp:i.comp})}
  return S}
export const plain=S=>({v:1,rooms:[...S.rooms.values()],cabs:[...S.cabs.values()],items:[...S.items.values()]});
export function load(){
  const t=(()=>{try{return localStorage.getItem(KEY)}catch{return null}})();if(!t)return clean();
  // nečitelná data nepřepisovat bez kopie
  try{return clean(JSON.parse(t))}catch{try{localStorage.setItem(KEY+':poskozena',t)}catch{}return clean()}}
export function save(S){try{localStorage.setItem(KEY,JSON.stringify(plain(S)));return true}catch{return false}}
