import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
import{tipy,hesla}from'../js/tipy.js';import{SLOVA}from'../js/slovnik.js';import{hrany}from'../js/hrany.js';
const M=[{kde:'Obývák Komoda',veci:['Baterie AA','USB kabely']},{kde:'Kuchyň Linka',veci:['Talíře']},{kde:'Sklep Regál',veci:['Kladivo','Vrtačka']},{kde:'Koupelna Skříňka',veci:[]}];
const kde=q=>M[tipy(q,M)[0]?.i]?.kde;
test('tip podle podobných věcí a místa',()=>{assert.equal(kde('kde mám šroubovák'),'Sklep Regál');assert.equal(kde('powerbanka'),'Obývák Komoda');assert.equal(kde('těstoviny'),'Kuchyň Linka');assert.equal(kde('zubní pasta'),'Koupelna Skříňka');assert.equal(kde('xyzzy'),undefined)});
test('slovník odpovídá otiskům modelu',()=>{assert.equal(readFileSync(new URL('../model/slova.bin',import.meta.url)).length,SLOVA.length*512);assert.ok(hesla('foťák').length)});
test('hrany mezi šuplíky',()=>{const w=100,h=200,g=new Float32Array(w*h).fill(150);for(const y of[20,70,120,180])for(let x=0;x<w;x++)g[y*w+x]=g[(y+1)*w+x]=40;
  const r=hrany(g,w,h);assert.equal(r.length,4);[20,70,120,180].forEach((y,i)=>assert.ok(Math.abs(r[i]*h-y)<3));assert.equal(hrany(new Float32Array(w*h).fill(9),w,h).length,0)});
