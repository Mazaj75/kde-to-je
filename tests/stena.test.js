import test from 'node:test';import assert from 'node:assert/strict';import{kamera,skrin,doPlanu}from'../js/stena.js';
// napodobený fotoaparát: poloha, náklon, natočení (stupně), ohnisko
function cam(C,pitch,yaw,f,w=1200,h=900){const a=pitch*Math.PI/180,b=yaw*Math.PI/180;
  return(X,Y,Z)=>{let x=X-C[0],y=Y-C[1],z=C[2]-Z;[x,z]=[x*Math.cos(b)-z*Math.sin(b),x*Math.sin(b)+z*Math.cos(b)];[y,z]=[y*Math.cos(a)+z*Math.sin(a),-y*Math.sin(a)+z*Math.cos(a)];const L=Math.max(w,h);return[w/2+f*L*x/z,h/2-f*L*y/z]}}
const W=400,H=260,rohy=p=>[p(0,H,0),p(W,H,0),p(W,0,0),p(0,0,0)];
const box=(p,x,w,d,b,h)=>{const P=[p(x,b,d),p(x+w,b,d),p(x,b+h,d),p(x+w,b+h,d)];return[Math.min(...P.map(q=>q[0])),Math.min(...P.map(q=>q[1])),Math.max(...P.map(q=>q[0])),Math.max(...P.map(q=>q[1]))]};
const blizko=(a,b,t,m)=>assert.ok(Math.abs(a-b)<=t,`${m}: ${a} místo ${b}`);
test('skříň se změří z přímé i šikmé fotky',()=>{
  for(const[C,pi,ya,f]of[[[200,150,380],0,0,.72],[[200,150,380],8,0,.72],[[140,150,360],6,-10,.72],[[260,160,350],7,12,.72]]){
    const p=cam(C,pi,ya,f),k=kamera(rohy(p),W,H,1200,900);assert.ok(k);blizko(k.C[2],C[2],25,'vzdálenost '+pi+' '+ya);
    const s=skrin(k,box(p,60,100,45,0,90),W,H);blizko(s.x,60,12,'x');blizko(s.w,100,14,'šířka');blizko(s.h,90,10,'výška');blizko(s.d,45,12,'hloubka');assert.equal(s.base,0);
    const v=skrin(k,box(p,220,80,35,150,60),W,H);blizko(v.base,150,12,'závěs');blizko(v.w,80,12,'závěs šířka')}});
test('širokoúhlý objektiv nezkazí šířku',()=>{const p=cam([200,150,250],0,0,.45),s=skrin(kamera(rohy(p),W,H,1200,900),box(p,60,100,45,0,90),W,H);blizko(s.w,100,6,'šířka');blizko(s.x,60,6,'x')});
test('překroucené rohy se odmítnou',()=>assert.equal(kamera([[900,0],[0,0],[0,800],[900,800]],W,H,1200,900),null));
test('stěny sedí na půdorys',()=>{const r={w:400,d:300},s={x:20,w:100,d:40,off:0};
  assert.deepEqual(doPlanu(s,'t',r),{w:100,d:40,x:20,y:0,side:false});assert.deepEqual(doPlanu(s,'b',r),{w:100,d:40,x:280,y:260,side:false});
  assert.deepEqual(doPlanu(s,'r',r),{w:40,d:100,y:20,x:360,side:true});assert.deepEqual(doPlanu(s,'l',r),{w:40,d:100,y:180,x:0,side:true})});
