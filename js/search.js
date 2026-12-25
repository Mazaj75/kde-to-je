// Porovnávání slov bez diakritiky, s tolerancí koncovek a překlepů
export const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const STOP=new Set('kde kam mam mame je jsou jsem byl byla bylo na do v ve s se k ke pro od z ze u ten ta to ty moje muj moji nas nase najdi najit hledam hledat a i dal dala dali asi prosim nejaky nejaka nejake co'.split(' '));
export const words=s=>norm(s).split(/[^a-z0-9]+/).filter(w=>w.length>1);
function lev(a,b){let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const n=[i];for(let j=1;j<=b.length;j++)n[j]=Math.min(p[j]+1,n[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=n}return p[b.length]}
function sim(a,b){if(a===b)return 1;const m=Math.min(a.length,b.length);if(m<3)return 0;let k=0;while(k<m&&a[k]===b[k])k++;if(k===m)return .9;if(k>=4&&k>=m-2)return .8;if(m>=4&&lev(a,b)<=(m>=7?2:1))return .7;return m>=4&&(a.includes(b)||b.includes(a))?.6:0}
export const best=(w,ws)=>ws.reduce((m,x)=>Math.max(m,sim(w,x)),0);
