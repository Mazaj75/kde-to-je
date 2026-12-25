// Model běží tady, mimo hlavní vlákno. Nic se nikam neposílá.
import*as ort from'../model/ort.wasm.min.mjs';
ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=new URL('../model/',import.meta.url).href;
let S,E;const D=512;
async function nacti(u,cb){
  const r=await fetch(new URL('../model/'+u,import.meta.url));if(!r.ok)throw Error(r.status);
  const parts=[];let n=0;for(const rd=r.body.getReader();;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;cb?.(n)}
  const o=new Uint8Array(n);let i=0;for(const p of parts){o.set(p,i);i+=p.length}return o}
const start=()=>start.p??=(async()=>{
  const q=new Int8Array((await nacti('slova.bin')).buffer);E=new Float32Array(q.length);
  for(let i=0;i<q.length;i+=D){let s=0;for(let j=0;j<D;j++)s+=q[i+j]**2;s=Math.sqrt(s);for(let j=0;j<D;j++)E[i+j]=q[i+j]/s}
  const m=await nacti('tinyclip.onnx',n=>postMessage({prog:Math.min(1,n/40370754)}));
  S=await ort.InferenceSession.create(m,{executionProviders:['wasm']});postMessage({prog:1})})().catch(e=>{start.p=null;throw e});
const startDet=()=>startDet.p??=nacti('skrine.onnx',n=>postMessage({prog:Math.min(1,n/12011299)})).then(m=>ort.InferenceSession.create(m,{executionProviders:['wasm']})).catch(e=>{startDet.p=null;throw e});
onmessage=async({data:{id,x,det}})=>{try{
  if(det){const M=await startDet();postMessage({prog:1});const o=await M.run({x:new ort.Tensor('float32',x,[1,3,640,640])}),K=o.s.dims[2],s=new Float32Array(300*det.length);
    for(let q=0;q<300;q++)det.forEach((k,j)=>s[q*det.length+j]=o.s.data[q*K+k]);return postMessage({id,out:{s,b:o.b.data}})}
  await start();const n=x.length/150528,{y}=await S.run({x:new ort.Tensor('float32',x,[n,3,224,224])}),N=E.length/D,out=[];
  for(let a=0;a<n;a++){const p=new Float32Array(N);let mx=-9,sum=0;
    for(let k=0;k<N;k++){let s=0;for(let j=0;j<D;j++)s+=y.data[a*D+j]*E[k*D+j];p[k]=s;mx=Math.max(mx,s)}
    for(let k=0;k<N;k++)sum+=p[k]=Math.exp(100*(p[k]-mx));for(let k=0;k<N;k++)p[k]/=sum;out.push(p)}
  postMessage({id,out})}catch(e){postMessage({id,err:String(e)})}};
