import test from 'node:test';import assert from 'node:assert/strict';import{parse,errorCode,askJSON}from'../js/ai.js';
test('JSON se najde i v textu a v bloku kódu',()=>{
  assert.deepEqual(parse('```json\n[{"a":1}]\n```'),[{a:1}]);assert.deepEqual(parse('Tady: {"a":[1]} hotovo'),{a:[1]});assert.throws(()=>parse('nic'))});
test('chyby služeb se rozliší',()=>{
  assert.equal(errorCode(401),'key');assert.equal(errorCode(400,'API key not valid. API_KEY_INVALID'),'key');assert.equal(errorCode(400,'Your credit balance is too low'),'credit');assert.equal(errorCode(429,'check your plan and billing details'),'rate');assert.equal(errorCode(404),'model');assert.equal(errorCode(529),'busy')});
test('odpovědi obou služeb se přečtou',async()=>{
  const go=async(p,body)=>{let q;globalThis.fetch=async(u,o)=>{q={u,h:o.headers,b:JSON.parse(o.body)};return{ok:true,json:async()=>body}};return{v:await askJSON('x',{cfg:{p,key:'k',model:'m'}}),q}};
  const c=await go('claude',{stop_reason:'end_turn',content:[{type:'thinking',thinking:''},{type:'text',text:'[1]'}]});assert.deepEqual(c.v,[1]);assert.equal(c.q.h['x-api-key'],'k');
  const g=await go('gemini',{candidates:[{finishReason:'STOP',content:{parts:[{thought:true,text:'hm'},{text:'[2]'}]}}]});assert.deepEqual(g.v,[2]);assert.ok(!g.q.u.includes('key='))});
