import{load,save,clean,plain,stamp,KEY}from'./store.js';
import{getSync,setSync,client,SMSG,DEFREPO}from'./sync.js';
import{norm,STOP,words,best}from'./search.js';
import{tipy}from'./tipy.js';
import{SLOVA}from'./slovnik.js';
import{bod,cela,najdi,stav}from'./rozpoznani.js';
import{kamera,skrin,doPlanu}from'./stena.js';
import{hrany}from'./hrany.js';
import{app,nainstalovana,ios,nainstaluj,zapni,hledej,verze,spust}from'./aktualizace.js';
import{T,layout,rady,boxy,vyska,nazev,sloupec}from'./cleneni.js';

const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const num=(v,d,a,b)=>{const n=parseFloat(String(v).replace(',','.'));return clamp(isFinite(n)?n:d,a,b)};
const S=load();
let room=null,cab=null,comp=null,hits=[],cur=-1,moving=false,D=null,view='find';
const by=(a,b)=>String(a.name).localeCompare(String(b.name),'cs');
const rooms=()=>[...S.rooms.values()].sort((a,b)=>(a.at||0)-(b.at||0)),cabsOf=r=>[...S.cabs.values()].filter(c=>c.room===r).sort(by);
const itemsOf=(c,p)=>[...S.items.values()].filter(i=>i.cab===c&&(!p||i.comp===p)).sort(by);
const vec=n=>n+(n===1?' věc':n>1&&n<5?' věci':' věcí');
const span=(c,i)=>{const b=boxy(c)[i];return[Math.round(b.a),Math.round(b.b)]},ord=nazev;
const label=(c,i)=>c.comps[i].n||ord(c,i);
const reach=(a,b)=>{const m=(a+b)/2;return m<40?'u země, sehni se':m<75?'pod úrovní pasu':m<120?'kolem pasu':m<165?'na úrovni očí a hrudi':m<200?'nad hlavou':'vysoko, vezmi si stoličku'};

const mob=()=>innerWidth<860,B=document.body;
const cls=()=>{B.dataset.view=view;B.classList.toggle('nohit',!hits.length);B.classList.toggle('any',S.items.size>0);document.querySelectorAll('#nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===view))};
const go=v=>{view=v;moving=false;sheet(false);scrollTo(0,0)};
function sheet(on){B.classList.toggle('sheet',!!on&&mob());render();if(on)$('front').scrollTop=0}
function all(){const l=[...S.items.values()].sort(by);$('all').innerHTML=`<h2>${vec(l.length)} v seznamu</h2>`+l.slice(0,200).map(x=>{const c=S.cabs.get(x.cab),i=c?c.comps.findIndex(p=>p.id===x.comp):-1;return i<0?'':`<button data-i="${esc(x.id)}">${esc(x.name)}<small>${esc(c.name)}, ${esc(label(c,i))}</small></button>`}).join('')+(l.length>200?'<p class="soft">Další najdeš hledáním.</p>':'')}
function toast(t,undo){const e=$('toast');e.textContent=t;if(undo){const b=document.createElement('button');b.textContent='Vrátit';b.onclick=()=>{undo();e.hidden=true};e.append(b)}e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,undo?8000:4000)}
function commit(){if(!save(S))toast('Uložení se nepovedlo, úložiště prohlížeče je plné nebo zakázané.')}
const put=(k,o)=>{if(k==='cabs')o={...o,...layout(o.comps,o.cols)};S[k].set(o.id,{...o,u:stamp()});S.dels.delete(k+'/'+o.id);commit();changed()};
const del=(k,id)=>{S[k].delete(id);S.dels.set(k+'/'+id,stamp());commit();changed()};
function render(){
 cls();
 if(!S.rooms.has(room))room=rooms()[0]?.id||null;
 if(!S.cabs.has(cab)||S.cabs.get(cab).room!==room){cab=cabsOf(room)[0]?.id||null;comp=null}
 const c=S.cabs.get(cab);if(c&&comp&&!c.comps.some(p=>p.id===comp))comp=null;
 $('empty').hidden=!!room;$('work').hidden=!room;
 if(room){tabs();if(mob()&&view==='find'&&!hits.length)all();plan();front()}
}
function tabs(){$('tabs').innerHTML=rooms().map(r=>`<button data-r="${esc(r.id)}" aria-pressed="${r.id===room}">${esc(r.name)}</button>`).join('')+'<button data-r="+">+ Místnost</button>'}
const isHit=(c,p)=>hits.some(h=>h.cab===c&&(!p||h.comp===p));
function plan(){
 const r=S.rooms.get(room),P=$('plan'),cs=cabsOf(room);P.className=moving?'move':'';
 P.style.aspectRatio=r.w+'/'+r.d;P.style.maxWidth='calc(70vh*'+r.w/r.d+')';P.style.backgroundSize=100/r.w*100+'% '+100/r.d*100+'%';
 const sc=P.clientWidth/r.w,v=r.door==='l'||r.door==='r',L=80/(v?r.d:r.w)*100,o=clamp(r.pos??50,0,100)/100*(100-L);
 const doorCss=r.door&&r.door!=='n'?(v?`top:${o}%;height:${L}%;width:6px;${r.door==='l'?'left':'right'}:-6px`:`left:${o}%;width:${L}%;height:6px;${r.door==='t'?'top':'bottom'}:-6px`):'';
 const lab={t:'top:12px',b:'bottom:12px',l:'left:10px',r:'right:10px'}[r.door];
 P.innerHTML=(doorCss?`<div id="door" style="${doorCss}"><span style="position:absolute;${lab}">dveře</span></div>`:'')+[...cs].sort((a,b)=>a.base-b.base).map(c=>{const w=c.w*sc,h=c.d*sc,vert=h>w*1.4&&w<70;
  return `<button class="c ${c.base>=100?'up ':''}${c.id===cab?'sel ':''}${isHit(c.id)?'hit ':''}${vert?'v':''}" data-c="${esc(c.id)}" aria-label="${esc(c.name)}" style="left:${c.x/r.w*100}%;top:${c.y/r.d*100}%;width:${c.w/r.w*100}%;height:${c.d/r.d*100}%"><span>${Math.max(w,vert?h:0)>44&&Math.min(w,h)>15?esc(c.name):''}</span></button>`}).join('');
 $('dim').textContent=moving?'Táhni skříň prstem. Vybranou posuneš i šipkami na klávesnici.':`${(r.w/100).toLocaleString('cs')} × ${(r.d/100).toLocaleString('cs')} m, čtverec v podlaze je 1 metr. Čárkovaně jsou skříňky na zdi.`;
 $('mv').setAttribute('aria-pressed',moving);$('mv').textContent=moving?'Hotovo':'Posouvat';$('mv').hidden=!cs.length;
 $('chips').innerHTML=cs.map(c=>`<button data-c="${esc(c.id)}" aria-pressed="${c.id===cab}">${esc(c.name)}</button>`).join('');
}
function front(){
 const F=$('front'),c=S.cabs.get(cab),st=F.scrollTop;F.className=c?'has':'';if(!c)B.classList.remove('sheet');
 if(!c){F.innerHTML='<h2>Místnost je zatím prázdná</h2><p style="margin-top:8px">Přidej první skříň a pak ji přetáhni na správné místo.</p>';return}
 const old=$('add'),keep=old&&{v:old.value,f:document.activeElement===old,c:F.dataset.c===cab+comp};
 F.dataset.c=cab+comp;
 F.innerHTML=`<div id="fh"><div><h2>${esc(c.name)}</h2><p class="soft">Pohled zepředu, výšky od podlahy</p></div><div class="row" style="flex:none"><button class="mob" data-a="opens">Obsah skříně</button><button data-a="edcab">Upravit</button><button class="mob" data-a="shut">Zavřít</button></div></div><svg id="el" role="group" aria-label="Pohled zepředu"></svg>`+c.comps.map((p,i)=>{const[a,b]=span(c,i),its=itemsOf(cab,p.id),on=p.id===comp,nc=c.cols?.length||1,nm=ord(c,i,true);
 return `${nc>1&&(!i||c.comps[i-1].s!==p.s)?`<h3 class="colh">${esc(sloupec(p.s,nc))}</h3>`:''}<div class="comp${on?' on':''}"><button data-p="${esc(p.id)}" aria-expanded="${on}"><span>${esc(p.n||nm)}<small>${p.n?esc(nm)+', ':''}${a}–${b} cm</small></span><span class="n">${its.length?vec(its.length):'prázdné'}</span></button>${on?`<div class="items">${its.map(x=>`<div class="it${hits.some(h=>h.item===x.id)?' hit':''}"><span><b>${esc(x.name)}</b>${x.note?`<small>${esc(x.note)}</small>`:''}</span><button data-i="${esc(x.id)}" aria-label="Upravit ${esc(x.name)}">Upravit</button></div>`).join('')}<form class="addf" id="addf"><input id="add" autocomplete="off" aria-label="Přidat věc" placeholder="Přidat věc, víc oddělíš čárkou"><button class="main">Přidat</button></form><button class="addph" data-ph="items">Přidat věci z fotky</button></div>`:''}</div>`}).join('');
 if(keep?.c&&$('add')){$('add').value=keep.v;if(keep.f)$('add').focus({preventScroll:true})}
 elev(c);F.scrollTop=st;
}
const face=c=>c.side?c.d:c.w;
function elev(c){
 const s=$('el'),W=s.clientWidth;if(!W)return;
 const BX=boxy(c),top=c.base+vyska(c),H=Math.max(top,180)+12,hu=W>=270,k=Math.min((mob()?clamp(innerHeight*.32,180,270):330)/H,(W-(hu?150:42))/face(c)),h=H*k+8,Y=v=>h-4-v*k,CW=face(c)*k,X=hu?56:38,g=hu?40:28;
 s.setAttribute('viewBox',`0 0 ${W} ${h}`);s.style.height=h+'px';
 let o='',px=Math.min(X+CW+56,W-30);
 for(let v=0;v<=H-8;v+=50)o+=`<path d="M${g} ${Y(v)}H${W}" stroke="var(--line)"/><text x="0" y="${Y(v)+(v?4:-3)}" font-size="13" fill="var(--soft)">${v}</text>`;
 if(hu)o+=`<g fill="var(--soft)" opacity=".45"><circle cx="${px}" cy="${Y(161)}" r="${11*k}"/><path d="M${px-20*k} ${Y(80)}V${Y(130)}q0 ${-16*k} ${16*k} ${-16*k}h${8*k}q${16*k} 0 ${16*k} ${16*k}V${Y(80)}h${-7*k}V${Y(0)}h${-11*k}V${Y(72)}h${-4*k}V${Y(0)}h${-11*k}V${Y(80)}z"/></g>`;
 c.comps.forEach((p,i)=>{const{a,b,l,r}=BX[i],x=X+CW*l,cw=CW*(r-l),hit=isHit(c.id,p.id),on=p.id===comp,y=Y(b),ph=(b-a)*k,f=on?'var(--hit)':hit?'color-mix(in srgb,var(--hit) 38%,var(--wood))':'var(--wood)',t=on?'var(--hitink)':'var(--woodink)',m=x+cw/2;
  o+=`<g data-p="${esc(p.id)}"><rect x="${x}" y="${y}" width="${cw}" height="${ph}" fill="${f}" stroke="var(--wood2)" stroke-width="2"/>`;
  const full=p.n||ord(c,i,true),fit=[full,full.replace(/ (šuplík|police|dvířka) /,' '),...p.n?[full.slice(0,Math.max(0,Math.floor(cw/8)-1))+'…']:[T[p.t]]].find(l=>l.length*7.2<cw-6),txt=ph>17&&cw>40&&fit;
  if(txt)o+=`<text x="${m}" y="${y+ph/2+4.5}" text-anchor="middle" font-size="13" font-weight="600" fill="${t}">${esc(fit)}</text>`;
  if(p.t==='s'&&(ph>34||!txt))o+=`<path d="M${m-10} ${y+Math.min(9,ph/2)}h20" stroke="${t}" stroke-width="3" stroke-linecap="round"/>`;
  if(p.t==='d')o+=`<path d="M${x+cw-8} ${y+ph/2-8}v16" stroke="${t}" stroke-width="3" stroke-linecap="round"/>`;
  o+='</g>'});
 if(c.base>0&&c.base<30)o+=`<path d="M${X+5} ${Y(c.base)}V${Y(0)}M${X+CW-5} ${Y(c.base)}V${Y(0)}" stroke="var(--wood2)" stroke-width="4"/>`;
 s.innerHTML=o+`<path d="M${g} ${Y(0)}H${W}" stroke="var(--ink)" stroke-width="3"/>`;
}

// hledání
function find(q){
 let ws=words(q);const f=ws.filter(w=>!STOP.has(w));if(f.length)ws=f;if(!ws.length)return[];
 return[...S.items.values()].map(it=>{const c=S.cabs.get(it.cab),i=c?c.comps.findIndex(p=>p.id===it.comp):-1;if(i<0)return null;
  const n=words(it.name),t=words(it.note),l=words(c.name+' '+label(c,i)+' '+(S.rooms.get(c.room)?.name||''));
  const s=ws.reduce((s,w)=>s+Math.max(best(w,n),best(w,t)*.85,best(w,l)*.4),0)/ws.length;
  return{cab:c.id,comp:it.comp,item:it.id,s}}).filter(h=>h&&h.s>=.33).sort((a,b)=>b.s-a.s).slice(0,6)}
function results(){
 $('res').innerHTML=hits.map((h,n)=>{const c=S.cabs.get(h.cab),i=c?c.comps.findIndex(p=>p.id===h.comp):-1;if(i<0)return'';const[a,b]=span(c,i);
 return `<button class="r" type="button" data-h="${n}" aria-current="${n===cur}"><span class="cm">${a}–${b}<small>cm od země</small></span><b>${esc(h.item?S.items.get(h.item)?.name:S.cabs.get(h.cab).name)}</b><small>${esc(S.rooms.get(c.room)?.name)}, ${esc(c.name)}, ${esc(label(c,i))}${c.comps[i].n?' ('+esc(ord(c,i))+')':''}</small><small>${h.why?esc(h.why):esc(reach(a,b))}</small></button>`}).join('')}
function show(n,scroll){const h=hits[n];if(!h)return;cur=n;room=S.cabs.get(h.cab).room;cab=h.cab;comp=h.comp;render();document.querySelectorAll('#res .r').forEach((b,i)=>b.setAttribute('aria-current',i===n));if(scroll&&!mob())$('plan').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'})}
function search(){
 const q=$('q').value.trim();hits=q?find(q):[];cur=-1;let msg='';
 if(hits.length&&hits[0].s<.6)msg='Přesnou shodu nemám, tohle je nejblíž.';
 if(q&&!hits.length){hits=guess(q);msg=hits.length?'Zapsané to nemáš. Mohlo by to být tady:':'Tohle zapsané nemáš a nenapadá mě, kde by to mohlo být.'}
 $('msg').textContent=msg;results();$('res').scrollLeft=0;if(hits.length)show(0);else render()}
function guess(q){
 const ref=[],m=[];for(const c of S.cabs.values())c.comps.forEach((p,i)=>{ref.push({cab:c.id,comp:p.id});m.push({kde:(S.rooms.get(c.room)?.name||'')+' '+c.name+' '+p.n,veci:itemsOf(c.id,p.id).map(x=>(x.name+' '+x.note).trim())})});
 return tipy(q,m).map(t=>({...ref[t.i],why:t.why}))}

// dialogy
const PRE={'Komoda, 4 šuplíky':[100,45,5,'s20 s20 s20 s20'],'Komoda, 2 malé nahoře':[100,45,5,'s18 +s18 s22 s22 s22'],'Komoda, 2 sloupce':[140,45,5,'s20 s20 s20 | s20 s20 s20'],'Šatní skříň':[120,60,5,'p35 d110 s25 s25'],'Horní skříňka':[80,35,145,'p30 p30'],'Spodní skříňka':[60,60,10,'s15 d60'],'Regál, 5 polic':[80,30,5,'p35 p35 p35 p35 p35'],'Noční stolek':[45,40,5,'s15 s15 p20']};
const mk=s=>s.split(' | ').flatMap((k,i)=>k.split(' ').map(x=>{const v=x[0]==='+';if(v)x=x.slice(1);return{id:uid(),t:x[0],h:+x.slice(1),n:'',s:i,v}}));
const fld=(k,l,t='text',x='')=>`<label>${l}<input id="d-${k}" data-k="${k}" type="${t}" ${t==='number'?'inputmode="decimal" step="any"':'autocomplete="off"'} value="${esc(D[k])}" ${x}></label>`;
const foot=(d,t)=>`<div class="row"><button class="main">Uložit</button><button type="button" data-a="close">Zrušit</button>${d?`<button type="button" class="bad" data-a="del" style="margin-left:auto">${t||'Smazat'}</button>`:''}</div>`;
const SPLIT='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 6h18v12H3zM12 6v12" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
function cabEdit(){
 const n=D.cols.length||1,sel=(p,i)=>`<select id="t${i}" data-ci="${i}" data-k="t" aria-label="Typ">${Object.entries(T).map(([v,t])=>`<option value="${v}"${p.t===v?' selected':''}>${t}</option>`).join('')}</select>`;
 const R=rady(D);let h=`<h3>Přihrádky shora dolů</h3><p class="soft sm">Typ, vlastní název (nemusíš vyplnit) a výška v cm. Tlačítkem ${SPLIT} rozdělíš řadu na přihrádky vedle sebe.</p><svg id="mini" viewBox="0 0 160 90" role="img" aria-label="Náhled členění"></svg>`;
 for(let c=0;c<n;c++){
  h+=n>1?`<div class="colb"><div class="colt"><b>${esc(sloupec(c,n))}</b><label>šířka cm<input id="c${c}" data-cw="${c}" type="number" inputmode="decimal" step="any" value="${esc(Math.round(D.cols[c]*10)/10)}"></label><button type="button" class="bad" data-rc="${c}">Odebrat</button></div>`:'<div class="colb">';
  for(const r of R.filter(r=>r.s===c))r.ids.forEach((i,j)=>{const p=D.comps[i];h+=`<div class="ce${j?' beside':''}">${sel(p,i)}<input id="n${i}" data-ci="${i}" data-k="n" value="${esc(p.n)}" placeholder="${r.ids.length>1?(j+1)+'. zleva':'název'}" aria-label="Název">${j?'<span class="soft">vedle</span>':`<input id="h${i}" data-ci="${i}" data-k="h" type="number" inputmode="decimal" step="any" value="${esc(p.h)}" aria-label="Výška v cm">`}${j?'<span></span>':`<button type="button" data-sp="${i}" aria-label="Rozdělit řadu, přidat přihrádku vedle"${r.ids.length>5?' disabled':''}>${SPLIT}</button>`}<button type="button" data-rm="${i}" aria-label="Odebrat přihrádku"${D.comps.length<2?' disabled':''}>×</button></div>`});
  h+=`<div class="row addc"><button type="button" data-ad="s" data-c="${c}">+ Šuplík</button><button type="button" data-ad="p" data-c="${c}">+ Police</button><button type="button" data-ad="d" data-c="${c}">+ Dvířka</button></div></div>`}
 return h+(n<6?'<button type="button" data-a="addcol">+ Sloupec vedle</button>':'')+(n>1?'<p class="soft sm">Když součet šířek nesedí se šířkou skříně, přepočítám je poměrem.</p>':'')}
function mini(){
 const m=$('mini');if(!m||D?.kind!=='cab')return;const c={base:0,...layout(D.comps.map(p=>({...p,h:num(p.h,20,3,300)})),D.cols.map(x=>num(x,1,1,2000)))},B=boxy(c),H=Math.max(...B.map(b=>b.b)),w0=num(D.side?D.d:D.w,80,10,2000),k=Math.min(156/w0,86/H),w=w0*k,x=80-w/2;
 m.innerHTML=B.map(b=>`<rect x="${x+b.l*w}" y="${88-b.b*k}" width="${(b.r-b.l)*w}" height="${(b.b-b.a)*k}" fill="var(--wood)" stroke="var(--wood2)" stroke-width="1.5"/>`).join('')}
function dialog(){
 const sy0=$('dlg').scrollTop;
 let h='';
 if(D.kind==='room')h=`<h2>${D.id?'Upravit místnost':'Nová místnost'}</h2>${fld('name','Název','text','required placeholder="Třeba kuchyň"')}<div class="g3">${fld('w','Šířka (cm)','number','required')}${fld('d','Hloubka (cm)','number','required')}</div><div class="g3"><label>Dveře<select id="d-door" data-k="door">${[['b','dole'],['t','nahoře'],['l','vlevo'],['r','vpravo'],['n','nekreslit']].map(([v,t])=>`<option value="${v}"${D.door===v?' selected':''}>${t}</option>`).join('')}</select></label><label style="grid-column:span 2">Kde na té stěně<input id="d-pos" data-k="pos" type="range" min="0" max="100" value="${esc(D.pos)}"></label></div>${D.sure?`<p class="bad" style="color:var(--hit)">Smaže se i ${cabsOf(D.id).length} skříní a všechno, co je v nich. Klepni ještě jednou pro smazání.</p>`:''}${foot(D.id,D.sure?'Opravdu smazat':'')}`;
 if(D.kind==='cab')h=`<h2>${D.id?'Upravit skříň':'Nová skříň'}</h2>${D.id||!D.pre?'':`<label>Začít od<select id="d-pre">${Object.keys(PRE).map(k=>`<option${k===D.pre?' selected':''}>${k}</option>`).join('')}</select></label>`}${fld('name','Název','text','required')}<div class="g3">${fld('w','Šířka (cm)','number')}${fld('d','Hloubka (cm)','number')}${fld('base','Od země (cm)','number')}</div>${cabEdit()}${D.id?'<button type="button" data-a="rot">Otočit o 90° na plánku</button>':''}${foot(D.id)}`;
 if(D.kind==='item')h=`<h2>Upravit věc</h2>${fld('name','Název','text','required')}${fld('note','Poznámka nebo jiná slova','text','placeholder="Třeba Canon, fotoaparát"')}<label>Kde leží<select id="d-loc" data-k="loc">${rooms().map(r=>cabsOf(r.id).map(c=>`<optgroup label="${esc(r.name+', '+c.name)}">${c.comps.map((p,i)=>{const v=c.id+'|'+p.id;return`<option value="${esc(v)}"${v===D.loc?' selected':''}>${esc(c.name+', '+label(c,i))}</option>`}).join('')}</optgroup>`).join('')).join('')}</select></label>${foot(true)}`;
 if(D.kind==='photo')h=photoView();
 if(D.kind==='wall')h=wallView();
 if(D.kind==='set')h=setView();
 if(D.kind==='imp')h=impView();
 $('dlg').innerHTML=`<form id="df">${h}</form>`;if(!$('dlg').open)$('dlg').showModal();else $('dlg').scrollTop=sy0;mini();
}
const open=d=>{D=d;if(D.kind==='cab')Object.assign(D,layout(D.comps,D.cols));dialog()},close=()=>{D=null;$('dlg').close()};
const newRoom=()=>open({kind:'room',name:'',w:400,d:350,door:'b',pos:50});
const newCab=()=>{const k=Object.keys(PRE)[0],p=PRE[k];open({kind:'cab',pre:k,name:'Komoda',w:p[0],d:p[1],base:p[2],comps:mk(p[3])})};
function fit(c,r){c.x=clamp(c.x,0,Math.max(0,r.w-c.w));c.y=clamp(c.y,0,Math.max(0,r.d-c.d))}
function place(c,r){for(let y=0;y<=r.d-c.d;y+=10)for(let x=0;x<=r.w-c.w;x+=10)if(!cabsOf(r.id).some(o=>x<o.x+o.w&&x+c.w>o.x&&y<o.y+o.d&&y+c.d>o.y)){c.x=x;c.y=y;return}c.x=c.y=0}
function saveDialog(){
 if(D.kind==='photo')return photoNext();
 if(D.kind==='wall')return wallNext();
 if(D.kind==='set')return saveSync();
 if(D.kind==='imp')return applyImport(false);
 const name=String(D.name).trim();if(!name)return;
 if(D.kind==='room'){const o={...(S.rooms.get(D.id)||{id:uid(),at:Date.now()}),name,w:num(D.w,400,100,2000),d:num(D.d,350,100,2000),door:D.door,pos:num(D.pos,50,0,100)};put('rooms',o);for(const c of cabsOf(o.id)){const n={...c};fit(n,o);if(n.x!==c.x||n.y!==c.y)put('cabs',n)}room=o.id}
 if(D.kind==='cab'){const r=S.rooms.get(room),old=S.cabs.get(D.id),o={...(old||{id:uid(),room}),name,w:num(D.w,80,10,r.w),d:num(D.d,40,10,r.d),side:!!D.side,base:num(D.base,0,0,300),cols:D.cols.map(x=>num(x,1,1,2000)),comps:D.comps.map(p=>({id:p.id,t:p.t,n:String(p.n).trim(),h:num(p.h,20,3,300),s:p.s,v:p.v}))};
  if(o.cols.length){const k=face(o)/o.cols.reduce((a,b)=>a+b);o.cols=o.cols.map(x=>Math.round(x*k*10)/10)}
  if(old){fit(o,r);const ids=o.comps.map(p=>p.id),lost=itemsOf(o.id).filter(i=>!ids.includes(i.comp));for(const i of lost){const OB=boxy(old),at=OB[old.comps.findIndex(p=>p.id===i.comp)],NB=boxy({...o,...layout(o.comps,o.cols)}),L=layout(o.comps,o.cols).comps,W=face(old),mid=b=>[(b.l+b.r)/2*W,(b.a+b.b)/2],[ax,ay]=mid(at),near=NB.map((b,j)=>[Math.hypot(mid(b)[0]-ax,mid(b)[1]-ay),L[j].id]).sort((p,q)=>p[0]-q[0])[0][1];put('items',{...i,comp:near})}if(lost.length)toast(vec(lost.length)+' z odebrané přihrádky jsem přesunul do sousední.')}else place(o,r);
  put('cabs',o);cab=o.id;if(!old){comp=o.comps[0].id;moving=true;view='plan';B.classList.remove('sheet');toast('Teď skříň přetáhni na její místo.')}}
 if(D.kind==='item'){const[c,p]=D.loc.split('|');if(!S.cabs.has(c)){close();return toast('Tahle skříň už neexistuje.')}put('items',{...S.items.get(D.id),id:D.id,name,note:String(D.note).trim(),cab:c,comp:p});cab=c;comp=p;room=S.cabs.get(c).room}
 const nr=D.kind==='room'&&!D.id;close();if(nr)go('plan');render();results()}
// nastavení
const openSet=()=>{open({kind:'set',srepo:(location.hostname.match(/^([\w-]+)\.github\.io$/)?.[1]||'')+(location.hostname.endsWith('.github.io')?'/'+DEFREPO:''),stok:'',serr:''})};
const TOKURL='https://github.com/settings/personal-access-tokens/new?name=Kde+to+je&description=Synchronizace+aplikace+Kde+to+je&expires_in=366&contents=write';
const errp=t=>t?`<p role="alert" style="color:var(--hit)">${esc(t)}</p>`:'';
function setView(){
 const c=getSync();
 const sy=`<section class="sec"><h3>Synchronizace zařízení</h3>${c?`<p>Data se ukládají do <b>${esc(c.repo)}</b>.</p><p class="sm" id="sst">${esc(syncText())}</p><div class="row"><button type="button" data-a="syncnow">Synchronizovat teď</button><button type="button" class="bad" data-a="syncoff">Vypnout</button></div>`:`<p class="soft sm">Data se uloží do tvého soukromého repozitáře na GitHubu. Na každém zařízení vlož token, který smí jen do něj.</p><ol class="sm"><li><a href="${TOKURL}" target="_blank" rel="noopener">Otevři vytvoření tokenu</a>.</li><li>V Repository access zvol Only select repositories a vyber <b>${DEFREPO}</b>.</li><li>Zkontroluj oprávnění Contents: Read and write, potvrď a token zkopíruj sem.</li></ol><label>Repozitář<input id="d-srepo" data-k="srepo" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="jméno/${DEFREPO}" value="${esc(D.srepo)}"></label><label>Token<input id="d-stok" data-k="stok" type="password" autocomplete="off" placeholder="github_pat_…" value="${esc(D.stok)}"></label>${errp(D.serr)}<div class="row"><button class="main" data-s="sync"${D.sbusy?' disabled':''}>${D.sbusy?'Připojuji…':'Zapnout synchronizaci'}</button></div>`}</section>`;
 const bk=`<section class="sec"><h3>Záloha</h3><p class="soft sm">Zálohu ulož mimo tohle zařízení. Hodí se i při zapnuté synchronizaci.</p><p class="sm">${lastBackup()}</p><div class="row"><button type="button" data-a="export"${S.rooms.size?'':' disabled'}>Uložit zálohu</button><label class="filebtn">Nahrát zálohu<input id="d-imp" type="file" accept=".json,application/json"></label></div></section>`;
 const inst=nainstalovana()?'<p class="soft sm">Aplikace je nainstalovaná.</p>':app.prompt?'<p class="soft sm">Bude mít vlastní ikonu a poběží i bez internetu.</p><div class="row"><button type="button" class="main" data-a="inst">Nainstalovat</button></div>':ios()?'<p class="soft sm">V Safari klepni na Sdílet a Přidat na plochu. Aplikace na ploše má data oddělená od Safari, synchronizaci proto zapni přímo v ní.</p>':'<p class="soft sm">V Chromu otevři nabídku ⋮ a zvol Instalovat aplikaci nebo Přidat na plochu. Pokud ji tam nevidíš, otevři stránku přímo v Chromu, ne uvnitř jiné aplikace.</p>';
 const home=`<section class="sec"><h3>Aplikace</h3>${inst}<p class="sm" id="upd" role="status">${esc(app.ceka?'Je připravená nová verze.':app.stav||'Nové verze se hledají samy.')}</p><div class="row">${app.ceka?'<button type="button" class="main" data-a="upd">Aktualizovat</button>':'<button type="button" data-a="chk">Zkontrolovat aktualizace</button>'}</div><p class="soft sm" id="ver">${esc(VER&&'Verze '+VER)}</p></section>`;
 return `<h2>Nastavení</h2>${sy}${bk}${home}<div class="row"><button type="button" data-a="close">Zavřít</button></div>`}
const BK='kde-to-je:zaloha';
const lastBackup=()=>{let t=0;try{t=+localStorage.getItem(BK)}catch{}return t?'Poslední záloha: '+new Date(t).toLocaleDateString('cs'):'Zálohu zatím nemáš.'};
async function exportData(){
 const d=new Date,name=`kde-to-je-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`,f=new File([JSON.stringify(plain(S),null,1)],name,{type:'application/json'});
 const done=()=>{try{localStorage.setItem(BK,Date.now())}catch{}if(D?.kind==='set')dialog()};
 // na mobilu nabídka sdílení (Soubory, Disk, e-mail), jinde stažení
 if(mob()&&navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]});return done()}catch(e){if(e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);done()}
async function importData(f){
 let N;try{const j=JSON.parse(await f.text());if(!Array.isArray(j?.rooms)||!Array.isArray(j.cabs))throw 0;N=clean(j)}catch{return toast('Tohle není záloha z Kde to je.')}
 if(!N.rooms.size)return toast('Záloha je prázdná, nic jsem nezměnil.');
 if(D?.kind!=='set')return;open({kind:'imp',data:plain(N)})}
function impView(){const n=D.data;return `<h2>Nahrát zálohu</h2><p>V záloze: místnosti ${n.rooms.length}, skříně ${n.cabs.length}, věci ${n.items.length}.</p>${S.rooms.size?`<p>Tady teď máš: místnosti ${S.rooms.size}, skříně ${S.cabs.size}, věci ${S.items.size}. <b>Nahrazení je smaže.</b> Sloučení přidá, co chybí, a stejné záznamy přepíše verzí ze zálohy.</p>`:''}<div class="row"><button class="main">${S.rooms.size?'Sloučit':'Nahrát'}</button>${S.rooms.size?'<button type="button" class="bad" data-a="replace">Nahradit vše</button>':''}<button type="button" data-a="close">Zrušit</button></div>`}
function applyImport(all){
 const back=plain(S),put1=(o,rep)=>{
  const N=clean({...o,dels:{}});
  for(const k of['items','cabs','rooms']){if(rep)for(const id of S[k].keys())if(!N[k].has(id)){S[k].delete(id);S.dels.set(k+'/'+id,stamp())}}
  for(const k of['rooms','cabs','items'])for(const[id,x]of N[k]){S[k].set(id,{...x,u:stamp()});S.dels.delete(k+'/'+id)}
  Object.assign(S,clean(plain(S)));hits=[];cur=-1;$('q').value='';$('msg').textContent='';moving=false;commit();changed();render();results()};
 put1(D.data,all);close();toast('Záloha je nahraná.',()=>put1(back,true))}
// synchronizace
let cl=null,sst={},running=false,again=false,timer=0,drag=false;
const mark=()=>{B.classList.toggle('syncerr',!!sst.err&&sst.err!=='net');const e=$('sst');if(e)e.textContent=syncText()};
const syncText=()=>running?'Synchronizuji…':sst.err?SMSG[sst.err]||SMSG.other:sst.at?'Naposledy '+new Date(sst.at).toLocaleTimeString('cs',{hour:'numeric',minute:'2-digit'})+'.':'Čekám na první synchronizaci.';
function changed(){if(cl){clearTimeout(timer);timer=setTimeout(syncNow,2000)}}
// data z jiného zařízení nebo jiné karty: překreslit a neztratit rozdělanou práci
function refresh(){
 hits=hits.filter(h=>S.cabs.get(h.cab)?.comps.some(p=>p.id===h.comp)&&(!h.item||S.items.has(h.item)));cur=Math.min(cur,hits.length-1);
 const x=$('res').scrollLeft;render();results();$('res').scrollLeft=x}
async function syncNow(){
 if(!cl)return;clearTimeout(timer);if(running||drag){again=true;if(!running)timer=setTimeout(syncNow,1000);return}
 const me=cl;running=true;again=false;mark();
 try{await me.run(()=>S,M=>{if(cl!==me)return;if(drag)throw{code:'drag'};Object.assign(S,M);commit();refresh()});sst={at:Date.now()}}
 catch(e){if(e?.code==='drag')again=true;else{const was=sst.err;sst={at:sst.at,err:e?.code||'other'};if(sst.err!==was&&['token','access','public','bad','big'].includes(sst.err))toast(SMSG[sst.err])}}
 running=false;if(cl!==me)sst={};mark();if(cl&&(again||sst.err==='conflict'))timer=setTimeout(syncNow,again?1500:15000)}
function startSync(){const c=getSync();cl=c&&client(c);if(cl)syncNow()}
async function saveSync(){
 const me=D,cfg={repo:D.srepo.trim().replace(/^https:\/\/github\.com\//,'').replace(/(\.git)?\/?$/,''),token:D.stok.trim()};if(D.sbusy)return;
 if(!cfg.token){D.serr='Vlož token.';return dialog()}
 D.sbusy=true;D.serr='';dialog();
 try{await client(cfg).check();if(!setSync(cfg))throw{code:'other'};startSync();if(D===me){D.sbusy=false;D.stok='';dialog()}toast('Synchronizace je zapnutá.')}
 catch(e){if(D!==me)return;D.sbusy=false;D.serr=e?.code==='net'?'GitHub není dostupný. Zkontroluj internet.':SMSG[e?.code]||SMSG.other;dialog()}}
// fotky: věci v šuplíku a přihrádky skříně
let IMG=null,url='';
const freeImg=()=>{if(url)URL.revokeObjectURL(url);url='';IMG=null};
const openPhoto=m=>{freeImg();if(m==='room')return openWall();open({kind:'photo',mode:m,step:'pick',cab,comp,list:[],sug:[],pt:null,busy:'',err:'',lines:[],sel:-1,h:'',w:80,base:5})};
async function takePhoto(f){
 const me=D;try{const m=await createImageBitmap(f),k=Math.min(1,1400/Math.max(m.width,m.height)),c=document.createElement('canvas');c.width=Math.round(m.width*k);c.height=Math.round(m.height*k);c.getContext('2d').drawImage(m,0,0,c.width,c.height);
  const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));if(D!==me)return;freeImg();IMG=c;url=URL.createObjectURL(b)}
 catch{if(D===me){D.err='Tuhle fotku nejde otevřít. Zkus ji uložit jako JPEG.';dialog()}return}
 if(D.kind==='wall')return wallPhoto();
 D.step='view';D.err='';
 if(D.mode==='items'){D.sug=[];D.pt=null;dialog();look(()=>cela(IMG),true)}
 else{const l=edges(0,0,1,1);D.auto=l.length>1;D.lines=D.auto?l:[.1,.5,.9];dialog()}}
// vodorovné hrany ve výřezu fotky (podíly), jako podíly výšky výřezu
function edges(x0,y0,x1,y1){
 const W=(x1-x0)*IMG.width,H=(y1-y0)*IMG.height,w=200,h=clamp(Math.round(w*H/W),40,900),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(IMG,x0*IMG.width,y0*IMG.height,W,H,0,0,w,h);
 const d=x.getImageData(0,0,w,h).data,g=new Float32Array(w*h);for(let i=0;i<g.length;i++)g[i]=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;return hrany(g,w,h)}
let VER='',turn=0;
async function look(fn,whole){
 const me=D,t=++turn;D.sug=[];D.whole=whole;D.err='';D.busy='Dívám se…';dialog();
 stav.cb=p=>{if(D!==me)return;D.busy=p<1?`Stahuji rozpoznávání do zařízení… ${Math.round(p*100)} %`:'Dívám se…';const e=$('pb');if(e)e.textContent=D.busy};
 try{const r=await fn();if(D!==me||t!==turn)return;D.sug=r}catch{if(D!==me||t!==turn)return;D.err='Rozpoznávání se nepodařilo spustit. Názvy můžeš napsat ručně. Napoprvé je potřeba internet.'}
 D.busy='';dialog()}
const addName=n=>{n=String(n).trim().slice(0,120);if(n&&!D.list.some(x=>norm(x)===norm(n)))D.list.push(n)};
const gaps=()=>{const l=D.lines=D.lines.slice().sort((a,b)=>a-b),H=num(D.h,0,0,300);return H&&l.length>1?l.slice(1).map((y,i)=>Math.max(3,Math.round((y-l[i])/(l.at(-1)-l[0])*H))):[]};
function photoView(){
 const I=D.mode==='items',pic=l=>`<label class="pick">${l}<input id="d-file" type="file" accept="image/*"></label>`,er=errp(D.err);
 if(D.step==='pick')return `<h2>${I?'Věci z fotky':'Skříň z fotky'}</h2><p>${I?'Vyfoť otevřený šuplík nebo polici shora a s dobrým světlem. Pak na věci na fotce klepneš a vybereš názvy.':'Vyfoť skříň zepředu a rovně, ať je celá vidět. Najdu na ní přihrádky a spočítám jejich výšky.'}</p>${pic('Vyfotit nebo vybrat fotku')}${er}<p class="soft sm">Fotka nikam neodejde, zpracuje se přímo v telefonu nebo počítači a neukládá se.${I?' Napoprvé se stáhne asi 45 MB, ideálně na Wi-Fi.':''}</p><div class="row"><button type="button" data-a="close">Zrušit</button></div>`;
 if(I)return `<h2>Co je na fotce?</h2><div id="ph" style="aspect-ratio:${IMG.width}/${IMG.height};max-width:calc(44vh*${IMG.width/IMG.height})"><img src="${url}" alt="Tvoje fotka">${D.pt?`<i style="left:${D.pt[0]*100}%;top:${D.pt[1]*100}%"></i>`:''}</div><p class="sm" id="pb" role="status">${D.busy?esc(D.busy):D.sug.length?(D.whole?'Možná vidím tohle. Klepni na to, co sedí, nebo přímo na věc na fotce:':'Co to je?'):'Klepni na věc na fotce.'}</p>${er}<div class="row chips2">${D.sug.map(n=>`<button type="button" data-nm="${esc(n)}" aria-pressed="${D.list.includes(n)}">${esc(n)}</button>`).join('')}</div><div class="addf" style="margin:0"><input id="d-own" autocomplete="off" aria-label="Vlastní název" list="slova" placeholder="Nebo napiš název"><datalist id="slova">${SLOVA.map(x=>`<option value="${esc(x[0])}">`).join('')}</datalist><button type="button" data-a="own">Zapsat</button></div>${D.list.length?`<h3>K uložení</h3><div class="row chips2">${D.list.map((n,i)=>`<button type="button" data-dl="${i}" aria-label="Odebrat ${esc(n)}">${esc(n)} ×</button>`).join('')}</div>`:''}<div class="row"><button class="main"${D.list.length?'':' disabled'}>Přidat${D.list.length?' '+vec(D.list.length):''}</button><button type="button" data-a="close">Zrušit</button></div>`;
 const g=gaps();
 return `<h2>Přihrádky na fotce</h2><p class="sm">${D.auto?'Čáry jsem odhadl.':'Hrany jsem nenašel, rozmísti čáry sám.'} Horní a spodní čára patří na okraje skříně, ostatní mezi šuplíky. Čáru posuneš tažením, novou přidáš klepnutím do fotky.</p><div id="ph" class="ln" style="aspect-ratio:${IMG.width}/${IMG.height};max-width:calc(50vh*${IMG.width/IMG.height})"><img src="${url}" alt="Tvoje fotka">${D.lines.map((y,i)=>`<b data-ln="${i}" tabindex="0" role="slider" aria-label="Čára ${i+1}" aria-valuenow="${Math.round(y*100)}" class="${i===D.sel?'on':''}" style="top:${y*100}%"></b>`).join('')}</div>${D.sel>=0&&D.lines.length>2?'<button type="button" class="bad" data-a="dline">Odebrat vybranou čáru</button>':''}<div class="g3">${fld('h','Výška (cm)','number','required placeholder="změř"')}${fld('w','Šířka (cm)','number')}${fld('base','Od země (cm)','number')}</div><p class="soft sm">Výšku změř mezi horní a spodní čárou.</p><p class="sm" id="gp">${g.length?'Přihrádky shora: '+g.join(', ')+' cm':`Přihrádek: ${D.lines.length-1}`}</p>${er}<div class="row"><button class="main">Pokračovat</button><button type="button" data-a="close">Zrušit</button></div>`}
function photoNext(){
 if(D.step!=='view')return;
 if(D.mode==='items'){
  if(document.activeElement?.id==='d-own'&&$('d-own').value.trim()){addName($('d-own').value);dialog();$('d-own').focus();return}
  if(!D.list.length)return;if(!S.cabs.get(D.cab)?.comps.some(p=>p.id===D.comp)){close();return toast('Tahle přihrádka už neexistuje.')}
  const l=D.list;l.forEach(name=>put('items',{id:uid(),name,note:'',cab:D.cab,comp:D.comp}));close();render();return toast('Přidáno: '+vec(l.length)+'.')}
 const g=gaps();if(!g.length){D.err='Zadej výšku skříně v cm.';return dialog()}
 open({kind:'cab',pre:'',name:'Skříň',w:D.w,d:45,base:D.base,comps:g.map(h=>({id:uid(),t:'s',h,n:''}))});freeImg()}
// místnost z fotek stěn
const WN={t:'nahoře',r:'vpravo',b:'dole',l:'vlevo'};let DET=null;
const openWall=()=>{const to=room&&S.rooms.has(room)?room:'';open({kind:'wall',step:'pick',to,name:'',w:'',d:'',hc:260,stena:'t',q:null,bx:[],sel:-1,busy:'',err:'',done:0})};
const wallRoom=()=>S.rooms.get(D.to)||{w:num(D.w,400,100,2000),d:num(D.d,350,100,2000)};
const wallW=()=>{const r=wallRoom();return D.stena==='t'||D.stena==='b'?r.w:r.d};
function wallPhoto(){
 D.step='rohy';D.err='';D.q=[[.08,.08],[.92,.08],[.92,.85],[.08,.85]];D.bx=[];D.sel=-1;
 // hledat už teď, než člověk srovná rohy
 const me=D;stav.cb=p=>{if(D!==me)return;D.busy=p<1?`Stahuji hledání skříní do zařízení… ${Math.round(p*100)} %`:'Hledám skříně…';const e=$('pb');if(e)e.textContent=D.busy};
 DET=najdi(IMG).then(l=>({l}),()=>({l:[],err:true}));dialog()}
function wallCalc(){
 const W=wallW(),H=num(D.hc,260,180,500),px=([x,y])=>[x*IMG.width,y*IMG.height],k=kamera(D.q.map(px),W,H,IMG.width,IMG.height);if(!k)return null;
 return D.bx.map(({b})=>skrin(k,[...px([b[0],b[1]]),...px([b[2],b[3]])],W,H))}
const wallName=(c,m)=>c==='lednice'?'Lednice':c==='nocni'?'Noční stolek':c==='stul'?'Stůl':c==='stolek'?'Stolek':m.base>100?'Závěsná skříňka':m.h<115?'Komoda':'Skříň';
function wallComps(b,m){
 if(b.c==='lednice'||b.c==='stul'&&m.h<90)return[{id:uid(),t:b.c==='lednice'?'d':'s',h:Math.max(3,m.h),n:''}];
 let l=edges(...b.b).filter(y=>y>.07&&y<.94);if(l.length>8)l=[];
 return[0,...l,1].slice(1).map((y,i)=>Math.max(3,Math.round((y-[0,...l][i])*m.h))).map(h=>({id:uid(),t:h>45?'d':m.h>130&&l.length>2?'p':'s',h,n:''}))}
function wallView(){
 const er=errp(D.err),old=S.rooms.get(D.to),cl='<button type="button" data-a="close">Zrušit</button>',img=h=>`<div id="ph" class="wl ${D.step}" style="aspect-ratio:${IMG.width}/${IMG.height};max-width:calc(${D.step==='rohy'?46:42}vh*${IMG.width/IMG.height})"><img src="${url}" alt="Fotka stěny">${h}</div>`;
 if(D.step==='next'){const cs=cabsOf(D.to);return `<h2>Stěna je v plánku</h2><div id="pv" style="aspect-ratio:${old.w}/${old.d}">${cs.map(c=>`<i style="z-index:${c.base>=100?2:1};left:${c.x/old.w*100}%;top:${c.y/old.d*100}%;width:${c.w/old.w*100}%;height:${c.d/old.d*100}%"></i>`).join('')}</div><p>Přidej další stěnu, u které něco stojí, nebo skonči a skříně doladíš na plánku.</p><div class="row"><button class="main">Další stěna</button><button type="button" data-a="wdone">Hotovo</button></div>`}
 if(D.step==='pick')return `<h2>Skříně z fotky stěny</h2><p>Vyfoť stěnu zepředu a z co největší dálky, ideálně aby byly vidět její rohy, podlaha i strop. Dvířka a šuplíky nech zavřené. Každou stěnu vyfoť zvlášť.</p><label>Místnost<select id="d-to" data-k="to"><option value="">Nová místnost</option>${rooms().map(r=>`<option value="${esc(r.id)}"${r.id===D.to?' selected':''}>${esc(r.name)}</option>`).join('')}</select></label>${old?`<p class="soft sm">Rozměry z plánku: ${old.w} × ${old.d} cm. Když nesedí, nejdřív je oprav v Upravit místnost, jinak budou špatně i skříně.</p>`:`${fld('name','Název','text','required placeholder="Třeba ložnice"')}<div class="g3" style="grid-template-columns:1fr 1fr">${fld('w','Šířka (cm)','number','required placeholder="změř"')}${fld('d','Hloubka (cm)','number','required placeholder="změř"')}</div>`}<div class="g3" style="grid-template-columns:1fr 1fr"><label>Která stěna<select id="d-stena" data-k="stena">${Object.entries(WN).map(([k,t])=>`<option value="${k}"${k===D.stena?' selected':''}>${t}${k==='t'||k==='b'?' (šířka)':' (hloubka)'}</option>`).join('')}</select></label>${fld('hc','Výška stropu (cm)','number')}</div><label class="pick">Vyfotit nebo vybrat fotku stěny<input id="d-file" type="file" accept="image/*"></label>${er}<p class="soft sm">Fotka zůstane v zařízení a neukládá se. Napoprvé se stáhne asi 27 MB, ideálně na Wi-Fi.</p><div class="row">${cl}</div>`;
 if(D.step==='rohy'){return `<h2>Srovnej rohy stěny</h2><p class="sm">Přetáhni čtyři body do rohů téhle stěny: dva ke stropu, dva k podlaze. Zakrytý roh odhadni, bod může být i mimo fotku.</p>${img(`<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon id="wq" points="${D.q.map(c=>c[0]*100+','+c[1]*100).join(' ')}"/></svg>${D.q.map((c,i)=>`<b data-cn="${i}" tabindex="0" role="button" aria-label="Roh ${['vlevo nahoře','vpravo nahoře','vpravo dole','vlevo dole'][i]}" style="left:${c[0]*100}%;top:${c[1]*100}%"></b>`).join('')}`)}${D.wait?`<p class="sm" id="pb" role="status">${esc(D.busy||'Hledám skříně…')}</p>`:''}${er}<div class="row"><button class="main"${D.wait?' disabled':''}>Najít skříně</button>${cl}</div>`}
 const M=wallCalc()||[];
 return `<h2>${D.bx.length?'Nalezené skříně':'Vyznač skříně'}</h2><p class="sm">Klepnutím skříň vybereš, body v rozích upravíš její okraj. Rámeček má obepínat čelo skříně až k podlaze. Klepnutím vedle přidáš další.</p>${img(D.bx.map((x,i)=>`<span data-bx="${i}" class="${i===D.sel?'on':''}" style="left:${x.b[0]*100}%;top:${x.b[1]*100}%;width:${(x.b[2]-x.b[0])*100}%;height:${(x.b[3]-x.b[1])*100}%"><em>${i+1}</em></span>`).join('')+(D.bx[D.sel]?[0,1].map(i=>`<b data-hd="${i}" tabindex="0" role="button" aria-label="${i?'Pravý dolní':'Levý horní'} roh skříně" style="left:${D.bx[D.sel].b[i*2]*100}%;top:${D.bx[D.sel].b[i*2+1]*100}%"></b>`).join(''):''))}${D.bx.map((x,i)=>`<div class="wb"><span>${i+1}</span><input id="wn${i}" data-wn="${i}" value="${esc(x.name||(M[i]?wallName(x.c,M[i]):'Skříň'))}" aria-label="Název skříně ${i+1}"><button type="button" data-wx="${i}" aria-label="Odebrat skříň ${i+1}">×</button><small>${M[i]?`${M[i].w} × ${M[i].d} cm, vysoká ${M[i].h} cm${M[i].base>0?', '+M[i].base+' cm nad zemí':''}`:'rozměry nejdou spočítat'}</small></div>`).join('')}${er}<p class="soft sm">Rozměry jsou odhad. Šuplíky odhadnu podle hran a jdou pak upravit.</p><div class="row"><button class="main"${D.bx.length?'':' disabled'}>Uložit do plánku</button><button type="button" data-a="wback">Zpět na rohy</button></div>`}
async function wallNext(){
 if(D.step==='next'){D.step='pick';D.stena={t:'r',r:'b',b:'l',l:'t'}[D.stena];D.bx=[];freeImg();return dialog()}
 if(D.step==='rohy'){
  if(D.wait)return;if(!wallCalc()){D.err='Rohy jsou překřížené. Vrať je na svá místa.';return dialog()}
  D.err='';if(D.bx.length){D.step='view';return dialog()}
  const me=D;D.wait=true;dialog();const o=await DET;if(D!==me)return;D.wait=false;D.busy='';D.bx=o.l;D.step='view';D.sel=-1;
  D.err=o.err?'Hledání skříní se nepodařilo spustit, napoprvé potřebuje internet. Vyznač je klepnutím do fotky.':o.l.length?'':'Žádnou skříň jsem nenašel. Klepni na ni ve fotce a uprav rámeček.';return dialog()}
 if(D.step!=='view'||!D.bx.length)return;
 const M=wallCalc(),st=D.stena,r0=wallRoom();if(!M)return;
 let id=D.to;if(!S.rooms.has(id)){id=uid();put('rooms',{id,at:Date.now(),name:String(D.name).trim()||'Místnost',w:r0.w,d:r0.d,door:'n',pos:50});D.to=id}
 const r=S.rooms.get(id),used=new Set(cabsOf(id).map(c=>c.name));let n=0;
 const hit=(a,b)=>(a.base>=100)===(b.base>=100)&&a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.d&&a.y+a.d>b.y;
 M.map((m,i)=>[m,D.bx[i]]).filter(x=>x[0]).sort((a,b)=>a[0].x-b[0].x).forEach(([m,b])=>{
  const nm=String(b.name||wallName(b.c,m)).trim().slice(0,56)||'Skříň';let name=nm;for(let k=2;used.has(name);k++)name=nm+' '+k;used.add(name);
  const o={id:uid(),room:id,name,...doPlanu(m,st,r),base:m.base,comps:wallComps(b,m)},ax=o.side?'y':'x',L=(o.side?r.d-o.d:r.w-o.w),h0=o[ax],bz=cabsOf(id);
  // drobný překryv z nepřesnosti srovnat posunem podél stěny
  if(bz.some(c=>hit(o,c))){let ok=false;for(let q=1;q<=60&&!ok;q++)for(const t of[h0+q,h0-q])if(t>=0&&t<=L){o[ax]=t;if(!bz.some(c=>hit(o,c))){ok=true;break}}if(!ok)o[ax]=h0}
  put('cabs',o);n++;cab=o.id});
 room=id;comp=null;hits=[];cur=-1;$('q').value='';$('msg').textContent='';view='plan';D.step='next';D.err='';freeImg();render();results();dialog();toast('Přidáno skříní: '+n+'.')}
function remove(){
 if(!S[{room:'rooms',cab:'cabs',item:'items'}[D.kind]]?.has(D.id)){close();return toast('Tohle už smazalo jiné zařízení.')}
 const back=[],rm=(k,o)=>{back.push([k,o]);del(k,o.id)},id=D.id;
 if(D.kind==='room'&&!D.sure){D.sure=true;dialog();return}
 const dropCab=c=>{itemsOf(c.id).forEach(i=>rm('items',i));rm('cabs',c)};
 if(D.kind==='item')rm('items',S.items.get(id));if(D.kind==='cab')dropCab(S.cabs.get(id));if(D.kind==='room'){cabsOf(id).forEach(dropCab);rm('rooms',S.rooms.get(id))}
 hits=hits.filter(h=>S.cabs.has(h.cab)&&(!h.item||S.items.has(h.item)));cur=-1;
 if(D.kind!=='item')B.classList.remove('sheet');close();render();results();toast('Smazáno.',()=>{back.reverse().forEach(([k,o])=>put(k,o));render()})}
function demo(){
 const r={id:uid(),at:Date.now(),name:'Obývák (ukázka)',w:460,d:380,door:'b',pos:85};put('rooms',r);
 const add=(name,x,y,w,d,base,s,its)=>{const c={id:uid(),room:r.id,name,x,y,w,d,base,side:d>w,comps:mk(s)};put('cabs',c);its.forEach((l,i)=>l.split(',').filter(Boolean).forEach(t=>{const[n,note='']=t.split('/');put('items',{id:uid(),name:n,note,cab:c.id,comp:c.comps[i].id})}));return c};
 const k=add('Komoda',0,0,110,45,5,'s18 s18 s22 s22',['Nabíječka Canon/foťák fotoaparát,USB kabely,Sluchátka','Baterie AA,Lepicí páska,Nůžky','Ubrusy,Svíčky','Deskové hry,Karty']);
 add('Knihovna',180,0,160,30,5,'p35 p35 p35 p35 p35',['Vánoční ozdoby/baňky','Cestopisy','Kuchařky','Fotoalba','Šanony s dokumenty/smlouvy záruční listy']);
 add('Skříň',400,60,60,140,5,'p35 d110 s25 s25',['Kufr,Spacák','Zimní bundy,Žehlička','Šály a rukavice','Nářadí/kladivo šroubovák,Vrtačka']);
 add('TV stolek',150,335,160,45,10,'p18 s22',['Router,Ovladače','Herní konzole,HDMI kabel']);
 add('Skříňka na zdi',0,150,35,90,150,'d40 p25',['Lékárnička/náplasti léky','Žárovky']);
 room=r.id;cab=k.id;comp=k.comps[0].id;$('q').value='nabíječka na foťák';render();search()}

// události
$('sf').onsubmit=e=>{e.preventDefault();search();$('q').blur();if(hits.length)show(0,true)};
let st;$('res').onscroll=e=>{if(!mob())return;clearTimeout(st);st=setTimeout(()=>{const R=$('res'),cs=[...R.children];if(cs.length<2)return;const end=R.scrollLeft+R.clientWidth>=R.scrollWidth-4,n=end?cs.length-1:cs.reduce((m,c,i)=>Math.abs(c.offsetLeft-R.scrollLeft-16)<Math.abs(cs[m].offsetLeft-R.scrollLeft-16)?i:m,0);if(n!==cur)show(n)},140)};
$('nav').onclick=e=>{const v=e.target.closest('[data-v]')?.dataset.v;if(v==='set')openSet();else if(v)go(v)};$('gear').onclick=()=>openSet();$('shade').onclick=()=>sheet(false);
$('all').onclick=e=>{const x=S.items.get(e.target.closest('[data-i]')?.dataset.i);if(!x)return;room=S.cabs.get(x.cab).room;cab=x.cab;comp=x.comp;sheet(true)};
// spodní lištu schovat, jen když je opravdu vysunutá klávesnice
const vv=window.visualViewport,kb=()=>B.classList.toggle('typing',!!vv&&innerHeight-vv.height*vv.scale>120&&!!document.activeElement?.matches('input'));
vv?.addEventListener('resize',kb);addEventListener('focusout',()=>setTimeout(kb,150));
addEventListener('keydown',e=>{if(e.key==='Escape'&&!D&&B.classList.contains('sheet'))sheet(false)});
$('q').oninput=search;
$('res').onclick=e=>{const b=e.target.closest('[data-h]');if(b){show(+b.dataset.h,true);if(mob())b.scrollIntoView({behavior:'smooth',inline:'start',block:'nearest'})}};
$('first').onclick=newRoom;$('demo').onclick=demo;$('addcab').onclick=newCab;
$('edroom').onclick=()=>open({door:'b',pos:50,...S.rooms.get(room),kind:'room'});
$('mv').onclick=()=>{moving=!moving;plan()};
$('tabs').onclick=e=>{const r=e.target.closest('[data-r]')?.dataset.r;if(!r)return;if(r==='+')return newRoom();room=r;render()};
const pick=(id,go)=>{cab=id;comp=hits.find(h=>h.cab===id)?.comp||null;if(go&&mob())sheet(true);else render()};
$('chips').onclick=e=>{const c=e.target.closest('[data-c]')?.dataset.c;if(c)pick(c,true)};
// i klepnutí těsně vedle malé skříňky ji vybere
const near=e=>{const t=e.target.closest('[data-c]');if(t)return t;let m=22,o=null;for(const b of $('plan').querySelectorAll('.c')){const q=b.getBoundingClientRect(),d=Math.hypot(Math.max(q.left-e.clientX,0,e.clientX-q.right),Math.max(q.top-e.clientY,0,e.clientY-q.bottom));if(d<m){m=d;o=b}}return o};
$('plan').onclick=e=>{const c=near(e)?.dataset.c;if(c&&!moving)pick(c,true)};
$('plan').onpointerdown=e=>{if(!moving)return;const b=near(e);if(!b)return;e.preventDefault();
 const r=S.rooms.get(room),o=S.cabs.get(b.dataset.c),c={...o},sc=$('plan').clientWidth/r.w,x0=e.clientX,y0=e.clientY;drag=true;b.setPointerCapture(e.pointerId);
 const mv=v=>{c.x=Math.round((o.x+(v.clientX-x0)/sc)/5)*5;c.y=Math.round((o.y+(v.clientY-y0)/sc)/5)*5;fit(c,r);b.style.left=c.x/r.w*100+'%';b.style.top=c.y/r.d*100+'%'};
 b.onpointermove=mv;b.onpointerup=b.onpointercancel=()=>{b.onpointermove=b.onpointerup=b.onpointercancel=null;drag=false;if(c.x!==o.x||c.y!==o.y)put('cabs',{...(S.cabs.get(o.id)||o),x:c.x,y:c.y});cab=o.id;comp=null;render();$('plan').querySelector('.sel')?.focus({preventScroll:true})}};
$('plan').onkeydown=e=>{const d={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]}[e.key],id=e.target.dataset?.c;if(!moving||!d||!id)return;e.preventDefault();const c={...S.cabs.get(id)};c.x+=d[0];c.y+=d[1];fit(c,S.rooms.get(room));put('cabs',c);cab=id;render();$('plan').querySelector('.sel')?.focus()};
let y0=null;$('front').addEventListener('pointerdown',e=>{y0=mob()&&B.classList.contains('sheet')&&e.target.closest('#fh')&&!e.target.closest('button')?e.clientY:null});
addEventListener('pointerup',e=>{if(y0!==null&&e.clientY-y0>50)sheet(false);y0=null});
$('front').onclick=e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a==='opens')return sheet(true);if(a==='shut')return sheet(false);if(mob()&&view==='find'&&!B.classList.contains('sheet')){sheet(true);return}
const p=e.target.closest('[data-p]')?.dataset.p,i=e.target.closest('[data-i]')?.dataset.i;
 if(p){comp=comp===p?null:p;front()}else if(i){const x=S.items.get(i);open({kind:'item',id:i,name:x.name,note:x.note||'',loc:x.cab+'|'+x.comp})}
 else if(e.target.closest('[data-a=edcab]')){const c=S.cabs.get(cab);open({...JSON.parse(JSON.stringify(c)),kind:'cab'})}};
$('front').onsubmit=e=>{e.preventDefault();const ns=$('add').value.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean);ns.forEach(name=>put('items',{id:uid(),name:name.slice(0,120),note:'',cab,comp}));$('add').value='';front();$('add').focus({preventScroll:true})};
const relayout=()=>{Object.assign(D,layout(D.comps,D.cols.map(x=>num(x,1,1,2000))));dialog()};
// úpravy členění; vrací true, když se něco změnilo
function cabClick(b){
 if(D.kind!=='cab')return false;const C=D.comps,d=b.dataset;
 if(d.rm){const i=+d.rm;if(!C[i].v&&C[i+1]?.v)C[i+1].v=false;C.splice(i,1);return true}
 if(d.sp){let i=+d.sp;const p=C[i];while(C[i+1]?.v)i++;C.splice(i+1,0,{id:uid(),t:p.t,h:p.h,n:'',s:p.s,v:true});return true}
 if(d.ad){const s=+d.c,at=C.findLastIndex(p=>p.s===s);C.splice(at+1,0,{id:uid(),t:d.ad,h:{d:60,p:30,s:20}[d.ad],n:'',s,v:false});return true}
 if(d.rc){D.comps=C.filter(p=>p.s!==+d.rc);D.cols.splice(+d.rc,1);D.comps.forEach(p=>{if(p.s>+d.rc)p.s--});return true}
 if(d.a==='addcol'){const n=D.cols.length||1,W=num(D.side?D.d:D.w,80,10,2000);
  D.comps=[...C,...C.filter(p=>p.s===n-1).map(p=>({...p,id:uid(),n:'',s:n}))];D.cols=Array(n+1).fill(Math.round(W/(n+1)*10)/10);return true}
 return false}
const G=$('dlg');G.addEventListener('close',()=>{D=null;stav.cb=null;freeImg()});
G.addEventListener('change',e=>{if(e.target.id==='d-imp'&&e.target.files[0])importData(e.target.files[0]);if(e.target.id==='d-file'&&e.target.files[0]){if(D.kind==='wall'&&!S.rooms.has(D.to)&&!(String(D.name).trim()&&num(D.w,0,0,2000)>=100&&num(D.d,0,0,2000)>=100)){e.target.value='';D.err='Nejdřív vyplň název, šířku a hloubku místnosti (aspoň 100 cm).';return dialog()}takePhoto(e.target.files[0])}});
const wallMove=(b,x,y)=>{
 if(b.dataset.cn){const i=+b.dataset.cn;D.q[i]=[clamp(x,-.18,1.18),clamp(y,-.18,1.18)];$('wq').setAttribute('points',D.q.map(c=>c[0]*100+','+c[1]*100).join(' '));b.style.left=D.q[i][0]*100+'%';b.style.top=D.q[i][1]*100+'%'}
 else{const o=D.bx[D.sel].b,i=+b.dataset.hd;if(i){o[2]=clamp(x,o[0]+.03,1);o[3]=clamp(y,o[1]+.03,1)}else{o[0]=clamp(x,0,o[2]-.03);o[1]=clamp(y,0,o[3]-.03)}
  b.style.left=o[i*2]*100+'%';b.style.top=o[i*2+1]*100+'%';const z=G.querySelector(`[data-bx="${D.sel}"]`).style;z.left=o[0]*100+'%';z.top=o[1]*100+'%';z.width=(o[2]-o[0])*100+'%';z.height=(o[3]-o[1])*100+'%'}};
G.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-cn],[data-hd]');if(!b||D?.kind!=='wall')return;e.preventDefault();b.setPointerCapture(e.pointerId);
 const q=$('ph').getBoundingClientRect(),p=b.getBoundingClientRect(),dx=p.left+p.width/2-e.clientX,dy=p.top+p.height/2-e.clientY;
 b.onpointermove=v=>wallMove(b,(v.clientX+dx-q.left)/q.width,(v.clientY+dy-q.top)/q.height);
 b.onpointerup=b.onpointercancel=()=>{b.onpointermove=null;D.moved=Date.now();if(D.step==='view')dialog()}});
G.addEventListener('keydown',e=>{const b=e.target.closest?.('[data-cn],[data-hd]'),d={ArrowUp:[0,-.005],ArrowDown:[0,.005],ArrowLeft:[-.005,0],ArrowRight:[.005,0]}[e.key];if(!b||!d||D?.kind!=='wall')return;e.preventDefault();
 const c=b.dataset.cn?D.q[b.dataset.cn]:D.bx[D.sel].b.slice(b.dataset.hd*2,b.dataset.hd*2+2);wallMove(b,c[0]+d[0],c[1]+d[1])});
G.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-ln]');if(!b)return;e.preventDefault();const i=+b.dataset.ln,q=$('ph').getBoundingClientRect();b.setPointerCapture(e.pointerId);
 const lo=i?D.lines[i-1]+.02:0,hi=i<D.lines.length-1?D.lines[i+1]-.02:1;
 b.onpointermove=v=>{D.lines[i]=clamp((v.clientY-q.top)/q.height,lo,hi);b.style.top=D.lines[i]*100+'%'};
 b.onpointerup=b.onpointercancel=()=>{b.onpointermove=null;D.sel=i;D.moved=Date.now();dialog()}});
G.addEventListener('keydown',e=>{const i=e.target.dataset?.ln,d={ArrowUp:-.005,ArrowDown:.005}[e.key];if(i===undefined||!d)return;e.preventDefault();D.lines[i]=clamp(D.lines[i]+d,i>0?D.lines[i-1]+.02:0,D.lines[+i+1]!==undefined?D.lines[+i+1]-.02:1);D.sel=+i;dialog();G.querySelector(`[data-ln="${i}"]`)?.focus()});
document.addEventListener('click',e=>{const m=e.target.closest('[data-ph]')?.dataset.ph;if(m)openPhoto(m)});G.onsubmit=e=>{e.preventDefault();saveDialog()};
G.oninput=e=>{const t=e.target,k=t.dataset.k;if(!D)return;if(t.id==='d-pre'){const p=PRE[t.value];Object.assign(D,{cols:[],pre:t.value,name:t.value.split(',')[0],w:p[0],d:p[1],base:p[2],comps:mk(p[3])});relayout();return}if(t.dataset.wn){D.bx[t.dataset.wn].name=t.value;return}if(t.dataset.cw){D.cols[t.dataset.cw]=t.value;return mini()}if(!k)return;if(k==='to'&&D.kind==='wall'){D.to=t.value;return dialog()}if(t.dataset.ci){const i=+t.dataset.ci;D.comps[i][k]=t.value;if(k==='h')for(let j=i+1;D.comps[j]?.v;j++)D.comps[j].h=t.value;mini()}else D[k]=t.value;if(k==='h'&&D.kind==='photo'){const g=gaps();$('gp').textContent=g.length?'Přihrádky shora: '+g.join(', ')+' cm':''}};
G.onclick=e=>{
 const pic=e.target.closest('#ph');
 if(pic&&D?.kind==='photo'){const q=pic.getBoundingClientRect(),x=(e.clientX-q.left)/q.width,y=(e.clientY-q.top)/q.height;
  if(D.mode==='items'){D.pt=[x,y];look(()=>bod(IMG,x,y))}
  else if(!e.target.closest('[data-ln]')&&Date.now()-(D.moved||0)>300&&D.lines.length<21&&D.lines.every(l=>Math.abs(l-y)>.02)){D.lines=[...D.lines,y].sort((a,b)=>a-b);D.sel=D.lines.indexOf(y);dialog()}return}
 if(pic&&D?.kind==='wall'){if(D.step!=='view'||Date.now()-(D.moved||0)<300||e.target.closest('[data-hd]'))return;
  const q=pic.getBoundingClientRect(),x=(e.clientX-q.left)/q.width,y=(e.clientY-q.top)/q.height,area=o=>(o.b[2]-o.b[0])*(o.b[3]-o.b[1]);
  // z překrytých rámečků vybrat nejmenší
  const i=D.bx.map((o,i)=>[o,i]).filter(([o])=>x>=o.b[0]&&x<=o.b[2]&&y>=o.b[1]&&y<=o.b[3]).sort((a,b)=>area(a[0])-area(b[0]))[0]?.[1];
  if(i!==undefined)D.sel=i;else if(D.bx.length<20){D.bx.push({b:[clamp(x-.1,0,.8),clamp(y-.12,0,.76),clamp(x+.1,.2,1),clamp(y+.12,.24,1)],c:'skrin'});D.sel=D.bx.length-1}D.err='';return dialog()}
 const b=e.target.closest('button');if(!b)return;if(b.dataset.wx){D.bx.splice(b.dataset.wx,1);D.sel=-1;return dialog()}if(b.dataset.nm){const i=D.list.indexOf(b.dataset.nm);i<0?addName(b.dataset.nm):D.list.splice(i,1);return dialog()}if(b.dataset.dl){D.list.splice(b.dataset.dl,1);return dialog()}const a=b.dataset.a;if(a==='close')close();else if(a==='wback'){D.step='rohy';dialog()}else if(a==='wdone'){close();go('plan');moving=true;render();toast('Zkontroluj plánek a skříně případně posuň.')}else if(a==='own'){addName($('d-own').value);dialog()}else if(a==='dline'){D.lines.splice(D.sel,1);D.sel=-1;dialog()}else if(a==='inst')nainstaluj();else if(a==='upd')zapni();else if(a==='chk')hledej(true);else if(a==='export')exportData();else if(a==='replace')applyImport(true);else if(a==='syncnow')syncNow();else if(a==='syncoff'){setSync(null);cl=null;sst={};mark();dialog();toast('Synchronizace je vypnutá, data tu zůstala.')}else if(a==='del')remove();else if(a==='rot'){[D.w,D.d]=[D.d,D.w];D.side=!D.side;b.textContent='Otočeno, ulož změnu';['w','d'].forEach(k=>$('d-'+k).value=D[k])}else if(cabClick(b))relayout()};
let lw=0;const ro=new ResizeObserver(()=>{if(innerWidth!==lw){lw=innerWidth;if(room){plan();const c=S.cabs.get(cab);if(c&&$('el'))elev(c)}}});ro.observe(document.body);

// jiná karta prohlížeče něco změnila
addEventListener('storage',e=>{if(e.key===KEY||e.key===null){Object.assign(S,load());refresh()}});
document.addEventListener('visibilitychange',()=>syncNow());addEventListener('online',()=>syncNow());
setInterval(()=>{if(!document.hidden)syncNow()},60000);
// klíč k AI z dřívější verze už není potřeba
try{localStorage.removeItem('kde-to-je:ai')}catch{}
render();
startSync();
// instalace a aktualizace
const NO='kde-to-je:neinstalovat';
app.zmena=()=>{if(D?.kind==='set')dialog();bar()};
function bar(){
 let no=false;try{no=!!localStorage.getItem(NO)}catch{}
 const b=$('bar'),m=app.ceka?'upd':app.prompt&&!no&&!nainstalovana()?'inst':'';b.hidden=!m;
 b.innerHTML=m==='upd'?'<span>Je tu nová verze.</span><button class="main" data-b="upd">Aktualizovat</button>':m?'<span>Měj aplikaci přímo v telefonu nebo počítači.</span><button class="main" data-b="inst">Nainstalovat</button><button data-b="no" aria-label="Už nenabízet">×</button>':''}
$('bar').onclick=e=>{const b=e.target.closest('[data-b]')?.dataset.b;if(b==='upd')zapni();if(b==='inst')nainstaluj();if(b==='no'){try{localStorage.setItem(NO,1)}catch{}bar()}};
// nepřerušit rozdělanou práci: otevřené okno, psaní, tažení ani synchronizaci
spust(()=>!D&&!drag&&!moving&&!running&&!$('add')?.value&&!document.activeElement?.matches('input')).then(()=>verze()).then(v=>{VER=v;if(D?.kind==='set')dialog()});
// požádat prohlížeč, ať data sám nemaže
if(S.rooms.size)navigator.storage?.persist?.().catch(()=>{});
