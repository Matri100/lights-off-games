/* Slipline: how you move. There is no way to lose. No pictures or sound in here. Forward is where you look. */
const SIM=(()=>{
const W=typeof WORLD!=='undefined'?WORLD:require('./world.js');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,sin=Math.sin,cos=Math.cos,hyp=Math.hypot,ease=(r,dt)=>1-Math.exp(-r*dt);
const T={g:26,line:88,zip:115},LAKE=[-400,-45,70,50];
const lake=(x,z)=>hyp((x-LAKE[0])/LAKE[2],(z-LAKE[1])/LAKE[3])<1;
/* traffic: every car moves one block on green and waits before the next crossing */
const CYC=12;function cars(t,x,z,R,f){for(const L of W.lines){const c=L.ax?z:x,u=L.ax?x:z,m=L.k*64;if(Math.abs(c-m)>R+12)continue;const len=L.b-L.a,ph=t/CYC+(L.ax?.5:0),q=clamp((ph%1)/.42,0,1),F=Math.floor(ph)+q*q*(3-2*q),v=q>0&&q<1?6*q*(1-q)*64/(CYC*.42):0;
    for(let lane=0;lane<(L.wide?4:2);lane++){const dir=lane%2?1:-1,off=(lane<2?(L.wide?3.6:3.4):7.6)*dir;for(let n=0;n<len;n++){if(W.hash(L.k*7+lane,n,L.ax+40)>(L.wide?.62:.42))continue;const s=(((n+F)%len)+len)%len,p=dir>0?L.a*64+s*64+40:L.b*64-s*64-40;if(Math.abs(p-u)>R)continue;const id=L.k*4000+lane*400+n*2+L.ax,along=L.ax?p:m-off,acr=L.ax?m+off:p;f(along,acr,L.ax?dir:0,L.ax?0:dir,v,id)}}}}
function make(){
  const p={x:32+8,y:49,z:-13*0,vx:0,vy:0,vz:0,yaw:0,pitch:-.05,on:'air',base:null,line:null,wall:null,zip:null,perch:false,air:0,hop:1,dash:1,flip:null,buf:0,cd:0,side:1,lean:0,run:0,roll:0,slam:0,still:0,lift:0,wish:0,vault:0};
  const S={p,t:0,W,near:[],col:[],out:[],flow:0,chain:0,recent:[],best:0,bank:0,letters:new Set(),marks:new Set(),areas:new Set(),d:0,slow:1,hit:0,dist:0,top:0,swings:0,flips:0,stats:{},in:{f:0,r:0,hold:false,dive:false,jump:false},ships:[],area:0};
  const emit=(k,v)=>S.out.push([k,v]);S.cars=(x,z,R,f)=>cars(S.t,x,z,R,f);S.lake=lake;
  /* ---------- what's around you ---------- */
  let ci=1e9,cj=1e9;function around(){const i=Math.floor(p.x/64),j=Math.floor(p.z/64);if(i===ci&&j===cj)return;ci=S.i=i;cj=S.j=j;S.near=[];for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)S.near.push(W.block(i+a,j+b));S.col=S.near.filter(b=>Math.abs(b.i-i)<2&&Math.abs(b.j-j)<2);const d=W.district(i,j);if(d>=0&&d!==S.area||!S.areas.size){S.area=d;const nw=!S.areas.has(d);S.areas.add(d);emit('area',{d,nw})}}
  const arm=(b,k)=>{const q=b.crane,a=q.a+q.w*S.t;return[q.x+sin(a)*q.len*k,q.y,q.z+cos(a)*q.len*k]};S.arm=arm;
  // two airships drift around the city. you can ride them
  for(let n=0;n<2;n++){const s={n,x:0,z:0,y:n?150:122,a:0,vx:0,vz:0,c:[]};for(let k=-2;k<=2;k++)s.c.push({x:0,z:0,r:7.6-Math.abs(k)*1.5,y0:s.y-12+Math.abs(k)*1.5,y1:s.y-Math.abs(k)*1.1,ship:s,seen:-9,b:null});S.ships.push(s)}
  function ships(dt){for(const s of S.ships){const w=s.n?-.0072:.0088,a=S.t*w+s.n*2.1,rx=s.n?620:470,rz=s.n?700:520,ox=s.x,oz=s.z;s.x=cos(a)*rx+(s.n?60:120);s.z=sin(a)*rz+(s.n?0:180);if(S.t>dt*1.5){s.vx=(s.x-ox)/dt;s.vz=(s.z-oz)/dt}s.a=Math.atan2(-sin(a)*rx*w,cos(a)*rz*w);s.c.forEach((c,k)=>{c.x=s.x+sin(s.a)*(k-2)*8.5;c.z=s.z+cos(s.a)*(k-2)*8.5;c.vx=s.vx;c.vz=s.vz})}}
  const street=(x,z)=>W.district(Math.floor(x/64),Math.floor(z/64))>=0?0:-1e3;
  // the highest thing to stand on at or below y
  function top(x,z,y){let h=street(x,z),o=null;for(const b of S.col){for(const q of b.boxes)if(q.y1<=y&&q.y1>h&&x>q.x0-.45&&x<q.x1+.45&&z>q.z0-.45&&z<q.z1+.45){h=q.y1;o=q}for(const q of b.cyls)if(!q.trunk&&q.y1<=y&&q.y1>h&&(x-q.x)**2+(z-q.z)**2<(q.r+.45)**2){h=q.y1;o=q}}for(const s of S.ships)if(Math.abs(s.x-x)<30&&Math.abs(s.z-z)<30)for(const q of s.c)if(q.y1<=y&&q.y1>h&&(x-q.x)**2+(z-q.z)**2<(q.r+.45)**2){h=q.y1;o=q}return[h,o]}S.topAt=top;
  function clear(ax,ay,az,bx,by,bz,own){const dx=bx-ax,dy=by-ay,dz=bz-az;for(const c of S.near)for(const b of c.boxes){if(b===own)continue;let t0=0,t1=.98;for(const [o,d,l,u] of[[ax,dx,b.x0,b.x1],[ay,dy,b.y0,b.y1],[az,dz,b.z0,b.z1]]){if(Math.abs(d)<1e-6){if(o<l||o>u){t0=2;break}continue}let a=(l-o)/d,e=(u-o)/d;if(a>e)[a,e]=[e,a];t0=Math.max(t0,a);t1=Math.min(t1,e)}if(t0<t1)return false}return true}S.clear=clear;
  const look=()=>[-sin(p.yaw)*cos(p.pitch),sin(p.pitch),-cos(p.yaw)*cos(p.pitch)];
  function heading(){const v=hyp(p.vx,p.vz),I=S.in,a=(I.f<0?Math.PI:0)-(I.f===0?I.r*1.2:I.r*.55),yx=-sin(p.yaw+a*(I.f<0?1:1)),yz=-cos(p.yaw+a);if(v<7)return[yx,yz];const x=p.vx/v*.42+yx*.58,z=p.vz/v*.42+yz*.58,n=hyp(x,z)||1;return[x/n,z/n]}S.heading=heading;
  /* ---------- where a line can hold: only ever on something real ---------- */
  function reach(){
    const [fx,fz]=heading(),v=hyp(p.vx,p.vz),py=p.y+1.3,low=p.y<60,ah=clamp(15+v*.42,16,36),up=clamp(low?21+(p.y-6)*.24:30,20,38),L=[];
    const add=(x,y,z,o,bonus)=>{const rx=x-p.x,ry=y-py,rz=z-p.z,d=hyp(rx,ry,rz),al=rx*fx+rz*fz,la=rx*-fz+rz*fx;if(d>T.line||d<8||ry<6||al<(v<9?-3:1)||Math.abs(la)>50)return;L.push({q:Math.abs(al-ah)*.9+Math.abs(ry-up)*.85+Math.abs(la)*.55-(la*p.side>0?6:0)-bonus,x,y,z,d,al,la,...o})};
    const ix=p.x+fx*ah,iy=py+up,iz=p.z+fz*ah;
    for(const b of S.near){for(const q of b.boxes){if(q.y1<py+6)continue;let x=clamp(ix,q.x0,q.x1),y=clamp(iy,q.y0+.5,q.y1-.3),z=clamp(iz,q.z0,q.z1);if(q.bridge){if(q.y0>py+6)y=q.y0;add(x,y,z,{b:q},q.y0>py+6?9:0);continue}
        if(x>q.x0&&x<q.x1&&z>q.z0&&z<q.z1){const c=[[Math.abs(p.x-q.x0),q.x0,0],[Math.abs(p.x-q.x1),q.x1,0],[Math.abs(p.z-q.z0),q.z0,1],[Math.abs(p.z-q.z1),q.z1,1]].sort((a,b)=>a[0]-b[0])[0];if(c[2])z=c[1];else x=c[1]}add(x,y,z,{b:q},0)}
      for(const q of b.cyls){if(q.y1<py+6)continue;const dx=ix-q.x,dz=iz-q.z,n=hyp(dx,dz)||1;add(q.x+dx/n*Math.min(n,q.r),clamp(iy,q.y0,q.y1),q.z+dz/n*Math.min(n,q.r),{c:q},q.leaf?2:0)}
      if(b.crane){const [a0,y,a1]=arm(b,1),q=b.crane,ux=(a0-q.x)/q.len,uz=(a1-q.z)/q.len,k=clamp((ix-q.x)*ux+(iz-q.z)*uz,4,q.len-1)/q.len,[x,,z]=arm(b,k);add(x,y,z,{crane:b,k},8)}}
    for(const s of S.ships)add(s.x,s.y-15,s.z,{ship:s},4);
    L.sort((a,b)=>a.q-b.q);for(const o of L.slice(0,9))if(clear(p.x,py,p.z,o.x,o.y,o.z,o.b))return o;return null}S.reach=reach;
  /* ---------- places to zip to and perch: corners, ledges, tips ---------- */
  function perchAt(){
    const [dx,dy,dz]=look(),ex=p.x-dx*5,ey=p.y+2.2-dy*5,ez=p.z-dz*5,L=[];
    const add=(x,y,z,o,bonus=0)=>{const d=hyp(x-p.x,y-p.y,z-p.z);if(d>T.zip||d<9)return;const ax=x-ex,ay=y+.6-ey,az=z-ez,n=hyp(ax,ay,az),a=Math.acos(clamp((ax*dx+ay*dy+az*dz)/n,-1,1));if(a>.24)return;L.push({q:a*95+d*.10-bonus,x,y,z,d,o})};
    for(const b of S.near){for(const q of b.boxes){if(q.y1<p.y-45)continue;const mx=(q.x0+q.x1)/2,mz=(q.z0+q.z1)/2,sx=p.x<mx?q.x0+.5:q.x1-.5,sz=p.z<mz?q.z0+.5:q.z1-.5;add(sx,q.y1,sz,q,2);add(sx,q.y1,clamp(p.z,q.z0+2,q.z1-2),q);add(clamp(p.x,q.x0+2,q.x1-2),q.y1,sz,q)}
      for(const q of b.cyls)if(!q.trunk){if(q.r<3)add(q.x,q.y1,q.z,q,5);else{const ax=p.x-q.x,az=p.z-q.z,n=hyp(ax,az)||1;add(q.x+ax/n*(q.r-.6),q.y1,q.z+az/n*(q.r-.6),q)}}}
    for(const s of S.ships)add(s.x,s.y,s.z,s.c[2],4);
    L.sort((a,b)=>a.q-b.q);for(const o of L.slice(0,8)){if(!clear(p.x,p.y+1.4,p.z,o.x,o.y+.9,o.z,null))continue;const [h]=top(o.x,o.z,o.y+3.5);if(h>o.y+.05)continue;return o}return null}S.perchAt=perchAt;
  /* ---------- flow: points for style, banked when you come to rest ---------- */
  const mult=()=>1+Math.min(30,Math.max(0,S.chain-1))*.15;S.mult=mult;
  function style(n,label,q=1){let same=0;for(const l of S.recent)if(l===label)same++;S.recent.push(label);if(S.recent.length>9)S.recent.shift();n/=1+same*.8;S.chain+=q/(1+same*.5);const v=Math.round(n*mult()/10)*10;S.flow+=v;S.rest=0;emit('style',{n:v,label});return v}
  function bank(){if(S.flow<1){S.chain=0;return}const f=Math.round(S.flow);S.flow=0;S.chain=0;S.recent.length=0;if(f>=200)emit('bank',{f,best:f>S.best});S.best=Math.max(S.best,f)}
  /* ---------- your moves ---------- */
  function attach(){
    if(p.line||p.cd>0)return false;const o=reach();if(!o)return false;const [fx,fz]=heading(),py=p.y+1.3;
    // the line you see runs to the wall. the arc is drawn in towards your path, so it carries you down the street and not into the bricks
    const ax=p.x+fx*o.al-fz*o.la*.30,az=p.z+fz*o.al+fx*o.la*.30,ay=o.y;let L=hyp(ax-p.x,ay-py,az-p.z),low=-1e9;
    for(let s=0;s<=o.al*2.1+4;s+=5){const [h]=top(p.x+fx*s,p.z+fz*s,ay-13);low=Math.max(low,h)}const free=Math.max(9,ay-low-3.4);
    p.line={x:o.x,y:o.y,z:o.z,ax,ay,az,L,free,fx,fz,t:0,b:o.b,ship:o.ship,crane:o.crane,k:o.k,dx:ax-o.x,dz:az-o.z,taut:false,low};
    if(p.on==='ground'){p.vy=Math.max(p.vy,10);p.y+=.1}else if(p.on==='wall'){p.vx+=p.wall.nx*7;p.vz+=p.wall.nz*7;p.vy=Math.max(p.vy,5)}p.on='air';p.wall=null;p.zip=null;p.flip=null;p.perch=false;p.side*=-1;p.hop=1;p.dash=1;p.air=0;S.swings++;emit('line',o);return true}
  function letGo(kind){ // '' let go, 'jump' pressed jump at the end, 'auto' the arc ran out
    const l=p.line;if(!l)return;p.line=null;p.cd=.07;p.air=0;p.hop=1;p.dash=1;const s=((p.x-l.ax)*l.fx+(p.z-l.az)*l.fz)/l.L,v=hyp(p.vx,p.vz)||1,ux=p.vx/v,uz=p.vz/v;let good=false;
    if(kind==='jump'){good=s>.12&&s<.92;p.vx+=ux*(good?6.5:3);p.vz+=uz*(good?6.5:3);p.vy=Math.max(p.vy,0)*.9+(good?14:9);if(good)style(120,'Launch')}
    else if(kind!=='auto'&&s>.26&&s<.86&&p.vy>1&&l.t>.3){good=true;p.vx+=ux*4;p.vz+=uz*4;p.vy+=5;style(60,'Clean release')}
    else if(s>-.15&&p.vy>-3){p.vx+=ux*2;p.vz+=uz*2;p.vy+=kind==='auto'?3:2}emit('release',{good,kind,s})}
  S.jump=()=>{p.buf=.15};
  S.zip=()=>{if(p.zip)return;const o=perchAt();if(o){p.zip={x:o.x,y:o.y,z:o.z,o:o.o,t:0,d:o.d,go:false};p.line=null;p.wall=null;p.on='air';p.perch=false;p.flip=null;emit('zip',o);return}
    if(p.dash&&p.on!=='ground'){p.dash=0;p.line=null;p.wall=null;p.on='air';const v=Math.max(38,hyp(p.vx,p.vz)+9),u=clamp(p.pitch,-.35,.55);p.vx=-sin(p.yaw)*v*cos(u);p.vz=-cos(p.yaw)*v*cos(u);p.vy=Math.max(5,sin(u)*v+4);p.dashT=.3;emit('dash')}else emit('no')};
  function leap(h=12.5,f=0){const [fx,fz]=[-sin(p.yaw),-cos(p.yaw)];p.on='air';p.base=null;p.perch=false;p.vy=h;p.vx+=fx*f;p.vz+=fz*f;p.air=0;p.hop=1;p.dash=1;p.buf=0;p.slam=0;emit('jump',h)}
  /* ---------- touching things ---------- */
  const RAD=.5,TALL=1.75;
  function touch(){let hit=null;
    for(const c of S.col){for(const b of c.boxes){if(p.x<b.x0-RAD||p.x>b.x1+RAD||p.z<b.z0-RAD||p.z>b.z1+RAD||p.y>=b.y1||p.y+TALL<=b.y0)continue;const d=[[p.x-(b.x0-RAD),-1,0,0],[b.x1+RAD-p.x,1,0,0],[p.z-(b.z0-RAD),0,0,-1],[b.z1+RAD-p.z,0,0,1],[b.y1-p.y,0,1,0],[p.y+TALL-b.y0,0,-1,0]];if(d[0][0]<.06||d[1][0]<.06||d[2][0]<.06||d[3][0]<.06)d[4][0]=9;else if(p.vy<=1&&d[4][0]<1-p.vy*.03)d[4][0]*=.1;d.sort((a,q)=>a[0]-q[0]);const [e,nx,ny,nz]=d[0];if(ny===1)p.y=b.y1;else if(ny===-1)p.y=b.y0-TALL;else{p.x+=nx*e;p.z+=nz*e}hit={b,nx,ny,nz,top:b.y1}}
      for(const q of c.cyls)round(q)}
    for(const s of S.ships)if(Math.abs(s.x-p.x)<34&&Math.abs(s.z-p.z)<34)for(const q of s.c)round(q);
    function round(q){if(q.leaf&&!q.big)return;const dx=p.x-q.x,dz=p.z-q.z,n=hyp(dx,dz),R=q.r+RAD;if(n>R||p.y>=q.y1||p.y+TALL<=q.y0)return;const up=q.y1-p.y,dn=p.y+TALL-q.y0,out=R-n;if(q.leaf&&(p.vy>0||up>1.3-p.vy*.03))return;if(out>.06&&(up<out||p.vy<=1&&up<1-p.vy*.03)){p.y=q.y1;hit={b:q,nx:0,ny:1,nz:0,top:q.y1}}else if(dn<out){p.y=q.y0-TALL;hit={b:q,nx:0,ny:-1,nz:0}}else if(!q.leaf){const ux=n?dx/n:1,uz=n?dz/n:0;p.x=q.x+ux*R;p.z=q.z+uz*R;hit={b:q,nx:ux,ny:0,nz:uz,top:q.y1,cyl:q}}}
    return hit}
  function land(b,v){const sp=hyp(p.vx,p.vz),fast=S.in.f!==0||S.in.r!==0;p.on='ground';p.base=b;p.vy=0;p.line=null;p.wall=null;p.flip=null;p.hop=1;p.dash=1;p.run=sp;if(v>23){if(sp>9&&fast){p.roll=.5;emit('roll',v)}else{p.slam=.62;p.vx*=.12;p.vz*=.12;S.hit=.05;emit('slam',v)}if(v>42)style(150,'Hero landing',0)}else emit('land',v);p.air=0}
  function hitWall(q){
    const vn=-(p.vx*q.nx+p.vz*q.nz),tx=-q.nz,tz=q.nx,vt=p.vx*tx+p.vz*tz;if(vn<.5&&p.on==='wall')return;const lip=q.top-p.y;if(lip<2.7&&lip>0&&vn>1){const first=p.vault<=0;p.on='air';p.line=null;p.vy=Math.max(p.vy,4+lip*4.4);p.vault=.4;p.air=0;p.vx=-q.nx*Math.max(9,vn*.8)+tx*vt;p.vz=-q.nz*Math.max(9,vn*.8)+tz*vt;if(first)emit('vault');return}
    if(p.line){p.line=null;emit('release',{auto:1})}if(vn>25&&vn>Math.abs(vt)*1.6){S.hit=.05;emit('thump',vn)}else emit('wall',q);p.on='wall';p.zip=null;p.flip=null;p.hop=1;p.dash=1;p.air=0;p.wall={nx:q.nx,nz:q.nz,b:q.b,cyl:q.cyl,t:0,side:Math.sign(vt)||1,run:clamp(vn*.55+Math.max(0,p.vy)*.5,8,20)};p.vx=tx*vt;p.vz=tz*vt;p.vy=clamp(p.vy*.5+vn*.4,3,17)}
  /* ---------- moving ---------- */
  function wish(){const I=S.in,n=Math.max(1,hyp(I.f,I.r)),f=I.f/n,r=I.r/n,s=sin(p.yaw),c=cos(p.yaw);p.wish=hyp(f,r);return[-s*f+c*r,-c*f-s*r]}
  function steer(dt,rate,acc,max){const [wx,wz]=wish(),v=hyp(p.vx,p.vz);if(p.wish<.1)return;if(v<3){p.vx+=wx*Math.max(acc,10)*dt;p.vz+=wz*Math.max(acc,10)*dt;return}const a=Math.atan2(p.vx,p.vz),b=Math.atan2(wx,wz);let d=b-a;d=Math.atan2(sin(d),cos(d));if(Math.abs(d)>2.3){const k=Math.exp(-1.6*dt);p.vx*=k;p.vz*=k;p.vx+=wx*acc*dt;p.vz+=wz*acc*dt;return}const t=clamp(d,-rate*dt,rate*dt),n=v+(v<max?acc*cos(d)*dt:0);p.vx=sin(a+t)*n;p.vz=cos(a+t)*n;p.lean=lerp(p.lean,clamp(d*1.3,-1,1),ease(5,dt))}
  function dodge(dt){const v=hyp(p.vx,p.vz);if(v<14)return;const k=.55,x=p.x+p.vx*k,z=p.z+p.vz*k,y=p.y+p.vy*k*.6;for(const c of S.col)for(const b of c.boxes){if(b.bridge||y>b.y1-1||y<b.y0)continue;if(x>b.x0-1.6&&x<b.x1+1.6&&z>b.z0-1.6&&z<b.z1+1.6){const ax=Math.abs(p.vx)>Math.abs(p.vz),l=ax?z-b.z0+1.6:x-b.x0+1.6,r=ax?b.z1+1.6-z:b.x1+1.6-x;if(Math.min(l,r)<7){const s=(l<r?-1:1)*17*dt;if(ax)p.vz+=s;else p.vx+=s}return}}}
  function you(dt){
    const I=S.in;p.buf-=dt;p.cd=Math.max(0,p.cd-dt);p.lean*=Math.exp(-2*dt);for(const k of['roll','slam','vault','dashT','lift'])if(p[k]>0)p[k]-=dt;if(p.flip&&(p.flip.t+=dt)>.5)p.flip=null;p.dive=false;
    if(p.zip)return zipping(dt);if(I.hold&&!p.line&&p.slam<=0&&(p.on!=='air'||p.vy<13||p.air>.25))attach();else if(!I.hold&&p.line)letGo('');
    const l=p.line;
    if(l){
      if(p.buf>0&&l.t>.12){p.buf=0;letGo('jump');return}l.t+=dt;p.air=0;if(l.crane){const [x,y,z]=arm(l.crane,l.k);l.x=x;l.y=y;l.z=z;l.ax=x+l.dx;l.az=z+l.dz}if(l.ship){l.x+=l.ship.vx*dt;l.z+=l.ship.vz*dt;l.ax+=l.ship.vx*dt;l.az+=l.ship.vz*dt}
      p.vy-=T.g*dt;steer(dt,1.5,2,30);const ry=p.y+1.3-l.ay,v=hyp(p.vx,p.vy,p.vz);if(I.f>0&&v<46&&ry<0){const h=hyp(p.vx,p.vz)||1;p.vx+=p.vx/h*9*dt;p.vz+=p.vz/h*9*dt}if(I.dive)p.vy-=13*dt;const k=1-(I.f||I.r?.0011*v:.0011*v+.10)*dt;p.vx*=k;p.vy*=k;p.vz*=k;
      l.L-=(l.L>l.free?Math.max(24,(l.L-l.free)*2):l.L>17&&I.f>0?4.6:0)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const qx=p.x-l.ax,qy=p.y+1.3-l.ay,qz=p.z-l.az,q=hyp(qx,qy,qz)||1;
      if(q>l.L){const nx=qx/q,ny=qy/q,nz=qz/q,o=p.vx*nx+p.vy*ny+p.vz*nz,e=(q-l.L)*.8;p.x-=nx*e;p.y-=ny*e;p.z-=nz*e;if(o>0){const b0=hyp(p.vx,p.vy,p.vz);p.vx-=nx*o;p.vy-=ny*o;p.vz-=nz*o;if(!l.taut){l.taut=true;emit('taut',o);let tx=l.fx,ty=0,tz=l.fz;const g=tx*nx+tz*nz;tx-=nx*g;ty-=ny*g;tz-=nz*g;const n=hyp(tx,ty,tz)||1,keep=Math.max(0,b0*.94-hyp(p.vx,p.vy,p.vz));p.vx+=tx/n*keep;p.vy+=ty/n*keep;p.vz+=tz/n*keep}}} // a dive turns into speed
      const s=((p.x-l.ax)*l.fx+(p.z-l.az)*l.fz)/l.L;if(l.t>.5&&I.f>0&&(s>.4&&p.vy<1||s>.76)){letGo('auto');return}dodge(dt);const [h]=top(p.x,p.z,p.y+1);if(p.y<h+.35&&h>-100){p.y=h+.35;p.vy=Math.max(p.vy,.5);if(!l.skim){l.skim=1;style(80,'Street skim');emit('skim')}}}
    else if(p.on==='ground'){return walk(dt)}else if(p.on==='wall'){return climb(dt)}
    else{ // in the air
      p.air+=dt;if(p.buf>0&&p.air>.05){p.buf=0;if(!p.flip&&p.vault<=0){p.flip={t:0,n:S.flips++};if(p.hop){p.hop=0;p.vy=Math.max(p.vy,0)+8.5}style(100,['Front flip','Back flip','Twist','Corkscrew'][p.flip.n%4]);emit('flip')}}
      p.dive=I.dive&&p.vy<9;p.vy-=T.g*(p.dashT>0?.2:p.dive?1.9:p.vy>0&&I.jump?.72:1)*dt;p.vy=Math.max(p.vy,p.dive?-78:-56);steer(dt,p.dive?1.3:2,p.dive?14:p.lift>0?16:9,p.dive?46:22);dodge(dt);const k=1-.0009*hyp(p.vx,p.vz)*dt;p.vx*=k;p.vz*=k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
    const v=-p.vy,q=touch();if(q){if(q.ny===1){land(q.b,v);return}if(q.ny===-1)p.vy=Math.min(p.vy,-2);else{hitWall(q);return}}
    const h=street(p.x,p.z);if(p.y<=h){p.y=h;land(null,v);if(lake(p.x,p.z))emit('splash',v)}
    if(p.y<-34){p.line=null;p.lift=2.4;p.vy=70;const n=hyp(p.x,p.z)||1;p.vx=-p.x/n*24;p.vz=-p.z/n*24;emit('lift')}}
  function zipping(dt){const z=p.zip;z.t+=dt;if(p.buf>0){z.go=true;p.buf=0}if(z.o&&z.o.ship){z.x+=z.o.vx*dt;z.z+=z.o.vz*dt}const dx=z.x-p.x,dy=z.y+.1-p.y,dz=z.z-p.z,d=hyp(dx,dy,dz)||1,sp=Math.min(62,24+z.t*110);
    if(d<sp*dt+1.1||z.t>3){p.zip=null;p.x=z.x;p.y=z.y;p.z=z.z;p.base=z.o;if(z.go){const [fx,fz]=[-sin(p.yaw),-cos(p.yaw)];p.on='air';p.vx=fx*37;p.vz=fz*37;p.vy=15;p.air=0;p.hop=1;p.dash=1;style(150,'Point launch');emit('launch')}else{p.on='ground';p.vx=p.vy=p.vz=0;p.perch=true;p.face=Math.atan2(-dx,-dz);emit('perch')}return}
    p.vx=dx/d*sp;p.vy=dy/d*sp+Math.max(0,1-z.t*2.4)*6;p.vz=dz/d*sp;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
  function walk(dt){
    const I=S.in,b=p.base;if(b&&b.vx!==undefined){p.x+=b.vx*dt;p.z+=b.vz*dt}const [wx,wz]=wish(),v=hyp(p.vx,p.vz);
    if(p.buf>0&&p.slam<.4){leap(p.perch?17:12.5+Math.min(2.5,v*.12),p.perch?15:2);return}
    if(p.slam>0){p.vx*=Math.exp(-9*dt);p.vz*=Math.exp(-9*dt)}else if(p.wish>.1){p.perch=false;p.run=Math.min(Math.max(p.run,7)+4.6*dt,19);const t=Math.max(p.run,Math.min(v*.985,30)),k=ease(p.roll>0?3:9,dt);p.vx=lerp(p.vx,wx*t*Math.min(1,p.wish),k);p.vz=lerp(p.vz,wz*t*Math.min(1,p.wish),k)}else{const k=Math.exp(-(p.roll>0?2:8)*dt);p.vx*=k;p.vz*=k;p.run=Math.max(0,p.run-26*dt)}
    p.x+=p.vx*dt;p.z+=p.vz*dt;p.vy=0;const [h,o]=top(p.x,p.z,p.y+.9);
    if(h<p.y-1.1){p.on='air';p.base=null;p.vy=v>12?7:1;p.air=0;p.hop=1;p.perch=false;emit('jump',5);return}p.y=h;p.base=o;const q=touch();if(q&&!q.ny){const vn=-(p.vx*q.nx+p.vz*q.nz);if(vn>3)hitWall(q);else{p.vx+=q.nx*vn;p.vz+=q.nz*vn}}
    if(!o&&h>-1&&h<1)cars(S.t,p.x,p.z,6,(x,z,dx,dz)=>{const a=(p.x-x)*dx+(p.z-z)*dz,c=(p.x-x)*-dz+(p.z-z)*dx;if(Math.abs(a)<3&&Math.abs(c)<1.5&&p.on==='ground'){p.on='air';p.vy=10.5;p.air=0;p.vault=.4;style(60,'Car hop');emit('jump',9)}})}
  function climb(dt){
    const w=p.wall,b=w.b,I=S.in;w.t+=dt;const [wx,wz]=wish();if(w.cyl){const dx=p.x-w.cyl.x,dz=p.z-w.cyl.z,n=hyp(dx,dz)||1;w.nx=dx/n;w.nz=dz/n}const tx=-w.nz,tz=w.nx,into=-(wx*w.nx+wz*w.nz),lat=wx*tx+wz*tz;
    if(p.buf>0){p.buf=0;let fx=-sin(p.yaw),fz=-cos(p.yaw);const e=fx*w.nx+fz*w.nz;if(e<.15){fx+=w.nx*(.45-e);fz+=w.nz*(.45-e)}const n=hyp(fx,fz)||1;p.on='air';p.wall=null;p.vx=fx/n*20;p.vz=fz/n*20;p.vy=12.5;p.air=0;p.cd=0;if(w.t>.15)style(60,'Wall jump');emit('jump',12);return}
    w.run=lerp(w.run,11.5,ease(1.1,dt));let up=0,side=0;if(I.f<0&&into<-.2)up=-9;else if(p.wish>.1){up=Math.max(0,into)*w.run+(I.f>0?Math.max(0,.55-Math.abs(into))*3:0);side=lat*Math.max(14,w.run)}
    if(I.f>0&&into<-.6&&w.t>.3){p.on='air';p.wall=null;p.vx=wx*7;p.vz=wz*7;p.vy=3;p.air=0;return}
    const vt=p.vx*tx+p.vz*tz,k=ease(w.t<.35?3.2:9,dt),nt=lerp(vt,side,k);p.vx=tx*nt;p.vz=tz*nt;p.vy=lerp(p.vy,up,k);if(Math.abs(nt)>1)w.side=Math.sign(nt);p.x+=p.vx*dt-w.nx*.02;p.y+=p.vy*dt;p.z+=p.vz*dt;const v=hyp(nt,p.vy);if(v>12&&w.t>.5&&!w.paid){w.paid=1;style(60,'Wall run')}
    if(w.cyl){const R=w.cyl.r+RAD;p.x=w.cyl.x+w.nx*R;p.z=w.cyl.z+w.nz*R}
    const h=street(p.x,p.z);if(p.y<=h&&p.vy<=0){p.y=h;p.on='ground';p.wall=null;p.base=null;return}
    if(p.y>b.y1-.9){p.on='air';p.wall=null;p.vault=.4;p.vy=Math.max(7,p.vy*.55);p.vx-=w.nx*8;p.vz-=w.nz*8;p.air=0;emit('vault');return}
    if(!w.cyl&&(p.x<b.x0-1||p.x>b.x1+1||p.z<b.z0-1||p.z>b.z1+1)||p.y+1.4<b.y0){p.on='air';p.wall=null;p.vy=Math.max(p.vy,3);p.vx-=w.nx*3;p.vz-=w.nz*3;p.air=0;return}
    const q=touch();if(q&&q.b!==b){if(q.ny===1)land(q.b,0);else if(q.ny===-1){const o=q.b,out=o.r?Math.max(0,o.r+RAD-hyp(p.x-o.x,p.z-o.z)):Math.max(0,w.nx>.5?o.x1+RAD-p.x:w.nx<-.5?p.x-o.x0+RAD:w.nz>.5?o.z1+RAD-p.z:p.z-o.z0+RAD);if(out<6){p.x+=w.nx*(out+.02);p.z+=w.nz*(out+.02);p.y+=.4;w.b=o;w.cyl=o.r?o:undefined;p.vy=Math.max(p.vy,6)}else{p.on='air';p.wall=null;p.vy=0;p.vx=w.nx*8;p.vz=w.nz*8}}else if(!q.ny&&q.nx*w.nx+q.nz*w.nz<.5){w.nx=q.nx;w.nz=q.nz;w.b=q.b;w.cyl=q.cyl}}}
  /* ---------- noticing things ---------- */
  function notice(dt){
    const v=hyp(p.vx,p.vy,p.vz),fly=p.on==='air';S.top=Math.max(S.top,v);S.dist+=v*dt;if(fly&&S.flow>0)S.flow+=v*dt*.6*mult();
    if(p.on==='ground'&&p.roll<=0){S.rest=(S.rest||0)+dt;if(S.rest>(p.perch?.5:1.5)&&S.chain)bank()}else S.rest=0;
    if(fly&&v>22){let l=0,r=0;const f=hyp(p.vx,p.vz)||1,ux=p.vx/f,uz=p.vz/f;for(const c of S.col){for(const b of c.boxes){const dx=Math.max(b.x0-p.x,0,p.x-b.x1),dy=Math.max(b.y0-p.y-1,0,p.y+1-b.y1),dz=Math.max(b.z0-p.z,0,p.z-b.z1),d=hyp(dx,dy,dz);if(d<2.6&&d>.55&&S.t-b.seen>4){b.seen=S.t;style(b.bridge?120:80,b.bridge?'Under the bridge':'Close call');emit('close',b)}if(dy===0&&d<5.5&&d>0){const cx=clamp(p.x,b.x0,b.x1)-p.x,cz=clamp(p.z,b.z0,b.z1)-p.z,s=cx*-uz+cz*ux;if(s>0)r=1;else l=1}}}if(l&&r&&S.t-(S.gapT||-9)>2){S.gapT=S.t;style(200,'Through the gap')}}
    for(const L of W.letters)if(!S.letters.has(L.id)){const d=(L.x-p.x)**2+(L.y-p.y-1)**2+(L.z-p.z)**2;if(d<16){S.letters.add(L.id);style(300,'Lost letter');emit('letter',L)}}
    for(const l of W.LAND)if(!S.marks.has(l.id)&&p.on!=='air'&&hyp(l.x-p.x,l.z-p.z)<26&&p.y>l.y-(l.id==='twins'?56:l.y>200?62:14)){S.marks.add(l.id);style(1000,l.name);emit('mark',l)}}
  S.step=dt=>{if(S.hit>0){S.hit-=dt;S.slow=.25}else S.slow=lerp(S.slow,1,ease(14,dt));const d=dt*S.slow;S.t+=d;around();ships(d);you(d);around();notice(d);return d};
  // you begin on a roof in the Old Town, with a long street in front of you
  {const b=W.block(0,2),q=b.boxes.filter(q=>!q.bridge).sort((a,c)=>c.y1-a.y1)[0];p.x=(q.x0+q.x1)/2;p.z=q.z0+2.4;p.y=q.y1;p.base=q;p.on='ground';p.perch=true;p.face=0;around();ships(0)}
  return S}
return{T,make,clamp,lerp,cars,LAKE,W};
})();
if(typeof module!=='undefined')module.exports=SIM;
