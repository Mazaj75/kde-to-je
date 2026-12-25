import test from 'node:test';import assert from 'node:assert/strict';
import{norm,words,best}from'../js/search.js';import{clean,plain,load,save}from'../js/store.js';

test('hledání snese diakritiku, koncovky i překlepy',()=>{
  assert.equal(norm('Žárovky ŠŤ'),'zarovky st');
  for(const[q,n]of[['baterky','Baterie AA'],['naplast','náplasti'],['nabijecka','Nabíječka Canon'],['sroubovk','šroubovák']])assert.ok(best(norm(q),words(n))>=.6,q);
  assert.equal(best('ponozky',words('Kladivo')),0)});
const data={rooms:[{id:'r1',name:'A',w:300,d:300}],cabs:[{id:'c1',room:'r1',name:'B',w:100,d:40,x:900,y:0,comps:[{id:'p1',t:'s',h:20}]},{id:'c2',room:'neni',comps:[{id:'p'}]}],items:[{id:'i1',name:'Pero',cab:'c1',comp:'p1'},{id:'i2',name:'X',cab:'c1',comp:'neni'}]};
test('načtení opraví rozsahy a zahodí osiřelé záznamy',()=>{
  const S=clean(data);assert.equal(S.cabs.get('c1').x,200);assert.equal(S.cabs.size,1);assert.equal(S.items.size,1);
  assert.deepEqual(plain(clean(plain(S))),plain(S))});
test('podvržené hodnoty se nedostanou do stránky',()=>{
  const S=clean({rooms:[{id:'r1',w:'1"><img>',d:300},{id:'"><b>',w:1}],cabs:[],items:null});
  assert.equal(S.rooms.size,1);assert.equal(S.rooms.get('r1').w,400);assert.equal(clean(null).rooms.size,0)});
test('uložení a načtení, i z poškozených dat',()=>{
  const m={};globalThis.localStorage={getItem:k=>m[k]??null,setItem:(k,v)=>{m[k]=v}};
  assert.ok(save(clean(data)));assert.equal(load().items.get('i1').name,'Pero');
  m['kde-to-je:data']='{rozbité';assert.equal(load().rooms.size,0);assert.equal(m['kde-to-je:data:poskozena'],'{rozbité')});
