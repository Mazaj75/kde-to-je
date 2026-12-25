// Před každým commitem s novou verzí: npm run verze
// Zapíše do sw.js otisky souborů. Podle změny sw.js poznají telefony novou verzi.
import{readFileSync,writeFileSync,readdirSync}from'node:fs';import{createHash}from'node:crypto';
const R=new URL('../',import.meta.url),ls=(d,x)=>readdirSync(new URL(d,R)).filter(f=>x.test(f)).map(f=>d+f);
export const soubory=()=>['index.html','manifest.webmanifest',...ls('css/',/\.css$/),...ls('js/',/\.js$/),...ls('fonts/',/\.woff2$/),...ls('icons/',/\.(png|svg)$/)].sort();
export const otisky=()=>Object.fromEntries(soubory().map(f=>[f,createHash('sha256').update(readFileSync(new URL(f,R))).digest('hex').slice(0,16)]));
if(process.argv[1]?.endsWith('verze.mjs')){
  const o=otisky(),sw=new URL('sw.js',R),s=readFileSync(sw,'utf8'),old=s.match(/VERZE='([^']*)'/)[1],[,json]=s.match(/OTISKY=(\{.*?\});/);
  const logika=createHash('sha256').update(s.replace(/\/\*VERZE\*\/.*?\/\*KONEC\*\//s,'')+JSON.stringify(o)).digest('hex').slice(0,5);
  if(old.endsWith(logika)&&json===JSON.stringify(o))console.log('Beze změny: '+old);
  else{const v=new Date().toISOString().slice(0,10)+'-'+logika;writeFileSync(sw,s.replace(/\/\*VERZE\*\/.*?\/\*KONEC\*\//s,()=>`/*VERZE*/const VERZE='${v}',OTISKY=${JSON.stringify(o)};/*KONEC*/`));console.log('Verze '+v)}}
