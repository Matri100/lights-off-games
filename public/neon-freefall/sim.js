/* Neon Freefall: the rules. Planes, jumping, shooting and scoring, with no pictures or sound in here.
   Everything happens in the frame of the convoy: planes hang nearly still and the city rushes past below. Forward is -z. */
const SIM=(()=>{
const T={g:21,run:11,accel:75,air:22,airMax:19,jump:9.6,boost:10.5,push:8,coyote:.16,buffer:.14,
  hook:{range:64,cone:.3,pull:78,max:36,cd:1.3,time:2.4},focus:{drain:1/3.6,fill:1/10,kill:.14,scale:.34},
  gun:{rate:.092,dmg:14,mag:36,reload:1.05,spread:.006},cannon:{rate:.24,dmg:70,splash:4.5},
  hp:100,regen:16,rest:3,combo:7,burn:9.5,eye:1.62,fall:46};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const HP={sol:42,jet:42,drone:24,core:380},PTS={sol:100,jet:150,drone:80,core:600};
function make(SH,R=Math.random){
  const between=(a,b)=>a+(b-a)*R(),pick=a=>a[R()*a.length|0];
  const p={x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,on:null,last:null,boost:1,air:0,buf:0,hp:T.hp,rest:9,focus:1,ammo:T.gun.mag,reload:0,fire:0,hook:null,hookCd:0,mount:null,step:0,dip:0,since:0};
  const S={T,p,t:0,V:[],E:[],B:[],out:[],saves:2,score:0,combo:0,comboT:0,maxCombo:0,kills:0,airKills:0,planes:0,cleared:0,wave:1,boss:null,nextBoss:5,slow:1,over:null,id:1,in:{f:0,r:0,shoot:false,aim:false},jetT:12,droneT:9};
  const emit=(k,v)=>S.out.push([k,v]);
  const lv=()=>1+S.cleared*.24+S.t/75;S.lv=lv;
  /* ---------- planes ---------- */
  const sh=v=>SH[v.kind];
  const cell=(s,lx,lz)=>{const i=Math.floor((lx-s.x0)/s.c),j=Math.floor((lz-s.z0)/s.c);return i<0||j<0||i>=s.nx||j>=s.nz?-1:j*s.nx+i};
  const NO=-9999;
  function top(v,x,z){const s=sh(v),k=cell(s,x-v.x,z-v.z);if(k<0||s.top[k]===NO)return null;return v.y+s.top[k]/100+(x-v.x)*v.tr}
  function bot(v,x,z){const s=sh(v),k=cell(s,x-v.x,z-v.z);if(k<0||s.bot[k]===NO)return null;return v.y+s.bot[k]/100+(x-v.x)*v.tr}
  S.top=top;
  const inside=(v,x,y,z)=>{const h=top(v,x,z);return h!==null&&y<h-.05&&y>bot(v,x,z)+.05};
  function spot(v){ // somewhere flat on it, in its own coordinates
    const a=sh(v).spots;return pick(a)}
  function plane(kind,x,y,z,from){
    const s=SH[kind],v={id:S.id++,kind,x:x+(from?from[0]:0),y:y+(from?from[1]:0),z:z+(from?from[2]:0),bx:x,by:y,bz:z,tr:0,dx:0,dy:0,dz:0,vx:0,vy:0,vz:0,ph:R()*6.3,t:0,state:'in',crew:0,had:0,burn:0,seen:false,w:s.nx*s.c,d:s.nz*s.c,turret:s.turret&&{lx:s.turret[0],lz:s.turret[1],ammo:26}};
    S.V.push(v);return v}
  function crew(v,n){for(let i=0;i<n;i++){const [lx,lz]=spot(v);S.E.push({id:S.id++,k:'sol',v,lx,lz,tx:lx,tz:lz,x:0,y:0,z:0,hp:HP.sol,fire:between(1.2,3),burst:0,wait:between(1,4),face:0,flash:0,walk:0,age:0});v.crew++;v.had++}}
  const near=(a,b,m)=>Math.abs(a.bx-b.bx)<(a.w+b.w)/2+m&&Math.abs(a.bz-b.bz)<(a.d+b.d)/2+m&&Math.abs(a.by-b.by)<13;
  function spawn(kind){
    const o=p.on||p.last||S.V[0],s=SH[kind],w=s.nx*s.c,d=s.nz*s.c;let best=null,bs=1e9;
    for(let i=0;i<34;i++){const g=between(8,19+Math.min(6,lv())),side=R()<.72;let x,z;
      if(side){const q=R()<.5?-1:1;x=o.bx+q*((o.w+w)/2+g);z=o.bz+between(-.55,.35)*(o.d+d)/2}else{x=o.bx+between(-.4,.4)*(o.w+w)/2;z=o.bz-((o.d+d)/2+g)}
      const y=o.by+between(-7,4.5),c={bx:x,by:y,bz:z,w,d};if(S.V.some(v=>v.state!=='gone'&&near(v,c,4)))continue;const q=Math.abs(x)*.5+Math.abs(y)*1.6+R()*34;if(q<bs){bs=q;best=c}}
    if(!best)return null;
    const from=kind==='airship'?[0,-60,-260]:pick([[between(-40,40),-18,170],[between(60,110)*(best.bx<o.bx?-1:1),between(-6,22),60],[0,34,190]]),v=plane(kind,best.bx,best.by,best.bz,from);
    if(kind==='cargo')crew(v,Math.min(8,2+Math.round(lv()*.75+R())));if(kind==='bomber')crew(v,Math.min(6,1+Math.round(lv()*.6+R())));
    if(kind==='airship'){S.boss=v;crew(v,Math.min(7,3+Math.floor(S.wave)));s.cores.forEach(([lx,lz],i)=>S.E.push({id:S.id++,k:'core',v,lx,lz,x:0,y:0,z:0,hp:HP.core*(.7+S.wave*.3),max:HP.core*(.7+S.wave*.3),fire:2+i*.8,burst:0,flash:0,age:0,up:3.7}));emit('boss',v)}
    return v}
  function planes(dt){
    for(const v of S.V){
      v.t+=dt;const f=v.kind==='fighter',big=v.kind==='airship',a=big?.35:1,ox=v.x,oy=v.y,oz=v.z;
      let gx=v.bx+Math.sin(v.t*.31*a+v.ph)*(f?6.5:1.7),gy=v.by+Math.sin(v.t*.5*a+v.ph*2)*(f?1.7:.8),gz=v.bz+Math.sin(v.t*.23*a+v.ph*3)*(f?4:2.2);
      if(v.state==='burn'){v.burn-=dt;gy-=(1-v.burn/T.burn)*3;if(v.burn<=0)boom(v)}
      if(v.state==='fall'){v.vy-=9*dt;v.y+=v.vy*dt;v.z+=26*dt;v.x+=v.vx*dt;v.tr=lerp(v.tr,.5,dt*.4);if(v.y<-190)v.state='gone';continue}
      const k=1-Math.exp(-(v.state==='in'?1.15:3)*dt);v.x=lerp(v.x,gx,k);v.y=lerp(v.y,gy,k);v.z=lerp(v.z,gz,k);if(v.state==='in'&&Math.hypot(v.x-gx,v.y-gy,v.z-gz)<2.2)v.state='hold';
      v.dx=v.x-ox;v.dy=v.y-oy;v.dz=v.z-oz;v.vx=v.dx/dt;v.vy=v.dy/dt;v.vz=v.dz/dt;const tr=f?clamp(-v.vx*.018,-.1,.1):0,old=v.tr;v.tr=lerp(v.tr,tr,1-Math.exp(-4*dt));
    }
    if(p.on&&p.on.kind==='fighter'&&p.on.state!=='burn'&&p.since>7)ignite(p.on);
    { // the warship comes after you and pulls up alongside. other planes make room for it
      const b=S.boss,o=p.on||p.last;if(b&&b.state!=='gone'){
        if(o&&o!==b){const q=b.bx<o.bx?-1:1,gx=o.bx+q*((o.w+b.w)/2+11),gz=o.bz-b.d*.12,gy=o.by-9,m=Math.hypot(gx-b.bx,gz-b.bz),s=Math.min(m,7.5*dt);if(m>1){b.bx+=(gx-b.bx)/m*s;b.bz+=(gz-b.bz)/m*s}b.by+=clamp(gy-b.by,-3*dt,3*dt)}
        for(const v of S.V)if(v!==b&&v!==o&&v.state!=='fall'&&Math.abs(v.bx-b.bx)<(v.w+b.w)/2+5&&Math.abs(v.bz-b.bz)<(v.d+b.d)/2+5&&Math.abs(v.by-b.by)<26)v.bx+=(v.bx<b.bx?-1:1)*13*dt}}
    S.V=S.V.filter(v=>v.state!=='gone');
    // always somewhere to go
    const o=p.on||p.last,live=S.V.filter(v=>v.state==='in'||v.state==='hold'),others=live.filter(v=>v!==o&&v!==S.boss);
    for(const v of others)if(!v.seen&&o&&v.t>14&&Math.hypot(v.bx-o.bx,v.bz-o.bz)>95){v.state='gone';S.E=S.E.filter(e=>e.v!==v)}
    if(others.length<4&&S.t>1.2){const c=S.V.filter(v=>v.state!=='gone').map(v=>v.kind),nf=c.filter(k=>k==='fighter').length;let k=nf<1&&R()<.5?'fighter':R()<.6?'cargo':'bomber';if(!S.boss&&S.cleared>=S.nextBoss){k='airship'}spawn(k)}
  }
  function ignite(v){if(v.state==='burn'||v.state==='fall')return;v.state='burn';v.burn=v.kind==='fighter'?4.5:v.kind==='airship'?13:T.burn;emit('burn',v);if(v.kind!=='fighter'){S.cleared++;add(v.kind==='airship'?4000:300,v.kind==='airship'?'Airship destroyed':'Plane cleared',v.x,v.y+6,v.z,true);
    if(v.kind==='airship'){S.boss=null;S.wave++;S.saves++;S.nextBoss=S.cleared+6;p.hp=T.hp;for(const e of S.E)if(e.v===v&&e.hp>0){e.hp=0;v.crew=0}emit('bossdown',v)}}}
  function boom(v){v.state='fall';v.vx=between(-7,7);v.vy=2;emit('boom',v);if(p.on===v||p.mount&&p.last===v){p.mount=null;p.on=null;p.vy=13;p.vz+=9;hurt(30,v.x,v.z,'blast')}for(const e of S.E)if(e.v===v&&e.hp>0)e.hp=0}
  /* ---------- score ---------- */
  function add(n,label,x,y,z,flat){const m=1+Math.min(16,Math.max(0,S.combo-1))*.25,air=!flat&&!p.on&&!p.mount,q=Math.round(n*m*(air?2:1)/10)*10;S.score+=q;emit('points',{n:q,label:air?'Air '+label.toLowerCase():label,x,y,z,air});return q}
  function chain(){S.combo++;S.comboT=T.combo;S.maxCombo=Math.max(S.maxCombo,S.combo);if(S.combo%5===0)emit('combo',S.combo)}
  function damage(e,d,head,x,y,z){
    if(e.hp<=0)return;e.hp-=d;e.flash=1;emit('hit',{e,head,x,y,z});if(e.hp>0)return;
    const air=!p.on&&!p.mount;S.kills++;if(air){S.airKills++;p.boost=1}chain();p.focus=Math.min(1,p.focus+T.focus.kill);p.hp=Math.min(T.hp,p.hp+7);
    add(PTS[e.k]*(head?1.5:1),head?'Headshot':{sol:'Kill',jet:'Jetpack down',drone:'Drone',core:'Core destroyed'}[e.k],e.x,e.y+1.5,e.z);emit('kill',{e,air,head});
    if(e.v&&e.k==='sol'){e.v.crew--;if(e.v.crew<=0&&e.v.kind!=='airship')ignite(e.v)}
    if(e.k==='core')p.hp=Math.min(T.hp,p.hp+25);
    if(e.k==='core'&&!S.E.some(q=>q.k==='core'&&q.hp>0&&q.v===e.v))ignite(e.v);
  }
  function hurt(d,x,z,why){if(S.over||S.god||p.safe>0)return;p.hp-=d;p.rest=0;emit('hurt',{d,x,z,why});if(p.hp<=0){p.hp=0;end('shot')}}
  const end=k=>{if(!S.over){S.over=k;emit('over',k)}};
  /* ---------- enemies ---------- */
  function shootAt(e,speed,err,dmg){const y=e.y+(e.k==='core'?1.4:1.35),d=Math.hypot(p.x-e.x,p.y+1-y,p.z-e.z)||1,t=d/speed*.75,j=()=>(R()-.5)*err*d;let dx=p.x+p.vx*t+j()-e.x,dy=p.y+1+p.vy*t*.5+j()*.7-y,dz=p.z+p.vz*t+j()-e.z;const n=Math.hypot(dx,dy,dz)||1;dx/=n;dy/=n;dz/=n;S.B.push({x:e.x+dx*.9,y:y+dy*.9,z:e.z+dz*.9,vx:dx*speed,vy:dy*speed,vz:dz*speed,t:0,dmg,k:e.k});emit('bolt',e)}
  function foes(dt){
    const L=lv(),cool=S.t<4?.0:1;
    for(const e of S.E){if(e.hp<=0)continue;e.age+=dt;e.flash=Math.max(0,e.flash-dt*7);const d=Math.hypot(p.x-e.x,p.y+1-e.y,p.z-e.z);
      if(e.k==='sol'||e.k==='core'){const v=e.v;
        if(e.k==='sol'){e.wait-=dt;const mx=e.tx-e.lx,mz=e.tz-e.lz,m=Math.hypot(mx,mz);if(m>.2&&e.wait<0){const s=Math.min(m,2.6*dt),nx=e.lx+mx/m*s,nz=e.lz+mz/m*s,h=top(v,v.x+nx,v.z+nz),h0=top(v,v.x+e.lx,v.z+e.lz);if(h!==null&&h0!==null&&Math.abs(h-h0)<.8&&(p.on!==v||Math.hypot(v.x+nx-p.x,v.z+nz-p.z)>2.4||Math.hypot(v.x+nx-p.x,v.z+nz-p.z)>d)){e.lx=nx;e.lz=nz;e.walk+=s}else{e.tx=e.lx;e.tz=e.lz}}else if(e.wait<0){e.wait=between(1.5,4.5);[e.tx,e.tz]=spot(v);const q=Math.hypot(e.tx-e.lx,e.tz-e.lz);if(q>9){e.tx=e.lx+(e.tx-e.lx)/q*9;e.tz=e.lz+(e.tz-e.lz)/q*9}}}
        e.x=v.x+e.lx;e.z=v.z+e.lz;const h=top(v,e.x,e.z);e.y=e.k==='core'?(h===null?v.y:h)+(e.up||0)-1.4:e.ly===undefined||h===null?(h===null?v.y:h):lerp(e.y,h,1-Math.exp(-14*dt));e.ly=1;
        e.face=Math.atan2(p.x-e.x,p.z-e.z);
        if(d<(e.k==='core'?95:78)&&v.state!=='in'){e.fire-=dt*cool*Math.min(1.7,.8+L*.07)*(v===p.last?1:e.k==='core'?.8:d<45?.42:.2);if(e.fire<=0){if(e.burst<=0)e.burst=e.k==='core'?3:Math.min(4,2+Math.floor(L/5));shootAt(e,e.k==='core'?33:37+Math.min(12,L),e.k==='core'?.17:Math.max(.05,.16-L*.008),e.k==='core'?7:7);e.burst--;e.fire=e.burst>0?.16:e.k==='core'?between(3,5):between(2,3.8)}}
      }else if(e.k==='jet'){
        e.a+=dt*e.spin;const r=e.r+Math.sin(e.age*.8)*4,gx=p.x+Math.sin(e.a)*r,gz=p.z+Math.cos(e.a)*r-4,gy=Math.max(p.y+1,-22)+3.5+Math.sin(e.age*1.3+e.a)*3.2,ax=(gx-e.x)*2.1-e.vx*1.7,ay=(gy-e.y)*2.4-e.vy*1.9,az=(gz-e.z)*2.1-e.vz*1.7;e.vx+=ax*dt;e.vy+=ay*dt;e.vz+=az*dt;const n=Math.hypot(e.vx,e.vy,e.vz);if(n>24){e.vx*=24/n;e.vy*=24/n;e.vz*=24/n}e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt;e.face=Math.atan2(p.x-e.x,p.z-e.z);
        if(d<60){e.fire-=dt*cool;if(e.fire<=0){shootAt(e,34+Math.min(10,L),.09,6);e.burst=e.burst>0?e.burst-1:2;e.fire=e.burst>0?.2:between(1.9,3.2)}}
      }else{ // drones come straight for you
        const n=d||1,sp=Math.min(14,8+L*.35)*(e.age<1?.5:1),k=1-Math.exp(-2.6*dt);e.vx=lerp(e.vx,(p.x-e.x)/n*sp+Math.sin(e.age*3+e.id)*3,k);e.vy=lerp(e.vy,(p.y+1.2-e.y)/n*sp+Math.cos(e.age*2.4+e.id)*2,k);e.vz=lerp(e.vz,(p.z-e.z)/n*sp,k);e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt;
        if(d<1.9){e.hp=0;emit('pop',e);hurt(13,e.x,e.z,'drone')}
      }}
    S.E=S.E.filter(e=>e.hp>0&&!(e.v&&(e.v.state==='gone'||e.v.state==='fall')));
    const free=S.E.filter(e=>e.k==='jet').length,dr=S.E.filter(e=>e.k==='drone').length;
    if((S.jetT-=dt)<0){S.jetT=between(9,14)/Math.min(2,.8+L*.08);if(free<Math.min(5,Math.floor(L/2)))for(let i=0;i<(L>6?2:1);i++){const a=R()*6.3;S.E.push({id:S.id++,k:'jet',x:p.x+Math.sin(a)*70,y:p.y+between(-8,26),z:p.z+Math.cos(a)*70,vx:0,vy:0,vz:0,a,spin:between(.25,.55)*(R()<.5?-1:1),r:between(13,21),hp:HP.jet,fire:between(2,3.5),burst:0,flash:0,face:0,age:0,walk:0});emit('jet')}}
    const lazy=p.on&&p.since>16;if((S.droneT-=dt*(lazy?2.4:1))<0){S.droneT=between(11,17)/Math.min(1.9,.8+L*.06);if(dr<4&&L>1.35){const n=Math.min(4,1+Math.floor(L/4)+(lazy?1:0)),a=R()*6.3;for(let i=0;i<n;i++)S.E.push({id:S.id++,k:'drone',x:p.x+Math.sin(a+i*.18)*60,y:p.y+between(4,24),z:p.z+Math.cos(a+i*.18)*60,vx:0,vy:0,vz:0,hp:HP.drone,flash:0,face:0,age:0,fire:0,burst:0});emit('drones',n)}}
    for(const b of S.B){b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const dx=b.x-p.x,dz=b.z-p.z,dy=b.y-clamp(b.y,p.y+.35,p.y+1.65);if(dx*dx+dy*dy+dz*dz<.36){b.t=9;hurt(b.dmg,b.x-b.vx,b.z-b.vz,'bolt')}else if(b.t>.12&&(b.n=(b.n||0)+1)%3===0)for(const v of S.V)if(inside(v,b.x,b.y,b.z)){b.t=9;emit('spark',{x:b.x,y:b.y,z:b.z,k:1});break}}
    S.B=S.B.filter(b=>b.t<4.5);
  }
  /* ---------- you ---------- */
  const look=()=>[-Math.sin(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),-Math.cos(p.yaw)*Math.cos(p.pitch)];S.look=look;
  const eye=()=>[p.x,p.y+T.eye,p.z];
  function aimHook(){ // the best place to grab near where you are looking
    if(p.mount)return null;const [dx,dy,dz]=look(),[ex,ey,ez]=eye();let best=null,bs=1e9;
    for(const v of S.V){if(v===p.on||v.state==='fall'||v.state==='gone')continue;for(const [lx,lz] of sh(v).grabs){const x=v.x+lx,z=v.z+lz,h=top(v,x,z);if(h===null)continue;const ax=x-ex,ay=h+1.1-ey,az=z-ez,d=Math.hypot(ax,ay,az);if(d>T.hook.range||d<5)continue;const c=Math.acos(clamp((ax*dx+ay*dy+az*dz)/d,-1,1));if(c>T.hook.cone)continue;let q=c*60+d*.22+(v.state==='burn'?25:0);if(q<bs&&ey<h){let t=.3;while(t<.9&&!inside(v,ex+ax*t,ey+ay*t,ez+az*t))t+=.15;if(t<.9)q+=14}if(q<bs){bs=q;best={v,lx,lz,d}}}}
    return best}
  S.aimHook=aimHook;
  S.hook=()=>{if(S.over)return;if(p.hook){p.hook=null;p.hookCd=.35;return emit('unhook')}if(p.hookCd>0)return emit('no');const g=aimHook();if(!g)return emit('no');p.hook={v:g.v,lx:g.lx,lz:g.lz,t:0};if(p.on){p.on=null;p.vy=5;p.air=9}emit('hook',g)};
  S.jump=()=>{p.buf=T.buffer};
  S.reload=()=>{if(!p.reload&&p.ammo<T.gun.mag&&!p.mount){p.reload=T.gun.reload;emit('reload')}};
  S.use=()=>{if(S.over)return;if(p.mount){p.mount=null;return emit('dismount')}const v=p.on;if(v&&v.turret&&v.turret.ammo>0&&Math.hypot(p.x-v.x-v.turret.lx,p.z-v.z-v.turret.lz)<3.2){p.mount=v.turret;p.reload=0;emit('mount',v)}};
  S.canUse=()=>{const v=p.on;return!!(v&&!p.mount&&v.turret&&v.turret.ammo>0&&Math.hypot(p.x-v.x-v.turret.lx,p.z-v.z-v.turret.lz)<3.2)};
  function leap(){const wasOn=p.on;p.vy=T.jump+(wasOn?Math.max(0,wasOn.vy)*.6:0);if(wasOn){p.vx+=wasOn.vx*.6;p.vz+=wasOn.vz*.6}p.on=null;p.air=9;p.buf=0;emit('jump')}
  function land(v,h){
    p.dip=clamp(-p.vy*.024,0,.5);const hard=-p.vy;p.on=v;p.y=h;p.vy=0;p.boost=1;p.hook=null;p.vx-=v.vx;p.vz-=v.vz;p.air=0;if(v!==p.last){p.since=0;S.planes++;if(S.t>1){chain();add(v.kind==='fighter'?250:120,v.kind==='fighter'?'Fighter ridden':'New plane',v.x,h+3,v.z-4,true)}}v.seen=true;p.last=v;emit('land',{v,hard})}
  function steer(wx,wz,sp,a,dt){const dx=wx*sp-p.vx,dz=wz*sp-p.vz,d=Math.hypot(dx,dz),m=Math.min(d,a*dt);if(d>1e-6){p.vx+=dx/d*m;p.vz+=dz/d*m}}
  function you(dt){
    const I=S.in;let f=I.f,r=I.r;const n=Math.max(1,Math.hypot(f,r));f/=n;r/=n;const s=Math.sin(p.yaw),c=Math.cos(p.yaw),wx=-s*f+c*r,wz=-c*f-s*r;
    p.safe=Math.max(0,(p.safe||0)-dt);p.buf-=dt;p.hookCd=Math.max(0,p.hookCd-dt);p.dip*=Math.exp(-9*dt);p.since+=dt;p.rest+=dt;if(p.rest>T.rest&&p.hp<T.hp)p.hp=Math.min(T.hp,p.hp+T.regen*dt);
    if(p.mount){const v=p.last;p.x=v.x+p.mount.lx;p.z=v.z+p.mount.lz;const h=top(v,p.x,p.z);p.y=(h===null?v.y:h)+.9;p.vx=p.vz=p.vy=0;if(p.buf>0||p.mount.ammo<=0||v.state==='fall'){p.mount=null;p.on=v;p.y=h===null?p.y:h;if(p.buf>0)leap();emit('dismount')}return}
    if(p.on){
      const v=p.on;p.x+=v.dx;p.z+=v.dz;p.air=0;steer(wx,wz,T.run*(I.aim?.6:1),T.accel,dt);
      const go=(nx,nz)=>{const h=top(v,nx,nz);if(h===null){p.x=nx;p.z=nz;p.y+=v.dy;p.on=null;p.vx+=v.vx;p.vz+=v.vz;p.vy=0;return true}if(h>p.y+(v.kind==='airship'?1.8:1.0))return false;p.x=nx;p.z=nz;if(h<p.y-1.3){p.on=null;p.vy=0;return true}p.y=h;return true};
      const nx=p.x+p.vx*dt,nz=p.z+p.vz*dt;if(!go(nx,nz)&&p.on&&!go(nx,p.z)&&!go(p.x,nz)){p.vx*=.5;p.vz*=.5;const h=top(v,p.x,p.z);if(h!==null)p.y=h}
      p.step+=Math.hypot(p.vx,p.vz)*dt;if(p.step>2.9&&p.on){p.step=0;emit('step')}
      if(p.buf>0)leap();return}
    p.air+=dt;const h=p.hook;
    if(p.buf>0){if(p.air<T.coyote&&p.vy<=0&&!h)leap();else if(h){p.hook=null;p.hookCd=T.hook.cd*.5;p.vy=Math.max(p.vy,0)+6.5;p.buf=0;emit('jump')}else if(p.boost>0){p.boost--;p.buf=0;p.vy=Math.max(p.vy*.3,0)+T.boost;p.vx+=(wx||wz?wx:-s)*T.push;p.vz+=(wx||wz?wz:-c)*T.push;emit('boost')}}
    if(h){h.t+=dt;const x=h.v.x+h.lx,z=h.v.z+h.lz,q=top(h.v,x,z),y=(q===null?h.v.y:q)+1.6,dx=x-p.x,dy=y-(p.y+.9),dz=z-p.z,d=Math.hypot(dx,dy,dz)||1;h.x=x;h.y=y-.8;h.z=z;const a=T.hook.pull*dt;p.vx+=dx/d*a;p.vy+=dy/d*a+T.g*dt*.92;p.vz+=dz/d*a;const drag=Math.exp(-1.5*dt);p.vx*=drag;p.vy*=drag;p.vz*=drag;const m=Math.hypot(p.vx,p.vy,p.vz);if(m>T.hook.max){p.vx*=T.hook.max/m;p.vy*=T.hook.max/m;p.vz*=T.hook.max/m}
      if(d<3||h.t>T.hook.time||h.v.state==='fall'){p.hook=null;p.hookCd=T.hook.cd;p.boost=1;if(d<5){p.vx=p.vx*.1+h.v.vx;p.vz=p.vz*.1+h.v.vz;p.vy=3.6;p.calm=.55}emit('unhook')}}
    else{const sp=Math.hypot(p.vx,p.vz);p.calm=Math.max(0,(p.calm||0)-dt);steer(wx,wz,Math.max(T.run,Math.min(sp,T.airMax)),wx||wz?T.air:1.5,dt)}
    const oy=p.y,ox=p.x,oz=p.z;p.vy-=T.g*dt;p.vy=Math.max(p.vy,-42);p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
    for(const v of S.V){if(v.state==='fall'||v.state==='gone')continue;const q=top(v,p.x,p.z);if(q===null)continue;const b=bot(v,p.x,p.z);
      if(p.vy-v.vy<=0&&p.y<=q&&oy>=q-v.dy-1.1&&!(h&&h.v!==v&&h.t<.25)){land(v,q);return}
      if(!h&&p.y<q-.15&&p.y+1.75>b){ // the side or the belly of it
        if(q-p.y<1.9&&p.vy<4&&(p.vx*p.vx+p.vz*p.vz>4)){p.y=q;p.vy=Math.min(p.vy,0);land(v,q);emit('mantle');return}
        const w=top(v,ox,oz);if(w===null||oy>w||oy+1.75<bot(v,ox,oz)){p.x=ox+v.dx;p.z=oz+v.dz;p.vx*=-.15;p.vz*=-.15;if(p.y+1.75>b&&oy+1.75<=b+.3){p.vy=Math.min(p.vy,-1);p.y=oy}}else{p.y=b-1.8;p.vy=Math.min(p.vy,-1)}}}
    let low=1e9;for(const v of S.V)if(v.state!=='fall'&&v.state!=='gone')low=Math.min(low,v.y);if(p.y<low-T.fall||p.y<-120)rescue();
  }
  function rescue(){ // the first falls cost you your combo, not the run
    const l=S.V.filter(v=>v.state==='hold'&&v.kind!=='fighter').sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)),v=l[0];if(S.saves<1||!v)return end('fell');
    S.saves--;const [lx,lz]=sh(v).spots.slice().sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))[0];p.x=v.x+lx;p.z=v.z+lz;p.y=top(v,p.x,p.z)+7;p.vx=p.vy=p.vz=0;p.hook=null;p.hookCd=0;p.boost=1;p.last=v;p.since=0;p.safe=2.5;v.seen=true;S.combo=0;S.comboT=0;emit('rescue',S.saves)}
  function ray(ox,oy,oz,dx,dy,dz,wide){ // first thing in the way: an enemy, or a plane
    let best=null,bd=170;const ball=(e,x,y,z,r,head)=>{const ax=x-ox,ay=y-oy,az=z-oz,t=ax*dx+ay*dy+az*dz;if(t<.5||t>bd)return;const q=ax*ax+ay*ay+az*az-t*t,R2=r+t*wide;if(q<R2*R2){best={e,head,t};bd=t}};
    for(const e of S.E){if(e.hp<=0)continue;if(e.k==='drone')ball(e,e.x,e.y,e.z,.85);else if(e.k==='core')ball(e,e.x,e.y+1.4,e.z,1.75);else{ball(e,e.x,e.y+.55,e.z,.48);ball(e,e.x,e.y+1.1,e.z,.5);ball(e,e.x,e.y+1.68,e.z,.27,true)}}
    const lim=Math.min(bd-(best?1.4:0),130);let hit=null;for(let t=1.2;t<lim&&!hit;t+=.9)for(const v of S.V)if(v!==p.last||t>2)if(inside(v,ox+dx*t,oy+dy*t,oz+dz*t)){hit={v,t};break}
    return hit?hit:best}
  S.ray=ray;
  function gun(dt){
    p.fire-=dt;if(p.reload>0&&(p.reload-=dt)<=0){p.reload=0;p.ammo=T.gun.mag;emit('loaded')}
    if(!S.in.shoot||p.fire>0||p.reload>0)return;const m=p.mount,g=m?T.cannon:T.gun;if(!m&&p.ammo<=0)return S.reload();p.fire=g.rate;m?m.ammo--:p.ammo--;
    let [dx,dy,dz]=look();const [ox,oy,oz]=eye(),sp=m?.002:T.gun.spread*(S.in.aim?.3:p.on?1:1.25);dx+=(R()-.5)*sp*2;dy+=(R()-.5)*sp*2;dz+=(R()-.5)*sp*2;const n=Math.hypot(dx,dy,dz);dx/=n;dy/=n;dz/=n;
    const h=ray(ox,oy,oz,dx,dy,dz,.0055),t=h?h.t:120,x=ox+dx*t,y=oy+dy*t,z=oz+dz*t;emit('shot',{x,y,z,hit:!!h,big:!!m});
    if(h&&h.e)damage(h.e,g.dmg*(h.head?2.1:1),h.head,x,y,z);else if(h)emit('spark',{x,y,z});
    if(m&&h){emit('blast',{x,y,z});for(const e of S.E)if(e!==h.e&&Math.hypot(e.x-x,e.y+1-y,e.z-z)<g.splash)damage(e,g.dmg*.6,false,e.x,e.y+1,e.z)}
    if(!m&&p.ammo<=0)S.reload();
  }
  /* ---------- one step ---------- */
  S.step=dt=>{ // dt is real time. aiming in mid-air slows everything else
    if(S.over)return 0;const slow=S.in.aim&&!p.on&&!p.mount&&p.focus>0&&!S.tired;S.tired=S.tired?p.focus<.22:p.focus<=0;
    p.focus=clamp(p.focus+(slow?-T.focus.drain:T.focus.fill)*dt,0,1);S.slow=lerp(S.slow,slow?T.focus.scale:1,1-Math.exp(-14*dt));S.slowing=slow;const d=dt*S.slow;S.t+=d;
    planes(d);you(d);if(S.over)return d;gun(d*(slow?1.7:1));foes(d);
    if(S.combo>0&&(S.comboT-=d)<0){S.comboT=1.1;S.combo=Math.max(0,S.combo-(S.combo>8?2:1));if(S.combo===0)emit('dropped')}
    return d};
  const v0=plane('cargo',0,0,0);v0.state='hold';v0.seen=true;crew(v0,2);p.last=v0;{const s=SH.cargo.start;p.x=s[0];p.z=s[1];p.y=top(v0,p.x,p.z)+2.5;for(const e of S.E){const q=SH.cargo.spots.slice().sort((a,b)=>a[1]-b[1]);[e.lx,e.lz]=q[(q.length*(.05+R()*.2))|0];e.tx=e.lx;e.tz=e.lz}}
  return S}
return{T,make,clamp,lerp};
})();
if(typeof module!=='undefined')module.exports=SIM;
