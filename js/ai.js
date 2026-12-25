// Volání AI přímo z prohlížeče, vlastním klíčem uživatele.
const AKEY='kde-to-je:ai';
export const PROVIDERS={
  gemini:{name:'Google Gemini',model:'gemini-3.8-flash',hint:'AIza…',url:'https://aistudio.google.com/apikey',info:'Má bezplatnou úroveň s limitem počtu dotazů. Google u ní uvádí, že obsah používá ke zlepšování svých produktů, takže zvaž, co fotíš.'},
  claude:{name:'Claude (Anthropic)',model:'claude-sonnet-5-6',hint:'sk-ant-…',url:'https://platform.claude.com/settings/keys',info:'Platí se podle spotřeby z předplaceného kreditu na platformě. Předplatné aplikace Claude se na to nevztahuje.'}};
export function getAI(){let c={};try{c=JSON.parse(localStorage.getItem(AKEY))||{}}catch{}
  const p=PROVIDERS[c.p]?c.p:'gemini';return{p,key:String(c.key||''),model:String(c.model||PROVIDERS[p].model)}}
export function setAI(c){try{c?localStorage.setItem(AKEY,JSON.stringify(c)):localStorage.removeItem(AKEY);return true}catch{return false}}
export const hasAI=()=>!!getAI().key;

const b64=b=>new Promise((ok,no)=>{const r=new FileReader;r.onload=()=>ok(r.result.slice(r.result.indexOf(',')+1));r.onerror=()=>no({code:'image'});r.readAsDataURL(b)});
export function parse(t){
  t=String(t).trim();try{return JSON.parse(t)}catch{}
  const i=t.search(/[[{]/),j=i<0?-1:t.lastIndexOf(t[i]==='['?']':'}');
  if(j>i)try{return JSON.parse(t.slice(i,j+1))}catch{}
  throw{code:'json'}}
export function errorCode(status,msg=''){
  if(/api.?key.*(not valid|invalid)|invalid.*api.?key|API_KEY_INVALID/i.test(msg)||status===401)return'key';
  if(/credit|billing/i.test(msg)&&status!==429)return'credit';
  if(status===403)return'forbidden';if(status===404)return'model';if(status===413||/image/i.test(msg)&&status===400)return'image';
  if(status===429)return'rate';if(status>=500)return'busy';return'other'}
export const MSG={key:'Klíč k AI neplatí. Zkontroluj ho v nastavení.',credit:'Na účtu u AI došel kredit. Dobij ho, nebo v nastavení přepni na jinou službu.',forbidden:'Služba tenhle klíč odmítla. Zkontroluj jeho omezení a oprávnění.',model:'Zvolený model služba nezná. Oprav jeho název v nastavení.',image:'Některou fotku AI nepřečetla. Zkus jinou.',rate:'Vyčerpal se limit dotazů na AI. Zkus to za chvíli.',busy:'AI je teď přetížená. Zkus to za chvíli.',net:'K AI se nejde připojit. Zkontroluj internet.',json:'AI odpověděla nesrozumitelně. Zkus to znovu.',long:'Odpověď byla moc dlouhá. Zkus méně fotek najednou.',refused:'AI na tohle odmítla odpovědět. Zkus jinou fotku.',other:'AI požadavek odmítla. Zkus to znovu.'};

export async function askJSON(prompt,{images=[],signal,cfg=getAI()}={}){
  const pics=await Promise.all(images.map(async b=>({type:b.type,data:await b64(b)}))),g=cfg.p==='gemini';
  const url=g?`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent`:'https://api.anthropic.com/v1/messages';
  const headers={'content-type':'application/json',...(g?{'x-goog-api-key':cfg.key}:{'x-api-key':cfg.key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'})};
  const body=g?{contents:[{role:'user',parts:[...pics.map(p=>({inline_data:{mime_type:p.type,data:p.data}})),{text:prompt}]}],generationConfig:{responseMimeType:'application/json'}}
    :{model:cfg.model,max_tokens:16000,messages:[{role:'user',content:[...pics.map(p=>({type:'image',source:{type:'base64',media_type:p.type,data:p.data}})),{type:'text',text:prompt}]}]};
  let r,d;
  try{r=await fetch(url,{method:'POST',headers,body:JSON.stringify(body),signal})}catch(e){throw{code:signal?.aborted?'cancelled':'net'}}
  try{d=await r.json()}catch{if(signal?.aborted)throw{code:'cancelled'};d=null}
  if(!r.ok)throw{code:errorCode(r.status,JSON.stringify(d?.error||''))};
  const c=d?.candidates?.[0],stop=g?c?.finishReason:d?.stop_reason;
  if(stop==='MAX_TOKENS'||stop==='max_tokens')throw{code:'long'};
  const text=g?(c?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join(''):(d?.content||[]).filter(x=>x.type==='text').map(x=>x.text).join('');
  if(!text&&(g||stop==='refusal'))throw{code:'refused'};
  return parse(text)}
