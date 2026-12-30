/* Slipline: the rules. An endless city above the clouds, two hands, one line, and a storm behind you. No pictures or sound in here.
   Forward is -z. Units are metres and seconds. y 0 is the top of the clouds. */
const SIM=(()=>{
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,sin=Math.sin,cos=Math.cos,hyp=Math.hypot;
const T={g:25,X:36,Z:46,combo:5.5,line:78,hoop:430,saves:2,gap:235};
const hash=(a,b,c)=>{const n=sin(a*127.1+b*311.7+c*74.7)*43758.5453;return n-Math.floor(n)};
const bend=z=>46*sin(z*.0023)+24*sin(z*.0061+1.3)-24*sin(1.3); // the avenues wind from side to side
const avenue=(x,z)=>Math.round((x-bend(z))/(T.X*3))*T.X*3+bend(z);
function make(R=Math.random){
  const seed=Math.floor(R()*9999),h=(i,j,k)=>hash(i+seed,j,k),rnd=(a,b)=>a+(b-a)*R();
  const p={x:0,y:0,z:0,vx:0,vy:0,vz:-10,yaw:0,pitch:0,on:'roof',box:null,line:null,wall:null,air:0,flip:null,hop:1,zip:1,zipT:0,dive:false,side:1,cd:0,buf:0,lean:0,roofT:0,face:0};
  const S={T,p,t:0,seed,cells:new Map(),rows:new Map(),near:[],hoops:[],out:[],score:0,combo:0,comboT:0,maxCombo:0,dist:0,drops:0,flips:0,close:0,clean:0,saves:T.saves,sea:0,storm:0,over:null,slow:1,hit:0,in:{f:1,r:0,hold:false,dive:false},wind:0,windT:16,gustT:0,id:1,top:0,pick:0};
  const emit=(k,v)=>S.out.push([k,v]);
  const hard=()=>clamp(S.dist/5200,0,1);S.hard=hard;
  /* ---------- the city: the same tower is always in the same place ---------- */
  function cell(i,j){
    const key=i+','+j;let c=S.cells.get(key);if(c)return c;const m=((i%3)+3)%3,z=-j*T.Z,x=i*T.X+bend(z),d=clamp(j*T.Z/5200,0,1);c={key,i,j,x,z,boxes:[],s:h(i,j,9)};
    const box=(X,Z,w,l,y0,y1,k)=>{const b={id:S.id++,k,x0:X-w,x1:X+w,y0,y1,z0:Z-l,z1:Z+l,c,seen:0};c.boxes.push(b);return b};
    if(m===0){
      if(i===0&&j===0){box(x,z,7,13,-60,86,'t')}
      else if(j>3&&h(i,j,1)<.17+.08*d){const y=48+h(i,j,2)*66,b=box(x,z,T.X-10,2.6+h(i,j,3)*1.6,y-1.6,y+1.6,'b');b.weak=j*T.Z>1300&&h(i,j,4)<.4}
    }else if(j<3&&Math.abs(i)<2||h(i,j,1)<lerp(.97,.52,d)){
      let w=12+h(i,j,2)*4,l=13+h(i,j,3)*5,H=92+h(i,j,4)*h(i,j,5)*120+(h(i,j,6)>.9?46:0);const n=h(i,j,7)<.3?1:h(i,j,7)<.75?2:3,ox=(h(i,j,8)-.5)*3;let y=-60;
      for(let q=0;q<n;q++){const y1=q===n-1?H:lerp(Math.max(y,20),H,.45+h(i,j,10+q)*.25);box(x+ox*q,z,w,l,y,y1,'t');y=y1;w*=.72+h(i,j,14+q)*.1;l*=.72+h(i,j,17+q)*.1}
      if(j>5&&h(i,j,20)<.10+.16*d)c.crane={x:x+ox*(n-1),z,y:H+13,h:H,len:29,a:h(i,j,21)*6.28,w:(h(i,j,22)<.5?-1:1)*(.16+h(i,j,23)*.3*(1+d))}
    }
    S.cells.set(key,c);return c}
  const row=z=>Math.round(-z/T.Z),col=(x,z)=>Math.round((x-bend(z))/T.X);
  function ground(){ // keep the part of the city that can matter
    const j=row(p.z),i=col(p.x,p.z);if(j!==S.j||i!==S.i){S.j=j;S.i=i;for(let a=-9;a<=9;a++)for(let b=-3;b<=17;b++)cell(i+a,j+b);for(const [k,c] of S.cells)if(c.j<j-3||c.j>j+17||Math.abs(c.i-i)>10)S.cells.delete(k);
      S.near=[];for(let a=-3;a<=3;a++)for(let b=-2;b<=3;b++){const c=cell(i+a,j+b);S.near.push(c)}}}
  const arm=(c,k)=>{const q=c.crane,a=q.a+q.w*S.t;return[q.x+sin(a)*q.len*k,q.y,q.z+cos(a)*q.len*k]};S.arm=arm;
  /* ---------- where a line can hold ---------- */
  function blocked(ax,ay,az,bx,by,bz,own){const dx=bx-ax,dy=by-ay,dz=bz-az;for(const c of S.near)for(const b of c.boxes){if(b===own||b.gone)continue;let t0=0,t1=.97;for(const [o,d,l,u] of[[ax,dx,b.x0,b.x1],[ay,dy,b.y0,b.y1],[az,dz,b.z0,b.z1]]){if(Math.abs(d)<1e-6){if(o<l||o>u){t0=2;break}continue}let a=(l-o)/d,e=(u-o)/d;if(a>e)[a,e]=[e,a];t0=Math.max(t0,a);t1=Math.min(t1,e)}if(t0<t1)return true}return false}
  function heading(){const v=hyp(p.vx,p.vz),yx=-sin(p.yaw),yz=-cos(p.yaw);if(v<6)return[yx,yz];const x=p.vx/v*.45+yx*.55,z=p.vz/v*.45+yz*.55,n=hyp(x,z)||1;return[x/n,z/n]}S.heading=heading;
  function reach(){
    const [fx,fz]=heading(),v=hyp(p.vx,p.vz),ah=clamp(18+v*.38,20,36),up=clamp(31+(62-p.y)*.22,24,40),py=p.y+1.2,L=[];
    const tryIt=(x,y,z,o,bonus)=>{const rx=x-p.x,ry=y-py,rz=z-p.z,d=hyp(rx,ry,rz),al=rx*fx+rz*fz,la=rx*-fz+rz*fx;if(d>T.line||d<11||ry<8||al<(v<8?-6:2)||Math.abs(la)>44)return;const e=(al-ah)/1.1,g=ry-up,q=Math.abs(e)+Math.abs(g)*.8+Math.abs(la)*.62-(la*p.side>0?5:0)-bonus;L.push({q,x,y,z,d,al,la,...o})};
    const ix=p.x+fx*ah,iy=py+up,iz=p.z+fz*ah;
    for(const c of S.near){for(const b of c.boxes){if(b.gone)continue;let x=clamp(ix,b.x0,b.x1),y=clamp(iy,b.y0+1,b.y1-.4),z=clamp(iz,b.z0,b.z1);if(b.k==='b'){y=b.y0;if(b.y0<py+8)continue;tryIt(x,y,z,{b},9);continue}
        if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1){const dx=p.x<(b.x0+b.x1)/2?b.x0:b.x1;x=dx} // take the near face, never the inside
        tryIt(x,y,z,{b},0)}
      if(c.crane){const [a0,y,a1]=arm(c,1),q=c.crane,ux=(a0-q.x)/q.len,uz=(a1-q.z)/q.len,k=clamp((ix-q.x)*ux+(iz-q.z)*uz,5,q.len-1)/q.len,[x,,z]=arm(c,k);tryIt(x,y,z,{crane:c,k},10)}}
    L.sort((a,b)=>a.q-b.q);for(const o of L.slice(0,6))if(!blocked(p.x,py,p.z,o.x,o.y,o.z,o.b))return o;return null}
  S.reach=reach;
  /* ---------- score ---------- */
  const mult=()=>1+Math.min(20,Math.max(0,S.combo-1))*.2;S.mult=mult;
  function add(n,label,at,flat){const q=Math.round(n*(flat?1:mult())/10)*10;S.score+=q;emit('points',{n:q,label,x:at?at.x:p.x,y:at?at.y:p.y+2.4,z:at?at.z:p.z})}
  function chain(){S.combo++;S.comboT=T.combo;S.maxCombo=Math.max(S.maxCombo,S.combo);if(S.combo%5===0)emit('combo',S.combo)}
  const lose=()=>{if(S.combo>1)emit('dropped',S.combo);S.combo=0;S.comboT=0};
  /* ---------- your moves ---------- */
  function attach(){
    if(p.line||p.cd>0||S.over)return false;if(p.flip&&p.flip.t<.34)return false;const o=reach();if(!o)return false;const [fx,fz]=heading(),py=p.y+1.2;
    // the line you see runs to the wall. the swing itself is pulled in towards your path, so it carries you forward and not into the bricks
    const ax=p.x+fx*o.al-fz*o.la*.3,az=p.z+fz*o.al+fx*o.la*.3,ay=o.y,L=hyp(ax-p.x,ay-py,az-p.z);
    p.line={x:o.x,y:o.y,z:o.z,ax,ay,az,L,fx,fz,t:0,b:o.b,crane:o.crane,k:o.k,dx:ax-o.x,dz:az-o.z,taut:false,v0:hyp(p.vx,p.vy,p.vz)};if(p.on==='roof')p.vy=Math.max(p.vy,7);p.on=null;p.wall=null;p.flip=null;p.side*=-1;p.hop=1;p.air=0;p.box=null;if(o.b&&o.b.weak&&!o.b.crack){o.b.crack=.001;emit('crack',o.b)}emit('line',o);return true}
  function letGo(auto){
    const l=p.line;if(!l)return;p.line=null;p.cd=.09;p.air=0;p.zip=1;const s=((p.x-l.ax)*l.fx+(p.z-l.az)*l.fz)/l.L,v=hyp(p.vx,p.vz)||1;let good=false;
    if(!auto&&s>.30&&s<.86&&p.vy>2&&l.t>.35){good=true;S.clean++;chain();add(60,'Clean release');p.vx+=p.vx/v*4;p.vz+=p.vz/v*4;p.vy+=4.5}else if(s>-.1&&p.vy>-2){p.vx+=p.vx/v*2;p.vz+=p.vz/v*2;p.vy+=2}
    emit('release',{good,s,auto})}
  S.jump=()=>{p.buf=.13};
  S.zip=()=>{ // both hands forward: a hard pull along the way you're looking
    if(S.over||p.zip<1||p.zipT>0)return emit('no');const o=reach(),up=clamp(p.pitch,-.25,.6);let ok=o;if(!ok){for(const c of S.near)for(const b of c.boxes)if(!b.gone&&b.z1<p.z-8&&b.y1>p.y-6&&hyp((b.x0+b.x1)/2-p.x,(b.z0+b.z1)/2-p.z)<92)ok=ok||{b}}if(!ok)return emit('no');
    p.line=null;p.wall=null;p.on=null;p.zip=0;p.zipT=.34;const v=Math.max(47,hyp(p.vx,p.vz)+7);p.vx=-sin(p.yaw)*v*cos(up);p.vz=-cos(p.yaw)*v*cos(up);p.vy=Math.max(5,sin(up)*v+5);p.flip=null;emit('zip')};
  /* ---------- walls and roofs ---------- */
  const RAD=.62,TALL=1.8;
  function touch(){ // push out of anything solid and say what was hit
    let hit=null;for(const c of S.near)for(const b of c.boxes){if(b.gone||p.x<b.x0-RAD||p.x>b.x1+RAD||p.z<b.z0-RAD||p.z>b.z1+RAD||p.y>b.y1||p.y+TALL<b.y0)continue;
      const d=[[p.x-(b.x0-RAD),-1,0,0],[b.x1+RAD-p.x,1,0,0],[p.z-(b.z0-RAD),0,0,-1],[b.z1+RAD-p.z,0,0,1],[b.y1-p.y+.0,0,1,0],[p.y+TALL-b.y0,0,-1,0]];if(p.vy<=1&&d[4][0]<1.6-p.vy*.02)d[4][0]*=.12;d.sort((a,q)=>a[0]-q[0]);const [e,nx,ny,nz]=d[0];if(ny===1){p.y=b.y1}else{p.x+=nx*(b===p.box&&ny?0:e)*(ny?0:1);p.z+=nz*e;if(ny===-1)p.y=b.y0-TALL}hit={b,nx,ny,nz}}
    return hit}
  function roof(b){p.on='roof';p.box=b;p.vy=0;p.wall=null;p.flip=null;p.roofT=0;p.hop=1;p.zip=1;p.air=0;if(b.weak&&!b.crack){b.crack=.001;emit('crack',b)}}
  function onWall(q){
    const vn=-(p.vx*q.nx+p.vz*q.nz),tx=-q.nz,tz=q.nx;let vt=p.vx*tx+p.vz*tz;const sp=hyp(p.vx,p.vz);if(vn<0)return;if(p.line)letGo(true);
    const head=vn>Math.abs(vt)*1.3;if(head&&vn>23){lose();emit('crash',vn);S.hit=.05}else emit('wall',q);const want=-sin(p.yaw)*tx-cos(p.yaw)*tz;if(Math.abs(vt)<6)vt=(want>=0?1:-1)*Math.max(6,Math.abs(vt));
    vt=Math.sign(vt)*Math.min(sp,Math.abs(vt)+vn*.35);p.wall={nx:q.nx,nz:q.nz,tx,tz,b:q.b,t:0,up:head};p.on='wall';p.vx=tx*vt;p.vz=tz*vt;p.vy=head?Math.min(17,Math.max(p.vy,vn*.55)):Math.max(p.vy*.6,2)+vn*.22;p.flip=null;p.zip=1;p.hop=1;p.air=0}
  function steer(dt,rate,acc,max){ // turn the way you travel towards the way you look, and lean with A and D
    const I=S.in,yx=-sin(p.yaw),yz=-cos(p.yaw),v=hyp(p.vx,p.vz),side=I.r*13;p.vx+=-yz*side*dt;p.vz+=yx*side*dt;
    if(v>2){const a=Math.atan2(p.vx,p.vz),b=Math.atan2(yx,yz);let d=b-a;d=Math.atan2(sin(d),cos(d));const t=clamp(d,-rate*dt,rate*dt),n=hyp(p.vx,p.vz);p.vx=sin(a+t)*n;p.vz=cos(a+t)*n;p.lean=lerp(p.lean,clamp(d*1.2+I.r*-.5,-1,1),1-Math.exp(-5*dt))}
    if(I.f<0){const k=Math.exp(-1.3*dt);p.vx*=k;p.vz*=k}else if(v<max){p.vx+=yx*acc*dt;p.vz+=yz*acc*dt}}
  function dodge(dt){ // a nudge away from walls you're about to clip
    const v=hyp(p.vx,p.vz);if(v<14)return;const k=.62,x=p.x+p.vx*k,z=p.z+p.vz*k,y=p.y+p.vy*k*.6;for(const c of S.near)for(const b of c.boxes){if(b.gone||b.k==='b'||y>b.y1-1||y<b.y0)continue;if(x>b.x0-2.2&&x<b.x1+2.2&&z>b.z0-2.2&&z<b.z1+2.2){const l=x-b.x0+2.2,r=b.x1+2.2-x,m=Math.min(l,r);if(m<9){p.vx+=(l<r?-1:1)*17*dt}return}}}
  function gust(dt){if(S.dist<700)return;if(S.gustT>0){S.gustT-=dt;S.wind=lerp(S.wind,S.gustT>.5?S.gustD*(6.5+5*hard()):0,1-Math.exp(-2.2*dt));if(S.gustT<=0)S.wind=0}else if((S.windT-=dt)<0){S.windT=rnd(13,21)-5*hard();S.gustT=4;S.gustD=R()<.5?-1:1;emit('gust',S.gustD)}p.vx+=(p.on==='roof'||p.on==='wall'?0:S.wind)*dt}
  function you(dt){
    p.buf-=dt;p.cd=Math.max(0,p.cd-dt);p.lean*=Math.exp(-2*dt);p.dive=false;const I=S.in;if(p.zipT>0)p.zipT-=dt;if(p.flip&&(p.flip.t+=dt)>.52)p.flip=null;
    if(I.hold&&!p.line&&(p.on||p.vy<12||p.air>.3))attach();else if(!I.hold&&p.line)letGo(false);
    const l=p.line;
    if(l){l.t+=dt;p.air=0;if(l.crane){const [x,y,z]=arm(l.crane,l.k);l.x=x;l.y=y;l.z=z;l.ax=x+l.dx;l.az=z+l.dz;l.ay=y}
      if(l.b&&l.b.gone)return letGo(true);p.vy-=T.g*dt;steer(dt,1.25,0,0);const rx=p.x-l.ax,ry=p.y+1.2-l.ay,rz=p.z-l.az,d=hyp(rx,ry,rz)||1,v=hyp(p.vx,p.vy,p.vz);
      if(I.f>=0&&v<43+8*hard()&&ry<0){const vh=hyp(p.vx,p.vz)||1;p.vx+=p.vx/vh*8.5*dt;p.vz+=p.vz/vh*8.5*dt}if(I.dive)p.vy-=14*dt;const k=1-.0011*v*dt;p.vx*=k;p.vy*=k;p.vz*=k;
      const low=l.ay-12;l.L-=(l.L>low?16:l.L>20?4.2:0)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      const qx=p.x-l.ax,qy=p.y+1.2-l.ay,qz=p.z-l.az,q=hyp(qx,qy,qz)||1;if(q>l.L){const nx=qx/q,ny=qy/q,nz=qz/q,o=p.vx*nx+p.vy*ny+p.vz*nz;p.x-=nx*(q-l.L)*.8;p.y-=ny*(q-l.L)*.8;p.z-=nz*(q-l.L)*.8;if(o>0){const b0=hyp(p.vx,p.vy,p.vz);p.vx-=nx*o;p.vy-=ny*o;p.vz-=nz*o;
          if(!l.taut){l.taut=true;emit('taut',o);let tx=l.fx,ty=0,tz=l.fz;const e=tx*nx+tz*nz;tx-=nx*e;ty-=ny*e;tz-=nz*e;const n=hyp(tx,ty,tz)||1,keep=Math.max(0,b0*.93-hyp(p.vx,p.vy,p.vz));p.vx+=tx/n*keep;p.vy+=ty/n*keep;p.vz+=tz/n*keep}}} // a dive turns into speed
      const s=((p.x-l.ax)*l.fx+(p.z-l.az)*l.fz)/l.L;if(l.t>.5&&(s>.55&&p.vy<1.5||s>.93||l.t>5))letGo(true);dodge(dt)}
    else if(p.on==='roof'){
      p.roofT+=dt;p.vy=0;const b=p.box,yx=-sin(p.yaw),yz=-cos(p.yaw),sp=I.f<0?2:18+4*hard(),k=1-Math.exp(-(hyp(p.vx,p.vz)>sp?1.3:5)*dt);p.vx=lerp(p.vx,yx*sp-yz*I.r*7,k);p.vz=lerp(p.vz,yz*sp+yx*I.r*7,k);p.x+=p.vx*dt;p.z+=p.vz*dt;if(p.roofT>.4&&S.combo)lose();if(b.gone){p.on=null;return}
      if(p.buf>0){p.buf=0;p.on=null;p.vy=13;p.air=0;emit('jump');return}
      if(p.x<b.x0-.2||p.x>b.x1+.2||p.z<b.z0-.2||p.z>b.z1+.2){p.on=null;p.vy=9;p.air=0;emit('jump');return}p.y=b.y1;const q=touch();if(q&&!q.ny&&q.b!==b){onWall(q)}return}
    else if(p.on==='wall'){
      const w=p.wall;w.t+=dt;p.vy-=T.g*(w.t<1.05?.42:1)*dt;p.vy=Math.max(p.vy,-13);const vt=p.vx*w.tx+p.vz*w.tz,g=Math.sign(vt)*lerp(Math.abs(vt),Math.max(20,Math.abs(vt)*.9),1-Math.exp(-1.6*dt));p.vx=w.tx*g;p.vz=w.tz*g;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const b=w.b;
      if(p.buf>0||w.t>1.7){const j=p.buf>0;p.buf=0;p.on=null;p.wall=null;p.air=0;p.vx+=w.nx*(j?12:5);p.vz+=w.nz*(j?12:5);if(j){p.vy=Math.max(p.vy,0)+12;chain();add(60,'Wall jump')}emit('jump');return}
      if(b.gone||p.x<b.x0-1||p.x>b.x1+1||p.z<b.z0-1||p.z>b.z1+1||p.y+1.2<b.y0){p.on=null;p.wall=null;p.air=0;p.vx+=w.nx*2;p.vz+=w.nz*2;p.vy=Math.max(p.vy,4);return}
      if(p.y>b.y1-.5){p.on=null;p.wall=null;p.air=0;p.vy=9.5;p.vx-=w.nx*6;p.vz-=w.nz*6;emit('jump');return}
      const q=touch();if(q&&q.ny===1&&q.b!==b)roof(q.b);if(p.y<S.sea-3)fall();return}
    else{ // falling, with style
      p.air+=dt;if(p.buf>0){p.buf=0;if(!p.flip&&p.air>.08){p.flip={t:0,n:S.flips};S.flips++;if(p.hop){p.hop=0;p.vy=Math.max(p.vy,0)+8}chain();add(100,['Front flip','Back flip','Twist','Corkscrew'][S.flips%4]);emit('flip')}}
      p.dive=I.dive&&p.vy<8;p.vy-=T.g*(p.zipT>0?.15:p.dive?1.9:1)*dt;p.vy=Math.max(p.vy,p.dive?-74:-52);steer(dt,p.dive?1.2:1.7,p.dive?14:7,p.dive?44:24);dodge(dt);const k=1-.0009*hyp(p.vx,p.vz)*dt;p.vx*=k;p.vz*=k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
    const q=touch();if(q){if(q.ny===1){if(p.line)letGo(true);const hd=-p.vy;emit('land',hd);roof(q.b)}else if(q.ny===-1){p.vy=Math.min(p.vy,-3);emit('bump')}else onWall(q)}
    if(p.y<S.sea-3)fall()}
  function fall(){ // the first falls are caught by a reserve line
    if(S.saves>0){S.saves--;p.line=null;p.wall=null;p.on=null;p.y=S.sea-2;p.vy=54;const [fx,fz]=[-sin(p.yaw),-cos(p.yaw)],ax=avenue(p.x,p.z-60);p.vx=fx*24+clamp((ax-p.x)*.35,-14,14);p.vz=Math.min(-22,fz*26);S.storm+=30;lose();p.cd=.5;p.zip=1;emit('rescue',S.saves)}else end('fell')}
  const end=k=>{if(!S.over){S.over=k;emit('over',k)}};
  /* ---------- the world moves too ---------- */
  function world(dt){
    for(const c of S.near)for(const b of c.boxes)if(b.crack&&!b.gone){b.crack+=dt;if(b.crack>1.15){b.gone=true;emit('collapse',b);if(p.box===b)p.box=b}}
    // close calls
    const v=hyp(p.vx,p.vy,p.vz);if(v>25&&p.on!=='roof'&&p.on!=='wall'){let L=0,Rr=0;for(const c of S.near){for(const b of c.boxes){if(b.gone)continue;const dx=Math.max(b.x0-p.x,0,p.x-b.x1),dy=Math.max(b.y0-p.y-1,0,p.y+1-b.y1),dz=Math.max(b.z0-p.z,0,p.z-b.z1),d=hyp(dx,dy,dz);if(d<3.1&&d>.7&&S.t-b.seen>3){b.seen=S.t;if(p.air>.05||p.line){S.close++;chain();add(90,b.k==='b'?'Bridge skim':'Close call');emit('close',b)}}if(dy===0&&dz===0&&dx<6){if(p.x<b.x0)Rr=1;else L=1}}
        if(c.crane){const [x,y,z]=arm(c,1),q=c.crane,ux=(x-q.x)/q.len,uz=(z-q.z)/q.len,k=clamp((p.x-q.x)*ux+(p.z-q.z)*uz,0,q.len),d=hyp(p.x-q.x-ux*k,p.y+1-y,p.z-q.z-uz*k);if(d<1.5){if(p.y+1>y)p.vy=Math.max(p.vy,6);else p.vy=Math.min(p.vy,-6)}else if(d<4&&S.t-(q.seen||0)>3&&!(p.line&&p.line.crane===c)){q.seen=S.t;S.close++;chain();add(120,'Crane skim')}}}
      if(L&&Rr&&S.t-(S.gapT||0)>1.6){S.gapT=S.t;chain();add(250,'Through the gap')}}
    // deliveries
    const next=()=>{const n=S.hoops.length?S.hoops[S.hoops.length-1].n+1:1,z=-(n*T.hoop-60);S.hoops.push({n,z,x:avenue(p.x,z)+(h(n,3,31)-.5)*(10+20*hard()),y:52+h(n,5,33)*(30+18*hard()),r:lerp(10.5,7.5,hard()),t:0})};while(S.hoops.filter(o=>o.z<p.z&&!o.done).length<2)next();
    for(const o of S.hoops){o.t+=dt;if(o.done)continue;if(o.z<p.z-150)continue;if(!o.fix&&p.z-o.z<390){o.fix=1;o.x=avenue(p.x+p.vx*1.5,o.z)+(h(o.n,3,31)-.5)*(10+20*hard())}
      if(p.z<=o.z&&o.pz>o.z){const d=hyp(p.x-o.x,p.y+1-o.y);if(d<o.r+1.2){o.done='yes';S.drops++;S.storm+=48;S.saves=Math.min(3,S.saves+1);chain();add(1000,'Delivered',o);emit('drop',o)}else{o.done='no';emit('miss',o)}}o.pz=p.z}
    S.hoops=S.hoops.filter(o=>o.z<p.z+60);
    // paper lanterns, strung along the line a good swing would take
    for(let j=S.j-1;j<=S.j+1;j++){const L=lantern(j);if(L)for(const o of L)if(!o.got){const dx=o.x-p.x,dy=o.y-p.y-1,dz=o.z-p.z,d=dx*dx+dy*dy+dz*dz;if(d<20){o.got=S.t;S.pick++;S.comboT=Math.min(T.combo,S.comboT+.8);add(20,'',o);emit('pick',o)}}}
    S.sea=26*clamp((S.dist-900)/6500,0,1);const v0=17+Math.min(24,S.t*.115)+Math.max(0,S.t-210)*.035;S.pace=v0;S.storm-=v0*dt;if(S.storm-p.z>T.gap)S.storm=p.z+T.gap;if(p.z>S.storm&&!S.god)end('storm');
    const far=-p.z;if(far>S.dist){S.score+=(far-S.dist)*2;S.dist=far}S.top=Math.max(S.top,v);if(S.combo>0&&(S.comboT-=dt)<0){const c=S.combo;S.combo=0;if(c>1)emit('dropped',c)}}
  const lan=new Map();
  function lantern(j){let L=lan.get(j);if(L!==undefined)return L;L=null;if(j>2&&h(5,Math.floor(j/2),41)<.62){L=[];const g=Math.floor(j/2),y=58+h(6,g,42)*24,z0=-g*2*T.Z,k=Math.round((p.x-bend(p.z))/(T.X*3))*T.X*3,off=(h(7,g,43)-.5)*16;for(let n=0;n<4;n++){const u=(n+(j%2)*4)/7*2-1,z=z0-(n+(j%2)*4)*11.5;L.push({id:j+'.'+n,x:k+bend(z)+off,y:y+u*u*17,z,got:0})}}lan.set(j,L);for(const q of lan.keys())if(q<j-12)lan.delete(q);return L}
  S.stretch=()=>S.storm-p.z;
  S.lanterns=()=>{const o=[];for(let j=S.j-1;j<=S.j+7;j++){const L=lantern(j);if(L)o.push(...L)}return o};
  S.step=dt=>{if(S.over)return 0;if(S.hit>0){S.hit-=dt;S.slow=.25}else S.slow=lerp(S.slow,1,1-Math.exp(-14*dt));const d=dt*S.slow;S.t+=d;ground();gust(d);you(d);ground();if(!S.over)world(d);return d};
  ground();const st=cell(0,0).boxes[0];p.x=st.x0+7;p.z=st.z1-3;p.y=st.y1;p.box=st;S.storm=p.z+150;ground();S.avenue=avenue;return S}
return{T,make,clamp,lerp,hash,bend,avenue};
})();
if(typeof module!=='undefined')module.exports=SIM;
