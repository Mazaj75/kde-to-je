// Najde v čelní fotce skříně vodorovné hrany mezi šuplíky. Vrací podíly výšky 0–1.
// g = odstíny šedi po řádcích, w × h
export function hrany(g,w,h){
  const a=Math.floor(w*.25),b=Math.ceil(w*.75),R=new Float32Array(h);
  for(let y=2;y<h-2;y++){const v=[];for(let x=a;x<b;x++){const i=y*w+x;v.push(Math.max(Math.abs(g[i+w]-g[i-w]),Math.abs(g[i]-(g[i-2*w]+g[i+2*w])/2)))}
    v.sort((p,q)=>p-q);R[y]=v[Math.floor(v.length*.35)]}       // hrana musí jít přes většinu šířky
  const s=[...R].sort((p,q)=>p-q),med=s[h>>1],top=s[Math.floor(h*.98)],min=Math.max(med*2.2,top*.35,4),gap=h*.06,out=[];
  for(const y of[...R.keys()].filter(y=>R[y]>=min).sort((p,q)=>R[q]-R[p])){if(out.every(o=>Math.abs(o-y)>=gap))out.push(y);if(out.length>=11)break}
  return out.sort((p,q)=>p-q).map(y=>y/h)}
