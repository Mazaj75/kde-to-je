// Rozpoznání věcí na fotce modelem přímo v zařízení.
import{SLOVA}from'./slovnik.js';
let W,seq=0;const wait=new Map;export const stav={cb:null};
function worker(){if(W)return W;W=new Worker(new URL('worker.js',import.meta.url),{type:'module'});
  const fail=()=>{for(const w of wait.values())w[1](Error('model'));wait.clear();W?.terminate();W=null};
  W.onerror=fail;W.onmessage=({data:d})=>{if(d.prog!==undefined)return stav.cb?.(d.prog);const w=wait.get(d.id);wait.delete(d.id);d.err?w?.[1](Error(d.err)):w?.[0](d.out)};return W}
const M=[.48145466,.4578275,.40821073],SD=[.26862954,.26130258,.27577711];
const cv=document.createElement('canvas');cv.width=cv.height=224;const cx=cv.getContext('2d',{willReadFrequently:true});
// výřezy: [střed x, střed y, strana] v pixelech obrázku
async function run(img,crops){
  const x=new Float32Array(crops.length*150528);
  crops.forEach(([a,b,s],n)=>{s=Math.min(s,img.width,img.height);const l=Math.max(0,Math.min(img.width-s,a-s/2)),t=Math.max(0,Math.min(img.height-s,b-s/2));
    cx.imageSmoothingQuality='high';cx.drawImage(img,l,t,s,s,0,0,224,224);const d=cx.getImageData(0,0,224,224).data;
    for(let i=0;i<50176;i++)for(let c=0;c<3;c++)x[n*150528+c*50176+i]=(d[i*4+c]/255-M[c])/SD[c]});
  const id=++seq,w=worker();return new Promise((ok,no)=>{wait.set(id,[ok,no]);w.postMessage({id,x},[x.buffer])})}
const top=(p,n,min)=>[...p.keys()].sort((a,b)=>p[b]-p[a]).slice(0,n).filter(k=>p[k]>=min).map(k=>SLOVA[k][0]);
export async function bod(img,fx,fy){          // co je v místě klepnutí
  const s=Math.min(img.width,img.height),r=await run(img,[.3,.5].map(k=>[fx*img.width,fy*img.height,s*k]));
  return top(r[0].map((v,i)=>v+r[1][i]),5,0)}
export async function cela(img){               // odhad pro celou fotku
  const{width:w,height:h}=img,s=Math.min(w,h),c=[[w/2,h/2,s]];for(const a of[.2,.5,.8])for(const b of[.2,.5,.8])c.push([w*a,h*b,s*.45]);
  const mx=new Float32Array(SLOVA.length);for(const q of c){const[p]=await run(img,[q]);p.forEach((v,i)=>mx[i]=Math.max(mx[i],v))}
  return top(mx,8,.3)}
// Najde skříně, stolky a lednice. Vrací rámečky v podílech rozměrů fotky.
const TR={10:'stul',13:'skrin',122:'nocni',134:'lednice',169:'stolek'};
export async function najdi(img){
  const n=640,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(img,0,0,n,n);const d=g.getImageData(0,0,n,n).data,x=new Float32Array(3*n*n);
  for(let i=0;i<n*n;i++)for(let k=0;k<3;k++)x[k*n*n+i]=d[i*4+k]/255;
  const id=++seq,w=worker(),{s,b}=await new Promise((ok,no)=>{wait.set(id,[ok,no]);w.postMessage({id,x,det:Object.keys(TR).map(Number)},[x.buffer])}),T=Object.values(TR),all=[];
  for(let q=0;q<300;q++)T.forEach((t,j)=>{const v=s[q*T.length+j];if(v>.45){const[cx,cy,bw,bh]=b.subarray(q*4,q*4+4);all.push({v,c:t,b:[cx-bw/2,cy-bh/2,cx+bw/2,cy+bh/2].map(z=>Math.max(0,Math.min(1,z)))})}});
  // stejný kus nabídnout jen jednou, i když se našla i jeho část
  const area=r=>Math.max(0,r[2]-r[0])*Math.max(0,r[3]-r[1]),cut=(a,c)=>area([Math.max(a[0],c[0]),Math.max(a[1],c[1]),Math.min(a[2],c[2]),Math.min(a[3],c[3])]),out=[];
  for(const o of all.sort((p,q)=>q.v-p.v))if(area(o.b)>.006&&out.every(r=>cut(r.b,o.b)<.55*Math.min(area(r.b),area(o.b))))out.push(o);
  return out.slice(0,12).sort((p,q)=>p.b[0]-q.b[0]).map(({c,b})=>({c,b}))}
