// Z fotky stěny spočítá, kde skříně stojí a jak jsou velké. Čistá geometrie:
// čtyři rohy stěny + její skutečné rozměry určí polohu fotoaparátu.
// Souřadnice stěny: X zleva doprava, Y od podlahy nahoru, Z od stěny do místnosti (cm).
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mul=(a,k)=>a.map(v=>v*k),len=a=>Math.hypot(...a);
function solve(A,b){const n=b.length;A=A.map((r,i)=>[...r,b[i]]);
  for(let i=0;i<n;i++){let p=i;for(let j=i;j<n;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;if(Math.abs(A[p][i])<1e-10)return null;[A[i],A[p]]=[A[p],A[i]];
    for(let j=0;j<n;j++)if(j!==i){const k=A[j][i]/A[i][i];for(let c=i;c<=n;c++)A[j][c]-=k*A[i][c]}}
  return A.map((r,i)=>r[n]/r[i])}
// rohy: [levý horní, pravý horní, pravý dolní, levý dolní] v pixelech; W×H cm; w×h px
export function kamera(rohy,W,H,w,h){
  // obrys musí být konvexní a správně otočený
  for(let i=0;i<4;i++){const[a,b,c]=[rohy[i],rohy[(i+1)%4],rohy[(i+2)%4]];if((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])<=w*h*1e-4)return null}
  const L=Math.max(w,h),P=rohy.map(([x,y])=>[(x-w/2)/L,(h/2-y)/L]),R=[[0,1],[1,1],[1,0],[0,0]],A=[],b=[];
  P.forEach(([u,v],i)=>{const[X,Y]=R[i];A.push([X,Y,1,0,0,0,-u*X,-u*Y],[0,0,0,X,Y,1,-v*X,-v*Y]);b.push(u,v)});
  const q=solve(A,b);if(!q)return null;
  let h1=[q[0]/W,q[3]/W,q[6]/W],h2=[q[1]/H,q[4]/H,q[7]/H],t=[q[2],q[5],1];
  // ohnisko: z perspektivy, když je dost výrazná, jinak běžný mobil
  let f=.72;if(Math.abs(q[6]*q[7])>.02){const f2=-(h1[0]*h2[0]+h1[1]*h2[1])/(h1[2]*h2[2]);if(f2>.12&&f2<2.5)f=Math.sqrt(f2)}
  const K=v=>[v[0]/f,v[1]/f,v[2]];h1=K(h1);h2=K(h2);t=K(t);const k=2/(len(h1)+len(h2));h1=mul(h1,k);h2=mul(h2,k);t=mul(t,k);
  h1=mul(h1,1/len(h1));h2=h2.map((v,i)=>v-dot(h1,h2)*h1[i]);h2=mul(h2,1/len(h2));
  // kamera se dívá ve směru +z obrazu, osa Z stěny míří ke kameře
  let h3=cross(h1,h2),C=[-dot(h1,t),-dot(h2,t),-dot(h3,t)];if(C[2]<0){h3=mul(h3,-1);C[2]=-C[2]}
  const ray=(x,y)=>{const p=[(x-w/2)/L/f,(h/2-y)/L/f,1];return[dot(h1,p),dot(h2,p),dot(h3,p)]};
  const na=(x,y,osa,hod)=>{const d=ray(x,y),s=(hod-C[osa])/d[osa];return s>0&&isFinite(s)?C.map((c,i)=>c+s*d[i]):null};
  return{C,f,na}}
// box [x0,y0,x1,y1] v pixelech → skříň v souřadnicích stěny
export function skrin(kam,[x0,y0,x1,y1],W,H){
  const xm=(x0+x1)/2,ym=(y0+y1)/2,w=kam.na(xm,y1,2,0);if(!w)return null;
  let base=0,z,off=0,depth;
  if(w[1]>25){depth=z=35;const p=kam.na(xm,y1,2,z);base=Math.max(20,p?p[1]:w[1])}          // visí na zdi
  else{const p=kam.na(xm,y1,1,0);z=p?Math.max(0,p[2]):0;                                    // stojí na podlaze
    if(z>100){depth=50;off=z-50}else{depth=Math.max(20,Math.min(70,z));z=Math.max(z,20)}}
  z=Math.min(z,kam.C[2]*.8);
  const a=kam.na(x0,ym,2,z),b=kam.na(x1,ym,2,z),t=kam.na(xm,y0,2,z);if(!a||!b||!t)return null;
  const X=Math.max(0,Math.min(W-10,a[0])),w1=Math.max(10,Math.min(W-X,b[0]-a[0])),top=Math.max(base+10,Math.min(H,t[1]));
  return{x:Math.round(X),w:Math.round(w1),d:Math.round(depth),off:Math.round(off),base:Math.round(base),h:Math.round(top-base)}}
// ze souřadnic stěny do půdorysu; při pohledu ze středu místnosti na danou stěnu
export function doPlanu(s,stena,r){
  const side=stena==='l'||stena==='r',o=side?{w:s.d,d:s.w}:{w:s.w,d:s.d};
  o.w=Math.min(o.w,r.w);o.d=Math.min(o.d,r.d);
  if(stena==='t'){o.x=s.x;o.y=s.off}if(stena==='b'){o.x=r.w-s.x-o.w;o.y=r.d-s.off-o.d}
  if(stena==='r'){o.y=s.x;o.x=r.w-s.off-o.w}if(stena==='l'){o.y=r.d-s.x-o.d;o.x=s.off}
  o.x=Math.max(0,Math.min(r.w-o.w,o.x));o.y=Math.max(0,Math.min(r.d-o.d,o.y));return{...o,side}}
