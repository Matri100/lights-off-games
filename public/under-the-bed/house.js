/* The house: rooms, walls, doors, furniture, hiding places. x runs east, z runs south, metres. */
const HOUSE=(()=>{
const HGT=2.7,X=18,Z=14,YARD=29;
const rooms={
 sam:{n:"Sam's room",r:[0,0,5,4.5]},bath:{n:'bathroom',r:[5,0,8,4.5]},mine:{n:'your room',r:[8,0,13,4.5]},parents:{n:"parents' room",r:[13,0,18,4.5]},
 hall:{n:'hall',r:[0,4.5,18,6.3]},living:{n:'living room',r:[0,6.3,8,14]},kitchen:{n:'kitchen',r:[8,6.3,13,10.2]},dining:{n:'dining room',r:[8,10.2,13,14]},
 study:{n:'study',r:[13,6.3,18,10.1]},entry:{n:'front hall',r:[13,10.1,18,14]}
};
const roomAt=(x,z)=>{for(const k in rooms){const r=rooms[k].r;if(x>=r[0]&&x<r[2]&&z>=r[1]&&z<r[3])return k}return z>=Z?'yard':null};
// [axis, constant, from, to, openings[ [centre, kind] ]]  kind: door | arch | front
const walls=[
 ['h',0,0,X,[]],['h',Z,0,X,[[8.8,'exit'],[15.5,'exit']]],['v',0,0,Z,[[7.6,'exit']]],['v',X,0,Z,[[9.4,'exit']]],
 ['h',4.5,0,X,[[3.9,'door'],[6.5,'door'],[10.5,'door'],[15.2,'door']]],
 ['h',6.3,0,X,[[2.2,'door'],[6.4,'arch'],[10.7,'door'],[15.5,'door']]],
 ['h',10.2,8,13,[[10.5,'arch']]],['h',10.1,13,X,[[16.6,'door']]],
 ['v',5,0,4.5,[]],['v',8,0,4.5,[[1.5,'door']]],['v',13,0,4.5,[[3.5,'door']]],
 ['v',8,6.3,Z,[[12,'arch']]],['v',13,6.3,Z,[[12,'arch']]]
];
const solids=[],doors=[],boxes=[],finds=[],spots=[],windows=[];
const B=(m,x0,y0,z0,x1,y1,z1)=>boxes.push([m,x0,y0,z0,x1,y1,z1]);
const solid=(x0,z0,x1,z1,top)=>solids.push({x0,z0,x1,z1,top});
const T=.08;
for(const [ax,c,a,b,ops] of walls){
  let p=a;const put=(s,e,y0,y1)=>{if(e-s<.01)return;if(ax==='h')B('wall',s,y0,c-T,e,y1,c+T);else B('wall',c-T,y0,s,c+T,y1,e);
    if(y0===0){if(ax==='h')solid(s,c-T,e,c+T,HGT);else solid(c-T,s,c+T,e,HGT);
      for(const q of[-1,1]){if(ax==='h')B('trim',s,0,c+q*(T+.012)-.012,e,.13,c+q*(T+.012)+.012);else B('trim',c+q*(T+.012)-.012,0,s,c+q*(T+.012)+.012,.13,e)}}};
  for(const [m,kind] of ops){const w=kind==='arch'?.72:.5;put(p,m-w,0,HGT);put(m-w,m+w,2.1,HGT);p=m+w;
    for(const q of[-1,1]){const e=m+q*(w+.035);if(ax==='h')B('trim',e-.045,0,c-T-.03,e+.045,2.16,c+T+.03);else B('trim',c-T-.03,0,e-.045,c+T+.03,2.16,e+.045)}
    if(ax==='h')B('trim',m-w-.08,2.1,c-T-.03,m+w+.08,2.19,c+T+.03);else B('trim',c-T-.03,2.1,m-w-.08,c+T+.03,2.19,m+w+.08);
    if(kind!=='arch')doors.push({ax,x:ax==='h'?m:c,z:ax==='h'?c:m,kind,open:0,want:0})}
  put(p,b,0,HGT);
}
B('floor',0,-.1,0,X,0,Z);B('ceil',0,HGT,0,X,HGT+.1,Z);
// outside skin
B('clad',-.2,0,-.2,X+.2,3,-.09);B('clad',-.2,0,-.2,-.09,3,7);B('clad',-.2,0,8.2,-.09,3,Z+.2);B('clad',-.2,2.2,7,-.09,3,8.2);
B('clad',X+.09,0,-.2,X+.2,3,8.8);B('clad',X+.09,0,10,X+.2,3,Z+.2);B('clad',X+.09,2.2,8.8,X+.2,3,10);
B('clad',-.2,0,Z+.09,8.2,3,Z+.2);B('clad',9.4,0,Z+.09,14.9,3,Z+.2);B('clad',16.1,0,Z+.09,X+.2,3,Z+.2);B('clad',8.2,2.2,Z+.09,9.4,3,Z+.2);B('clad',14.9,2.2,Z+.09,16.1,3,Z+.2);
B('roof',-.7,3,-.7,X+.7,3.25,Z+1.8);B('dark',13.6,0,Z+1.6,13.75,3,Z+1.75);B('dark',17.2,0,Z+1.6,17.35,3,Z+1.75);B('dark',13.5,-.08,Z+.2,17.5,.02,Z+1.9);
// furniture helpers. (cx,cz) centre, w along x, d along z
const F=(m,cx,cz,w,d,y0,y1)=>B(m,cx-w/2,y0,cz-d/2,cx+w/2,y1,cz+d/2);
const block=(cx,cz,w,d,top)=>solid(cx-w/2,cz-d/2,cx+w/2,cz+d/2,top);
const legs=(m,cx,cz,w,d,h,t=.06)=>{for(const i of[-1,1])for(const j of[-1,1])F(m,cx+i*(w/2-t),cz+j*(d/2-t),t,t,0,h)};
// a searchable place: n = the way its front faces
const find=(room,name,cx,cz,w,d,y0,y1,nx,nz)=>finds.push({room,name,x:cx+nx*w/2,z:cz+nz*d/2,y:(y0+y1)/2,nx,nz,w:nx?d*.84:w*.84,h:Math.min(.24,y1-y0-.06),slide:0,done:0,item:null});
const cabinet=(room,name,cx,cz,w,d,h,nx,nz,m='wood')=>{F(m,cx,cz,w,d,.04,h-.04);F('dark',cx,cz,w+.04,d+.04,h-.04,h);block(cx,cz,w,d,h);find(room,name,cx,cz,w,d,h*.5,h-.05,nx,nz)};
const desk=(room,name,cx,cz,w,d,nx,nz)=>{F('wood',cx,cz,w,d,.72,.77);legs('dark',cx,cz,w,d,.72);F('wood',cx,cz,w*.92,d*.92,.52,.72);block(cx,cz,w,d,.77);find(room,name,cx,cz,w,d,.52,.72,nx,nz)};
const bed=(cx,cz,w,d,cloth)=>{legs('dark',cx,cz,w,d,.42,.09);F('dark',cx,cz,w,d,.42,.52);F('sheet',cx,cz,w-.08,d-.08,.52,.68);F(cloth,cx,cz+d*.16,w-.02,d*.66,.56,.72);F('sheet',cx,cz-d/2+.32,w*.72,.38,.68,.8);F('dark',cx,cz-d/2-.0,w,.07,.42,1.15);F('dark',cx,cz+d/2,w,.06,.42,.78);block(cx,cz,w,d,.72)};
const wardrobe=(cx,cz,w,d,nx,nz)=>{F('wood',cx,cz,w,d,.05,2.1);F('dark',cx,cz,w+.05,d+.05,2.1,2.17);block(cx,cz,w,d,2.1);
  const fx=cx+nx*(w/2+.012),fz=cz+nz*(d/2+.012),L=nx?d:w;for(const s of[-1,1]){const o=s*L*.245;nx?F('dark',fx,cz+o,.025,L*.45,.14,2.02):F('dark',cx+o,fz,L*.45,.025,.14,2.02);nx?F('brass',fx+nx*.03,cz+s*.05,.03,.03,1,1.16):F('brass',cx+s*.05,fz+nz*.03,.03,.03,1,1.16)}};
const chair=(cx,cz,s)=>{F('dark',cx,cz,.42,.42,.43,.48);legs('dark',cx,cz,.42,.42,.43,.04);F('dark',cx,cz+s*.19,.42,.04,.48,1);block(cx,cz,.36,.36,.5)};
const shelf=(cx,cz,w,d,nx,nz,seed)=>{F('dark',cx-(nx?nx*d*0:0),cz,w,d,0,.08);const L=nx?d:w;for(let i=0;i<=5;i++)F('wood',cx,cz,w,d,.05+i*.4,.09+i*.4);for(const s of[-1,1])nx?F('wood',cx,cz+s*(d/2-.02),w,.04,0,2.09):F('wood',cx+s*(w/2-.02),cz,.04,d,0,2.09);
  nx?F('dark',cx-nx*(w/2-.01),cz,.02,d,0,2.09):F('dark',cx,cz-nz*(d/2-.01),w,.02,0,2.09);
  let r=seed;const R=()=>(r=(r*16807)%2147483647)/2147483647;for(let i=0;i<5;i++){let p=-L/2+.06;while(p<L/2-.12){const t=.03+R()*.045,h=.2+R()*.12;if(R()<.86){const m='book'+(R()*4|0),q=p+t/2;nx?F(m,cx+nx*.02,cz+q,w*.7,t*.92,.09+i*.4,.09+i*.4+h):F(m,cx+q,cz+nz*.02,t*.92,d*.7,.09+i*.4,.09+i*.4+h)}p+=t}}block(cx,cz,w,d,2.09)};
const spot=(room,name,type,x,z,y,yaw,ex,ez)=>spots.push({room,name,type,x,z,y,yaw,ex,ez});
const rug=(m,cx,cz,w,d)=>{F(m,cx,cz,w,d,0,.012);F('sheet',cx,cz,w-.24,d-.24,0,.014);F(m,cx,cz,w-.32,d-.32,0,.016)};
const N=0,S=Math.PI,EA=-Math.PI/2,WE=Math.PI/2; // yaw facing north, south, east, west

/* Sam's room */
bed(1,1.35,1.3,2.3,'blue');rug('red',2.9,2.2,1.7,1.5);desk('sam','desk drawer',4.55,1.3,.7,1.2,-1,0);cabinet('sam','toy box',3,.42,1.1,.55,.55,0,1,'red');
F('book1',4.6,1.1,.2,.28,.77,.8);F('book3',3.3,.45,.18,.18,.55,.73);F('book0',2.75,.45,.2,.2,.55,.75);
/* bathroom */
F('white',5.5,1.25,.82,1.9,0,.55);block(5.5,1.25,.82,1.9,.56);F('sheet',5.93,1.6,.03,1.2,.3,2.05);F('brass',5.93,1.25,.03,1.9,2.05,2.08);spot('bath','behind the shower curtain','curtain',5.55,1.3,1.4,EA,6.4,1.6);
F('white',6.85,.32,.42,.24,.4,.85);F('white',6.85,.6,.4,.5,0,.42);block(6.85,.45,.42,.7,.8);cabinet('bath','bathroom cabinet',7.62,3.3,.5,.85,.85,-1,0,'white');F('glass',7.9,3.3,.02,.7,1.2,1.9);
/* your room */
bed(11.7,1.35,1.3,2.3,'green');spot('mine','under your bed','bed',11.55,1.6,.26,WE,10.75,1.9);wardrobe(9.6,.42,1.1,.6,0,1);spot('mine','in the wardrobe','closet',9.6,.45,1.45,S,9.6,1.15);desk('mine','desk drawer',8.5,3.35,.7,1.3,1,0);rug('green',10.2,2.7,1.5,1.2);
F('dark',8.4,3.35,.06,.5,.8,1.15);
/* parents */
bed(16.6,1.35,1.9,2.3,'red');spot('parents','under the big bed','bed',16.1,1.7,.26,WE,15.25,2.1);wardrobe(13.9,.42,1.4,.6,0,1);spot('parents','in the wardrobe','closet',13.9,.45,1.45,S,13.9,1.15);cabinet('parents','dresser',17.65,3.45,.5,1.3,.95,-1,0);cabinet('parents','nightstand',15.2,.36,.5,.45,.55,0,1);
/* hall */
cabinet('hall','hall table',.38,5.4,.45,1,.8,1,0);F('dark',17.65,5.4,.4,.5,0,2.1);F('white',17.44,5.4,.02,.32,1.5,1.82);block(17.65,5.4,.4,.5,2.1);F('red',9,5.4,13,.9,0,.012);
/* living room */
F('stone',.42,10,.7,2,0,1.25);F('stone',.35,10,.55,1.4,1.25,HGT);F('dark',.72,10,.14,1.1,.12,.85);F('wood',.5,10,.9,2.2,1.25,1.33);block(.42,10,.7,2,HGT);
F('green',4,10,.95,2.3,.1,.42);F('green',4.38,10,.22,2.3,.42,.88);for(const s of[-1,1])F('green',4,10+s*1.08,.95,.2,.42,.62);block(4,10,.95,2.3,.88);
F('wood',2.4,10,.65,1.2,.4,.45);legs('dark',2.4,10,.65,1.2,.4);block(2.4,10,.65,1.2,.45);rug('red',2.6,10,2.4,2.8);
shelf(2,13.72,2.2,.36,0,-1,77);cabinet('living','TV cabinet',5.3,13.65,1.7,.5,.6,0,-1);F('black',5.3,13.68,1.2,.07,.68,1.36);F('black',5.3,13.68,.3,.2,.6,.68);cabinet('living','sideboard',7.65,9.1,.5,1.7,.9,-1,0);
F('green',.75,12.7,.8,.8,.1,.42);F('green',.45,12.7,.2,.8,.42,.95);block(.75,12.7,.8,.8,.9);
/* kitchen */
F('white',8.42,8.25,.62,3.4,.08,.86);F('stone',8.43,8.25,.66,3.44,.86,.91);F('white',8.27,8.25,.34,3.4,1.5,2.2);block(8.42,8.25,.64,3.42,.91);find('kitchen','kitchen drawer',8.42,7.3,.62,.8,.5,.84,1,0);find('kitchen','cupboard under the sink',8.42,9.2,.62,.9,.3,.7,1,0);
F('white',12.58,6.85,.7,.75,.04,1.85);F('brass',12.21,6.62,.03,.03,.9,1.4);block(12.58,6.85,.7,.75,1.85);F('white',12.62,7.65,.62,.62,0,.9);F('black',12.62,7.65,.56,.56,.9,.915);block(12.62,7.65,.62,.62,.91);
wardrobe(12.6,9.4,.65,1.1,-1,0);spot('kitchen','in the pantry','closet',12.6,9.4,1.45,WE,11.85,9.4);
/* dining */
F('wood',10.5,12.1,2,1,.72,.77);legs('dark',10.5,12.1,2,1,.72,.08);block(10.5,12.1,2,1,.77);for(const x of[9.95,11.05]){chair(x,11.35,-1);chair(x,12.85,1)}
F('wood',10.5,13.72,1.5,.38,0,1.95);F('glass',10.5,13.52,1.3,.02,1,1.85);block(10.5,13.72,1.5,.38,1.95);find('dining','china cabinet',10.5,13.72,1.5,.38,.55,.85,0,-1);
/* study */
desk('study','writing desk',13.55,7.9,.8,1.6,1,0);shelf(17.75,7.85,.34,1.5,-1,0,31);cabinet('study','filing cabinet',17.6,6.75,.6,.5,1.15,-1,0,'stone');wardrobe(13.95,9.72,1.2,.55,0,-1);spot('study','in the closet','closet',13.95,9.7,1.45,N,13.95,9);rug('blue',15.4,8.2,1.8,1.6);
/* front hall */
cabinet('entry','shoe cabinet',17.68,12.1,.45,1.3,.85,-1,0);cabinet('entry','storage bench',13.95,13.65,1.4,.45,.5,0,-1);rug('red',15.5,12.6,1.6,1.8);

// pictures and windows: [x,z,facing nx,nz,w,h,y]
windows.push([3,.09,0,1,1.3,1.2,1.55],[.09,3.2,1,0,1.1,1.2,1.5],[10.65,.09,0,1,.9,1.2,1.6],[17.91,2.9,-1,0,1,1.2,1.6],[.09,12,1,0,1.1,1.4,1.55],[7,13.91,0,-1,1.1,1.3,1.6],[11.9,13.91,0,-1,1,1.3,1.6],[17.91,11,-1,0,.9,1.3,1.6],[.09,5.4,1,0,.8,1.1,1.75]);
const pictures=[[6,4.59,0,1,.5,.65],[8.6,4.59,0,1,.7,.5],[12.6,6.21,0,-1,.5,.6],[4.2,6.21,0,-1,.8,.55],[4.91,2.7,-1,0,.6,.45],[4.91,3.4,-1,0,.4,.5],[7.91,10.6,-1,0,.7,.9],[14.2,10.19,0,1,.6,.7],[13.09,8,1,0,.7,.5]];

solid(14.5,23.4,16.5,27.6,1.4); // the car
/* ---- movement grid for the monster ---- */
const C=.2,OX=-5,GW=Math.round(28/C),GH=Math.round(YARD/C),grid=new Uint8Array(GW*GH);
for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const x=OX+(i+.5)*C,z=(j+.5)*C;let b=x<OX+.4||x>22.6||z<.3||z>YARD-.4;
  for(const s of solids)if(x>s.x0-.23&&x<s.x1+.23&&z>s.z0-.23&&z<s.z1+.23){b=true;break}grid[j*GW+i]=b?1:0}
const exits=doors.filter(d=>d.kind==='exit');[['dining room door',0,1],['front door',0,1],['living room door',-1,0],['study door',1,0]].forEach(([n,nx,nz],i)=>Object.assign(exits[i],{name:n,nx,nz,ix:exits[i].x-nx*.62,iz:exits[i].z-nz*.62}));
const outside=(x,z)=>x<.05||x>X-.05||z>Z-.05;
const cell=(x,z)=>{let i=Math.min(GW-1,Math.max(0,(x-OX)/C|0)),j=Math.min(GH-1,Math.max(0,z/C|0));if(!grid[j*GW+i])return j*GW+i;
  for(let r=1;r<12;r++){let best=-1,bd=1e9;for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){const u=i+a,v=j+b;if(u<0||v<0||u>=GW||v>=GH||grid[v*GW+u])continue;const d=(OX+(u+.5)*C-x)**2+((v+.5)*C-z)**2;if(d<bd&&los2(x,z,OX+(u+.5)*C,(v+.5)*C)){bd=d;best=v*GW+u}}if(best>=0)return best}return j*GW+i};
const los2=(x,z,x2,z2)=>{for(const s of solids)if(s.top>=HGT&&hits(x,z,x2,z2,s))return false;return true};
function hits(x,z,x2,z2,s){let t0=0,t1=1;const dx=x2-x,dz=z2-z;for(const [p,d,a,b] of[[x,dx,s.x0,s.x1],[z,dz,s.z0,s.z1]]){if(Math.abs(d)<1e-9){if(p<a||p>b)return false}else{let u=(a-p)/d,v=(b-p)/d;if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1)return false}}return true}
const came=new Int32Array(GW*GH),cost=new Float32Array(GW*GH);
function path(x,z,x2,z2){
  const s=cell(x,z),g=cell(x2,z2);came.fill(-1);cost.fill(1e9);const heap=[[0,s]];cost[s]=0;came[s]=s;const gi=g%GW,gj=g/GW|0;
  const up=n=>{let i=heap.push(n)-1;while(i){const p=i-1>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}};
  const pop=()=>{const t=heap[0],e=heap.pop();if(heap.length){heap[0]=e;let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=heap[i][0])break;[heap[c],heap[i]]=[heap[i],heap[c]];i=c}}return t};
  while(heap.length){const c=pop()[1];if(c===g)break;const i=c%GW,j=c/GW|0;
    for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){if(!a&&!b)continue;const u=i+a,v=j+b;if(u<0||v<0||u>=GW||v>=GH)continue;const n=v*GW+u;if(grid[n]||(a&&b&&(grid[j*GW+u]||grid[v*GW+i])))continue;
      const wx=OX+(u+.5)*C,wz=(v+.5)*C;if(outside(wx,wz)&&!exits.some(d=>d.want&&(outside(OX+(i+.5)*C,(j+.5)*C)||Math.abs(d.x-wx)<.45&&Math.abs(d.z-wz)<.45)))continue;const k=cost[c]+(a&&b?1.414:1);if(k<cost[n]-1e-4){cost[n]=k;came[n]=c;up([k+Math.hypot(u-gi,v-gj),n])}}}
  if(came[g]<0)return null;const out=[];let c=g;while(c!==s){out.push([OX+(c%GW+.5)*C,((c/GW|0)+.5)*C]);c=came[c]}out.reverse();out.len=cost[g]*C;return out;
}
const clear=(x,z,x2,z2)=>{const n=Math.ceil(Math.hypot(x2-x,z2-z)/.1);for(let k=1;k<=n;k++){const a=x+(x2-x)*k/n,b=z+(z2-z)*k/n;if(grid[(b/C|0)*GW+((a-OX)/C|0)])return false}return true};
// can someone standing at eye height see from a to b? low = the target is crouched, so tables and beds hide them
function sees(x,z,x2,z2,low){for(const s of solids)if(s.top>(low?.68:1.3)&&hits(x,z,x2,z2,s))return false;
  for(const d of doors)if(d.open<.5&&hits(x,z,x2,z2,d.ax==='h'?{x0:d.x-.5,x1:d.x+.5,z0:d.z-.04,z1:d.z+.04}:{x0:d.x-.04,x1:d.x+.04,z0:d.z-.5,z1:d.z+.5}))return false;return true}
return{HGT,X,Z,YARD,rooms,roomAt,solids,doors,boxes,finds,spots,windows,pictures,path,clear,sees,cell,grid,GW,C,OX,exits,outside};
})();
