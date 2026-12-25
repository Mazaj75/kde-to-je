import test from 'node:test';import assert from 'node:assert/strict';
import{clean,plain,merge}from'../js/store.js';import{client}from'../js/sync.js';
const base=()=>({rooms:[{id:'r',u:1,name:'A',w:300,d:300}],cabs:[{id:'c',u:1,room:'r',name:'C',w:90,d:40,comps:[{id:'p1',t:'s',h:20},{id:'p2',t:'s',h:20}]}],items:[{id:'i',u:1,name:'Pero',cab:'c',comp:'p1'}],dels:{}});
const mk=f=>{const d=base();f?.(d);return clean(d)},now=Date.now();

test('slučování: novější vyhrává, smazání platí, pořadí nehraje roli',()=>{
  const A=mk(d=>{d.items[0].name='Tužka';d.items[0].u=5;d.items.push({id:'a',u:3,name:'Z A',cab:'c',comp:'p1'})}),B=mk(d=>{d.items[0].name='Fix';d.items[0].u=4;d.items.push({id:'b',u:3,name:'Z B',cab:'c',comp:'p2'})});
  const M=merge(A,B);assert.equal(M.items.get('i').name,'Tužka');assert.equal(M.items.size,3);assert.deepEqual(plain(M),plain(merge(B,A)));assert.deepEqual(plain(merge(M,M)),plain(M));
  const X=mk(d=>{d.items=[];d.dels={'items/i':now}});assert.equal(merge(X,mk()).items.size,0);
  assert.equal(merge(X,mk(d=>{d.items[0].u=now+1})).items.size,1)});
test('věc z přihrádky odebrané jinde se neztratí',()=>{
  const A=mk(d=>{d.cabs[0].comps.shift();d.cabs[0].u=9;d.items=[]});assert.equal(merge(A,mk()).items.get('i').comp,'p2')});

// napodobenina GitHubu
function hub(){const h={file:null,n:0,priv:true,race:null,status:0};
  h.fetch=async(u,o={})=>{const res=(s,j)=>({ok:s<300,status:s,headers:{get:k=>k==='etag'?'"'+h.n+'"':null},json:async()=>j});
    if(h.status)return res(h.status,{});if(!u.includes('/contents/'))return res(200,{private:h.priv});
    if(o.method==='PUT'){if(h.race){const f=h.race;h.race=null;f()}const b=JSON.parse(o.body);if((b.sha||null)!==(h.file?'s'+h.n:null))return res(409,{});h.file=b.content;h.n++;return res(200,{content:{sha:'s'+h.n}})}
    if(!h.file)return res(404,{});if(o.headers['if-none-match']==='"'+h.n+'"')return res(304);return res(200,{encoding:'base64',content:h.file,sha:'s'+h.n})};
  return h}
const dev=S=>{const d={S,c:client({repo:'x/kde-to-je-data',token:'t'})};d.sync=()=>d.c.run(()=>d.S,M=>{d.S=M});return d};
test('dvě zařízení se sejdou i při souběžném zápisu',async()=>{
  const h=hub();globalThis.fetch=h.fetch;const a=dev(mk()),b=dev(clean());
  await a.sync();await b.sync();assert.equal(b.S.items.get('i').name,'Pero');const n=h.n;await b.sync();assert.equal(h.n,n,'beze změny se nezapisuje');
  a.S.items.set('ž',0);a.S.items.delete('ž');a.S.items.set('a1',{id:'a1',u:now,name:'Žárovka 💡',note:'',cab:'c',comp:'p1'});b.S.items.delete('i');b.S.dels.set('items/i',now);
  const other=dev(b.S);h.race=()=>{};await b.sync();await a.sync();await b.sync();
  assert.deepEqual(plain(a.S),plain(b.S));assert.ok(!a.S.items.has('i'));assert.equal(b.S.items.get('a1').name,'Žárovka 💡');
  // jiné zařízení zapíše mezi čtením a zápisem
  a.S.items.set('a2',{id:'a2',u:now+1,name:'A2',note:'',cab:'c',comp:'p1'});b.S.items.set('b2',{id:'b2',u:now+1,name:'B2',note:'',cab:'c',comp:'p1'});
  const real=h.fetch;let once=true;globalThis.fetch=async(u,o)=>{if(o?.method==='PUT'&&once){once=false;await b.sync()}return real(u,o)};
  await a.sync();await b.sync();assert.ok(a.S.items.has('b2')&&b.S.items.has('a2'))});
test('veřejný repozitář, neplatný token a poškozený soubor synchronizaci zastaví',async()=>{
  const h=hub();globalThis.fetch=h.fetch;h.priv=false;await assert.rejects(dev(mk()).sync(),{code:'public'});h.priv=true;h.status=401;await assert.rejects(dev(mk()).sync(),{code:'token'});h.status=0;
  h.file=btoa('{rozbité');h.n=1;await assert.rejects(dev(mk()).sync(),{code:'bad'});assert.equal(h.n,1)});
