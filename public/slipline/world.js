/* Slipline: the city. One place, the same for everyone. x is east, z is south. Units are metres, streets are at y 0. */
const WORLD=(()=>{
const B=64,HALF=24,sin=Math.sin,cos=Math.cos,hyp=Math.hypot,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=(a,b,c=0)=>{const n=sin(a*127.1+b*311.7+c*74.7+3.3)*43758.5453;return n-Math.floor(n)};
// a line of streets every 64 m. every fourth one is a wide avenue. half widths from the middle to the walls:
const wide=k=>((k%4)+4)%4===0,edge=k=>wide(k)?16:12;
const D={void:-1,old:0,spires:1,lantern:2,gardens:3,harbour:4,park:5,square:6};
const NAMES=['Old Town','The Spires','Lantern Quarter','Hanging Gardens','Harbour','Hollow Park','Old Town'];
const LAND=[ // landmarks: block, size in blocks, where you stand when you've reached it
 {id:'needle',name:'The Needle',i:6,j:-4,w:1,h:1},{id:'clock',name:'Clock Tower',i:-3,j:7,w:1,h:1},{id:'gate',name:'Sun Gate',i:3,j:1,w:1,h:1},{id:'glass',name:'Glasshouse',i:-9,j:0,w:2,h:1},{id:'tree',name:'The Old Tree',i:-7,j:-3,w:1,h:1},
 {id:'pagoda',name:'Lantern Pagoda',i:7,j:11,w:1,h:1},{id:'dome',name:'Observatory',i:-13,j:-12,w:1,h:1},{id:'light',name:'Lighthouse',i:13,j:15,w:1,h:1},{id:'wheel',name:'Great Wheel',i:-5,j:17,w:2,h:1},{id:'twins',name:'The Twins',i:12,j:-10,w:1,h:1}];
const lm=(i,j)=>LAND.find(l=>i>=l.i&&i<l.i+l.w&&j>=l.j&&j<l.j+l.h);
const seeds=[[0,-4,4],[0,6,2],[1,8,-6],[1,13,-9],[2,8,9],[2,3,13],[3,-13,-10],[3,-15,-3],[3,-5,-14],[4,-4,18],[4,13,14],[4,18,3],[0,-13,8],[0,1,-14]];
function district(i,j){
  const x=i+.5,z=j+.5,r=hyp(x,z)+1.6*sin(Math.atan2(z,x)*5+1)+1.1*sin(Math.atan2(z,x)*9);if(r>20.5)return D.void;if(i>=-11&&i<=-5&&j>=-4&&j<=2)return D.park;
  let b=0,bd=1e9;for(const [d,a,c] of seeds){const q=hyp(x-a,(z-c)*1.05)+hash(i,j,1)*1.4;if(q<bd){bd=q;b=d}}return b}
/* ---------- one block ---------- */
const cache=new Map();
function block(i,j){
  const key=(i+99)*1000+j+99;let b=cache.get(key);if(b)return b;const d=district(i,j),x0=i*B+edge(i),x1=(i+1)*B-edge(i+1),z0=j*B+edge(j),z1=(j+1)*B-edge(j+1),h=n=>hash(i,j,n);
  b={i,j,d,x0,x1,z0,z1,boxes:[],cyls:[],trees:[],lm:lm(i,j)||null,s:h(9)};cache.set(key,b);if(d===D.void)return b;
  // k: which wall it wears (0 old, 1 glass and brass, 2 lantern, 3 garden, 4 brick, 5 stone), g: its ground floor has shops
  const box=(a,c,e,f,y0,y1,k,o={})=>{const q={x0:a,x1:c,z0:e,z1:f,y0,y1,k,s:hash(a,e,y0),b,seen:-9,...o};b.boxes.push(q);return q};
  const cyl=(x,z,r,y0,y1,o={})=>{const q={x,z,r,y0,y1,s:hash(x,z,y0),b,seen:-9,...o};b.cyls.push(q);return q};
  if(b.lm){landmark(b,box,cyl,h);return b}
  if(d===D.park){for(let n=0;n<7;n++){const x=x0-8+(x1-x0+16)*h(20+n),z=z0-8+(z1-z0+16)*h(30+n);if(hyp((x+400)/70,(z+45)/50)<1.12)continue;const big=h(40+n)<.42;tree(b,x,z,big?17+h(50+n)*13:8+h(50+n)*6)}return b}
  const W=x1-x0,L=z1-z0,F=4; // everything is built from four-metre bays, so no window is ever cut in half
  const lots=[],nx=Math.round(W/F),nz=Math.round(L/F),cut=(n,q)=>n<=6?[n]:q<.22?[n]:[Math.floor(n/2)-(q>.6&&n>8?1:0)];
  const tower=d===D.spires,sx=cut(nx,tower?h(2)*.75:h(2)),sz=cut(nz,tower?h(3)*.75:h(3));let ax=[[0,sx[0]]],az=[[0,sz[0]]];if(sx[0]<nx)ax.push([sx[0],nx-sx[0]]);if(sz[0]<nz)az.push([sz[0],nz-sz[0]]);let n=0;
  for(const [px,wx] of ax)for(const [pz,wz] of az){n++;const H=m=>hash(i*3+px,j*3+pz,m),X0=x0+px*F,Z0=z0+pz*F,X1=X0+wx*F,Z1=Z0+wz*F,area=wx*wz;
    if(H(1)<(d===D.old?.05:d===D.harbour?.10:.03)){if(d!==D.harbour)tree(b,(X0+X1)/2,(Z0+Z1)/2,9+H(2)*5);continue} // a little square with a tree
    if(d===D.old){const f=5+Math.floor(H(3)*H(4)*11)+(H(5)>.93?6:0);let y=f*F;box(X0,X1,Z0,Z1,0,y,0,{g:1,roof:2});if(area>=20&&H(6)<.62&&wx>4&&wz>4){const y1=y+F*(1+Math.floor(H(7)*3));box(X0+F,X1-F,Z0+F,Z1-F,y,y1,0,{roof:2});}
    }else if(d===D.spires){const near=clamp(1.25-hyp(i-7,j+5)/11,.25,1.1),f=Math.floor(16+near*52*(.45+.55*H(3)));let y=0,a=X0,c=X1,e=Z0,g=Z1;const st=[.42+H(4)*.2,.74+H(5)*.1,1];for(let t=0;t<3;t++){const y1=Math.round(f*st[t])*F;if(y1>y)box(a,c,e,g,y,y1,1,{g:t===0?1:0,roof:4,top:t===2});y=y1;if(c-a>=16){a+=F;c-=F}if(g-e>=16){e+=F;g-=F}}const tip=b.boxes[b.boxes.length-1];if(H(8)<.5)tip.spire=12+H(9)*26;
    }else if(d===D.lantern){let y=0,a=X0,c=X1,e=Z0,g=Z1;const t=2+Math.floor(H(3)*3);for(let q=0;q<t;q++){const y1=y+F*(2+Math.floor(H(10+q)*3));box(a,c,e,g,y,y1,2,{g:q===0?1:0,eave:1,roof:2});y=y1;if(c-a>=16&&H(20+q)<.6){a+=F*(H(21+q)<.5?1:0);c-=F}if(g-e>=16&&H(24+q)<.6){e+=F;g-=F*(H(25+q)<.5?1:0)}}
    }else if(d===D.gardens){let y=0,a=X0,c=X1,e=Z0,g=Z1;const t=3+Math.floor(H(3)*4);for(let q=0;q<t;q++){const y1=y+F*(2+Math.floor(H(10+q)*3));const o=box(a,c,e,g,y,y1,3,{g:q===0?1:0,green:1,roof:3});if(q<t-1||H(30)<.6)o.tree=1;y=y1;if(c-a>=16){if(q%2)a+=F;else c-=F}if(g-e>=16){if(q%2)g-=F;else e+=F}}if(H(31)<.16)b.boxes[b.boxes.length-1].fall=1;
    }else{const f=3+Math.floor(H(3)*5);box(X0,X1,Z0,Z1,0,f*F,4,{g:H(4)<.5?1:0,roof:4,tank:H(5)<.35});if(H(5)<.35){const tx=X0+wx*F*(.3+H(9)*.4),tz=Z0+wz*F*(.3+H(10)*.4);cyl(tx,tz,2.5,f*F+2.4,f*F+7.6,{tank:1})}if(H(6)<.13)b.crane={x:(X0+X1)/2,z:(Z0+Z1)/2,h:f*F,y:f*F+26,len:30,a:H(7)*6.28,w:(H(8)<.5?-1:1)*.12}}}
  // skybridges
  if((d===D.spires&&h(60)<.30||d===D.old&&h(60)<.10||d===D.gardens&&h(60)<.2)&&!lm(i+1,j)){const o=district(i+1,j)===d;if(o){const y=(d===D.spires?28+Math.floor(h(61)*14)*4:16+Math.floor(h(61)*3)*4),z=z0+8+Math.floor(h(62)*4)*4,me=b.boxes.filter(q=>q.x1>x1-.1&&q.z0<=z&&q.z1>=z+6&&q.y1>y+4)[0];if(me){const nb=block(i+1,j).boxes.filter(q=>q.x0<block(i+1,j).x0+.1&&q.z0<=z&&q.z1>=z+6&&q.y1>y+4)[0];if(nb)box(x1,nb.x0,z,z+6,y,y+4,d===D.spires?1:5,{bridge:1,roof:4})}}}
  return b}
function tree(b,x,z,H){const r=H*.36;b.trees.push({x,z,h:H,r,s:hash(x,z,7)});b.cyls.push({x,z,r:H>14?.9:.45,y0:0,y1:H*.55,b,trunk:1,seen:-9});b.cyls.push({x,z,r:r*.82,y0:H*.62,y1:H*.95,b,leaf:1,seen:-9})}
function landmark(b,box,cyl,h){
  const l=b.lm,cx=(l.i+l.w/2)*B,cz=(l.j+l.h/2)*B;l.x=cx;l.z=cz;b.big=1;const sq=(r,y0,y1,k,o)=>box(cx-r,cx+r,cz-r,cz+r,y0,y1,k,o);if(b.i!==l.i||b.j!==l.j){return}
  if(l.id==='needle'){sq(16,0,64,1,{g:1,roof:4});sq(12,64,208,1,{roof:4});sq(8,208,288,1,{roof:4});cyl(cx,cz,13,288,296,{stone:1});sq(4,296,328,1,{roof:4});cyl(cx,cz,1.3,328,388,{stone:1});l.y=388}
  else if(l.id==='clock'){sq(16,0,28,5,{g:1,roof:2});sq(8,28,88,5,{roof:4});sq(9.5,88,104,5,{clock:1,roof:2});sq(6,104,112,5,{roof:2});cyl(cx,cz,1.2,112,138,{stone:1,cone:6.5});l.y=138}
  else if(l.id==='gate'){for(const s of[-1,1])box(cx+s*18-6,cx+s*18+6,cz-8,cz+8,0,72,5,{roof:4});box(cx-24,cx+24,cz-6,cz+6,72,84,5,{roof:4,sun:1});box(cx-12,cx+12,cz-5,cz+5,84,92,5,{roof:4});l.y=92}
  else if(l.id==='glass'){for(let n=0;n<4;n++)cyl(cx,cz,30-n*n*1.9-n*2.2,n*8,n*8+8,{glass:1});cyl(cx,cz,2,32,38,{stone:1});l.y=38}
  else if(l.id==='tree'){cyl(cx,cz,5.2,0,46,{bark:1});for(const [a,r,y,q] of[[0,0,52,19],[1.2,17,38,11],[3.3,18,42,12],[5.1,16,35,10],[2.3,9,60,12]])cyl(cx+cos(a)*r,cz+sin(a)*r,q*.86,y-q*.28,y+q*.30,{leaf:1,big:q});l.y=63.6}
  else if(l.id==='pagoda'){let y=0;for(let n=0;n<8;n++){const r=16-n*1.55,H=n?8:12;sq(r-3.5,y,y+H,2,{eave:3.6,g:n?0:1,roof:2});y+=H}cyl(cx,cz,.7,y,y+16,{stone:1});l.y=y+16}
  else if(l.id==='dome'){sq(18,0,20,5,{g:1,roof:3});for(let n=0;n<4;n++)cyl(cx,cz,14-n*n*1.05,20+n*4,24+n*4,{dome:1});cyl(cx,cz,1,36,46,{stone:1});l.y=46}
  else if(l.id==='light'){cyl(cx,cz,16,0,5,{stone:1});for(let n=0;n<5;n++)cyl(cx,cz,7-n*.75,5+n*13,18+n*13,{lh:n});cyl(cx,cz,6.2,70,72,{stone:1});cyl(cx,cz,2.6,72,79,{lampy:1});cyl(cx,cz,3.4,79,81,{stone:1});l.y=81}
  else if(l.id==='wheel'){l.wheel={x:cx,y:44,z:cz,r:38,w:.07};for(const s of[-1,1])for(const q of[-1,1])box(cx+s*15-1,cx+s*15+1,cz+q*5-1,cz+q*5+1,0,22,5,{});cyl(cx,cz,3,42,47,{stone:1});l.y=47}
  else if(l.id==='twins'){for(const s of[-1,1]){box(cx+s*11-6,cx+s*11+6,cz-8,cz+8,0,180,1,{g:1,roof:4});box(cx+s*11-4,cx+s*11+4,cz-6,cz+6,180,220+s*12,1,{roof:4,spire:22})}box(cx-5,cx+5,cz-4,cz+4,120,128,1,{bridge:1,roof:4});l.y=232}}
LAND.forEach(l=>block(l.i,l.j));
/* ---------- lost letters: 80 of them, always in the same places ---------- */
const letters=[];(()=>{let n=0;for(let k=0;letters.length<80&&k<3000;k++){const i=Math.floor(hash(k,1,71)*42)-21,j=Math.floor(hash(k,2,72)*42)-21,b=block(i,j);if(b.d===D.void||b.lm||b.got)continue;const t=hash(k,3,73);let x,y,z;const q=b.boxes.filter(q=>!q.bridge);
    if(t<.42&&q.length){const o=q.reduce((a,c)=>c.y1>a.y1?c:a);x=(o.x0+o.x1)/2;z=(o.z0+o.z1)/2;y=o.y1+1.5+(o.spire||0)} // on a roof
    else if(t<.62){x=i*B;z=b.z0+20;y=24+hash(k,4)*36} // over a street
    else if(t<.74&&b.boxes.some(q=>q.bridge)){const o=b.boxes.find(q=>q.bridge);x=(o.x0+o.x1)/2;z=(o.z0+o.z1)/2;y=o.y0-3} // under a bridge
    else if(t<.86&&b.trees.length){const o=b.trees[0];x=o.x;z=o.z;y=o.h+2.2}else{x=i*B;z=j*B;y=2}
    if(letters.some(l=>hyp(l.x-x,l.z-z)<95))continue;b.got=1;letters.push({id:letters.length,x,y,z})}})();
/* ---------- streets for the traffic ---------- */
const lines=[];for(let k=-20;k<=20;k++)for(const ax of[0,1]){let a=null;for(let m=-22;m<=22;m++){const ok=ax?district(m,k)>=0&&district(m,k-1)>=0:district(k,m)>=0&&district(k-1,m)>=0;const park=ax?district(m,k)===5&&district(m,k-1)===5:district(k,m)===5&&district(k-1,m)===5;if(ok&&!park){if(a===null)a=m}else if(a!==null){if(m-a>2)lines.push({k,ax,a,b:m,wide:wide(k)});a=null}}if(a!==null)lines.push({k,ax,a,b:22,wide:wide(k)})}
return{B,HALF,D,NAMES,LAND,letters,lines,block,district,hash,wide,edge,lm,clamp}})();
if(typeof module!=='undefined')module.exports=WORLD;
