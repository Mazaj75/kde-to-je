// Tipy, kde by věc mohla být, i když není zapsaná. Bez AI: podle slovníku
// podobných věcí a podle názvů skříní a místností.
import{SLOVA}from'./slovnik.js';import{words,best,STOP}from'./search.js';
const MISTA={'elektronika':'tv televize elektronika pracovna stolek kabely technika','foto':'tv pracovna elektronika foto','nářadí':'dílna nářadí garáž sklep technická ponk','kancelář':'pracovna psací kancelář stůl papírnictví školní','dokumenty':'pracovna kancelář psací dokumenty šanony trezor','knihy':'knihovna regál pracovna police knihy','kuchyň':'kuchyň linka kredenc příborník jídelna','jídlo':'spíž kuchyň lednice potraviny linka','léky':'koupelna lékárnička léky','hygiena':'koupelna umyvadlo zrcadlo toaleta','úklid':'komora prádelna úklid technická dřez','oblečení':'šatna šatní ložnice prádelník komoda','obuv':'botník předsíň chodba','ložní':'ložnice prádelník koupelna postel','šití':'šití pracovna komora','hračky':'dětský pokojíček hračky','sport':'garáž sklep sport předsíň','vánoce':'sklep půda komora ozdoby','dekorace':'obývák vitrína','zahrada':'zahrada garáž sklep kůlna','zvířata':'komora předsíň krmivo'};
const W=SLOVA.map(([n,k,s])=>({n,k,nw:words(n),sw:words(s)}));
const PW=Object.fromEntries(Object.entries(MISTA).map(([k,v])=>[k,words(v)]));
// ke kterým heslům slovníku text patří: [{index, síla}]
export function hesla(text){
  const ws=words(text).filter(w=>!STOP.has(w));if(!ws.length)return[];
  const r=W.map((e,i)=>({i,s:Math.max(...ws.map(w=>Math.max(best(w,e.nw),best(w,e.sw)*.9)))})).filter(x=>x.s>=.7).sort((a,b)=>b.s-a.s);
  return r.filter(x=>x.s>=r[0].s-.12).slice(0,6)}
// mista: [{kde, skrin, veci:[názvy]}] → nejlepší místa s důvodem
export function tipy(q,mista){
  const H=hesla(q);if(!H.length)return[];const ids=new Set(H.map(x=>x.i)),kats=new Set(H.map(x=>W[x.i].k)),mem=new Map;
  const hs=t=>{if(!mem.has(t))mem.set(t,hesla(t));return mem.get(t)};
  return mista.map((m,i)=>{
    let same=[],near=[];
    for(const v of m.veci){const h=hs(v);if(h.some(x=>ids.has(x.i)))same.push(v);else if(h.length&&kats.has(W[h[0].i].k))near.push(v)}
    const pw=words(m.kde),place=Math.max(0,...[...kats].map(k=>Math.max(...pw.map(w=>w.length>2?best(w,PW[k]):0),0)))>=.8;
    const s=(same.length?1:0)+(1-.55**near.length)+(place?.35:0),l=[...same,...near].slice(0,2);
    return{i,s,why:same.length?'něco podobného tu máš: '+l.join(', '):l.length?'máš tu podobné věci: '+l.join(', '):'podle názvu místa'}})
   .filter(x=>x.s>=.35).sort((a,b)=>b.s-a.s||a.i-b.i).slice(0,4)}
