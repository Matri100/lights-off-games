/* The station: a new maze every game. Tiles are 4 m. 0 rock, 1 passage, 2 tunnel, 3 platform hall, 4 track bed. */
const MAZE=(()=>{
const TS=4,W=19,H=23,HALL={i0:5,i1:13,j0:19,j1:20},D=[[0,-1],[1,0],[0,1],[-1,0]]; // north, east, south, west
const at=(i,j)=>[(i+.5)*TS,(j+.5)*TS],key=(i,j)=>j*W+i;
function make(R=Math.random){
  const g=new Uint8Array(W*H),G=(i,j)=>i<0||j<0||i>=W||j>=H?0:g[key(i,j)],pick=a=>a[R()*a.length|0];
  // carve
  const seen=new Set(),st=[[9,17]];seen.add(key(9,17));g[key(9,17)]=1;
  while(st.length){const [i,j]=st[st.length-1],o=D.filter(([a,b])=>{const x=i+a*2,y=j+b*2;return x>=1&&x<=17&&y>=1&&y<=17&&!seen.has(key(x,y))});
    if(!o.length){st.pop();continue}const [a,b]=pick(o);g[key(i+a,j+b)]=g[key(i+a*2,j+b*2)]=1;seen.add(key(i+a*2,j+b*2));st.push([i+a*2,j+b*2])}
  const deg=(i,j)=>D.filter(([a,b])=>G(i+a,j+b)&&G(i+a,j+b)!==4).length;
  // open most dead ends and add loops, so there is nearly always a way round
  for(let j=1;j<=17;j+=2)for(let i=1;i<=17;i+=2){const c=D.filter(([a,b])=>{const x=i+a*2,y=j+b*2;return x>=1&&x<=17&&y>=1&&y<=17&&!G(i+a,j+b)});
    if(c.length&&(deg(i,j)===1&&R()<.92||R()<.09)){const [a,b]=pick(c);g[key(i+a,j+b)]=1}}
  // some of it is passages, some of it is running tunnel
  const ring=[];for(let i=3;i<=15;i++)ring.push([i,5],[i,13]);for(let j=6;j<13;j++)ring.push([3,j],[9,j],[15,j]);const isRing=new Set(ring.map(c=>key(...c)));for(const c of ring)g[key(...c)]=1;
  const seeds=[];for(let k=0;k<7;k++)seeds.push([1+R()*16,1+R()*16,k<3?2:1]);
  for(let j=0;j<18;j++)for(let i=0;i<W;i++)if(g[key(i,j)]){let b=1e9,t=1;for(const s of seeds){const d=(s[0]-i)**2+(s[1]-j)**2;if(d<b){b=d;t=s[2]}}g[key(i,j)]=isRing.has(key(i,j))?2:1}
  for(let j=HALL.j0;j<=HALL.j1;j++)for(let i=HALL.i0;i<=HALL.i1;i++)g[key(i,j)]=3;
  for(let i=1;i<W-1;i++)g[key(i,21)]=4;
  for(const i of[5,9,13]){g[key(i,18)]=1;g[key(i,17)]=1}
  const ex=pick([3,5,7,11,13,15]);g[key(ex,0)]=1;g[key(ex,1)]=1;
  const open=(i,j)=>{const t=G(i,j);return t>0&&t<4};
  const field=(i,j)=>{const d=new Int16Array(W*H).fill(-1),q=Array.isArray(i)?i.slice():[[i,j]];for(const c of q)d[key(...c)]=0;for(let n=0;n<q.length;n++){const [x,y]=q[n];for(const [a,b] of D)if(open(x+a,y+b)&&d[key(x+a,y+b)]<0){d[key(x+a,y+b)]=d[key(x,y)]+1;q.push([x+a,y+b])}}return d};
  // three fuse boxes, far from the platform, the exit and each other
  const cells=[];for(let j=1;j<=17;j+=2)for(let i=1;i<=17;i+=2){const n=deg(i,j);if((n===2||n===3)&&j<16&&!isRing.has(key(i,j))&&!(i===ex&&j===1))cells.push([i,j])}
  const fs=[field(9,19),field(ex,0)],fuses=[];
  for(let k=0;k<3;k++){const c=cells.map(c=>[c,Math.min(...fs.map((f,n)=>f[key(...c)]*(n<2?1.25:1)))+R()*5]).sort((a,b)=>b[1]-a[1])[0][0],w=pick(D.map((d,n)=>n).filter(n=>!G(c[0]+D[n][0],c[1]+D[n][1])));
    if(w===undefined)return make(R);const [x,z]=at(...c),f=field(...c);fuses.push({i:c[0],j:c[1],w,x:x+D[w][0]*(TS/2-.12),z:z+D[w][1]*(TS/2-.12),nx:-D[w][0],nz:-D[w][1],on:false,work:0,field:f});fs.push(f)}
  const track=field(ring);const exit={i:ex,j:0,x:at(ex,0)[0],z:0,field:fs[1]};
  // a sign on every way in to every junction
  const next=(f,i,j)=>{for(let n=0;n<4;n++){const x=i+D[n][0],y=j+D[n][1];if(open(x,y)&&f[key(x,y)]===f[key(i,j)]-1)return n}return -1},signs=[];
  for(let j=1;j<=17;j++)for(let i=0;i<W;i++){if(!open(i,j)||deg(i,j)<3)continue;for(let h=0;h<4;h++){const a=i-D[h][0],b=j-D[h][1];if(!open(a,b))continue;const [x,z]=at(i,j);
    signs.push({i,j,h,x:x-D[h][0]*TS*.42,z:z-D[h][1]*TS*.42,to:[...fuses.map(f=>next(f.field,i,j)),next(track,i,j)].map(n=>n<0?-1:(n-h+4)%4)})}}
  for(const i of[5,9,13]){const [x]=at(i,18);signs.push({i,j:18,h:0,x,z:19*TS-.3,to:[...fuses.map(f=>f.field),track].map(f=>{const o=[5,9,13].sort((a,b)=>f[key(a,18)]-f[key(b,18)])[0];return o===i?0:o>i?1:3})})}
  return{ring,isRing,track,g,G,open,deg,fuses,exit,signs,field,next};
}
return{TS,W,H,HALL,D,at,key,make};
})();
