// Členění skříně. Přihrádky jsou v jednom seznamu, shora dolů po sloupcích:
//   s = číslo sloupce zleva, v = stojí v řadě vedle předchozí přihrádky.
//   cols = šířky sloupců (jen když jsou aspoň dva).
export const T={s:'šuplík',p:'police',d:'dvířka'};
export function layout(comps,cols){
  const K=[...new Set(comps.map(p=>+p.s||0))].sort((a,b)=>a-b),out=[];
  K.forEach((k,s)=>{let h=0;comps.filter(p=>(+p.s||0)===k).forEach((p,i)=>{const v=i>0&&!!p.v;if(!v)h=p.h;out.push({...p,s,v,h})})});
  const w=K.map(k=>{const x=+cols?.[k];return x>0&&x<=2000?x:0}),m=w.filter(Boolean),d=m.length?m.reduce((a,b)=>a+b)/m.length:1;
  return{comps:out,cols:K.length>1?w.map(x=>x||d):[]}}
// řady: [{s, ids:[indexy přihrádek]}] shora dolů po sloupcích
export function rady(c){const R=[];c.comps.forEach((p,i)=>{if(p.v&&R.length&&R.at(-1).s===(p.s||0))R.at(-1).ids.push(i);else R.push({s:p.s||0,ids:[i]})});return R}
// poloha každé přihrádky: a–b výška nad zemí v cm, l–r podíl šířky skříně
export function boxy(c){
  const R=rady(c),n=Math.max(...R.map(r=>r.s))+1,W=n>1&&c.cols?.length===n?c.cols:Array(n).fill(1),sum=W.reduce((a,b)=>a+b),out=[];
  for(let s=0,x=0;s<n;x+=W[s++]/sum){let y=c.base;for(const r of R.filter(r=>r.s===s).reverse()){const h=c.comps[r.ids[0]].h,k=W[s]/sum/r.ids.length;r.ids.forEach((i,j)=>out[i]={a:y,b:y+h,l:x+j*k,r:x+(j+1)*k});y+=h}}
  return out}
export const vyska=c=>Math.max(...boxy(c).map(b=>b.b))-c.base;
const kde=(j,n)=>n===2?['vlevo','vpravo'][j]:n===3?['vlevo','uprostřed','vpravo'][j]:(j+1)+'. zleva';
export const sloupec=(s,n)=>n===2?['levý','pravý'][s]+' sloupec':n===3?['levý','prostřední','pravý'][s]+' sloupec':(s+1)+'. sloupec zleva';
// „levý sloupec, 2. šuplík odspodu vpravo“
export function nazev(c,i,bezSloupce){
  const p=c.comps[i],s=p.s||0,all=rady(c),n=Math.max(...all.map(r=>r.s))+1,R=all.filter(r=>r.s===s),me=R.findIndex(r=>r.ids.includes(i)),ma=r=>r.ids.some(j=>c.comps[j].t===p.t);
  const same=R[me].ids.filter(j=>c.comps[j].t===p.t),pocet=R.filter(ma).length,k=R.slice(me).filter(ma).length;
  return(n>1&&!bezSloupce?sloupec(s,n)+', ':'')+(pocet===1?T[p.t]:k+'. '+T[p.t]+' odspodu')+(same.length>1?' '+kde(R[me].ids.indexOf(i),R[me].ids.length):'')}
