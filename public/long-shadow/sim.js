/* Long Shadow: the rules. An endless desert, a board, and a sun that kills you. No pictures or sound in here.
   Forward is -z, the way the giants walk. Units are metres and seconds. */
const SIM=(()=>{
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,sin=Math.sin,cos=Math.cos,sqrt=Math.sqrt,hyp=Math.hypot;
const T={g:22,jump:10.5,day:140,night:36,storm:26,hook:{range:85,speed:52,time:2.6,cd:.22},combo:6.5,glide:2.4,cool:7,cap:54};
/* the dunes. the same sums run on the graphics card, so what you see is what you ride */
function H(x,z){
  const sw=20*sin(x*.0031+1.1)*sin(z*.0027+.4),a=.62+.38*sin(x*.0047+z*.0021+2.);
  const p=z*.066+x*.018+1.9*sin(x*.0113+.7)+.9*sin(z*.0081+x*.0197),q=p+.55*cos(p),s=sin(q*.5),r=1-sqrt(s*s+.012);
  const p2=z*.17-x*.06+1.3*sin(x*.029),s2=sin(p2*.5);return sw+17*a*r+2.6*(1-sqrt(s2*s2+.03))}
const GLSL=`float H(vec2 v){float x=v.x,z=v.y;float sw=20.*sin(x*.0031+1.1)*sin(z*.0027+.4),a=.62+.38*sin(x*.0047+z*.0021+2.);
  float p=z*.066+x*.018+1.9*sin(x*.0113+.7)+.9*sin(z*.0081+x*.0197),q=p+.55*cos(p),s=sin(q*.5),r=1.-sqrt(s*s+.012);
  float p2=z*.17-x*.06+1.3*sin(x*.029),s2=sin(p2*.5);return sw+17.*a*r+2.6*(1.-sqrt(s2*s2+.03));}`;
const grad=(x,z)=>[(H(x+.4,z)-H(x-.4,z))/.8,(H(x,z+.4)-H(x,z-.4))/.8];
/* giants are built from blocks: [x, y, z, half width, half height, half length, material, taper]. y 0 is the underside of the hull */
const KINDS={
  barge:{clear:21,speed:6.6,legs:3,w:13,stride:24,blocks:[[0,3,0,11,3,30,1,0],[0,7,0,13,1.6,32,0,.05],[0,.2,0,7,1.2,22,1,0],[0,9.4,-24,8,1.2,6,0,.12],[0,13.6,-24.5,6,3.2,4.6,0,.2],[0,17.6,-24.5,4.4,.9,3.6,1,.1],[-10.6,9,8,1.2,.7,7,0,.15],[10.6,9,8,1.2,.7,7,0,.15],[-10.6,9,-10,1.2,.7,5,0,.15],[10.6,9,-10,1.2,.7,5,0,.15],[0,9.2,27,7,.7,2.6,1,.1]],
    cells:[[0,8.6,14,0],[0,-1,4,1],[0,8.6,-8,0],[6.5,8.6,24,0],[-6,8.6,-14,0]],guns:[[-7,8.6,20],[7,8.6,2],[0,-1,-15,1],[-7,8.6,-4]]},
  spire:{clear:30,speed:5.6,legs:2,w:15,stride:26,blocks:[[0,3,0,13,3,15,1,0],[0,7.2,0,15.5,1.8,17,0,.06],[0,.2,0,8,1.4,9,1,0],[0,11.5,-3,10.5,2.5,10.5,0,.14],[0,16,-3,7.6,2,7.6,1,.1],[0,21,-3,5.8,3.2,5.8,0,.2],[0,26.5,-3,3.6,2.4,3.6,0,.25],[-12.5,10.2,11,1.4,1.6,4,0,.2],[12.5,10.2,11,1.4,1.6,4,0,.2]],
    cells:[[0,9,12.4,0],[0,-1.2,0,1],[8.6,14,-3,0],[-8.6,14,-3,0],[0,28.9,-3,0]],guns:[[8,9,13],[-8,9,13],[0,-1.2,6.5,1],[0,18,3]]},
  train:{clear:24,speed:7.6,legs:4,w:11,stride:26,blocks:[[0,3,-28,10,3,20,1,0],[0,3,20,10,3,24,1,0],[0,6.8,-28,11.6,1.6,21.5,0,.05],[0,6.8,20,11.6,1.6,25.5,0,.05],[0,4,-6,5,1.6,4,1,0],[0,10.6,-40,7.4,2.4,6,0,.14],[0,14.4,-40,5,1.6,4.2,0,.2],[0,10,36,7,1.8,6,0,.15],[-9.4,8.8,14,1.1,.7,8,0,.15],[9.4,8.8,14,1.1,.7,8,0,.15],[0,.1,20,6,1.1,16,1,0]],
    cells:[[0,8.4,-24,0],[0,8.4,22,0],[0,-1,20,1],[0,-.2,-28,1],[5,8.4,6,0],[-5,8.4,-14,0]],guns:[[-6,8.4,28],[6,8.4,14],[0,8.4,-31],[0,-1,10,1]]}
};
for(const k in KINDS){const K=KINDS[k];K.box=K.blocks.reduce((b,[x,y,z,w,h,d])=>[Math.min(b[0],x-w),Math.min(b[1],y-h),Math.min(b[2],z-d),Math.max(b[3],x+w),Math.max(b[4],y+h),Math.max(b[5],z+d)],[1e9,1e9,1e9,-1e9,-1e9,-1e9]);
  // the big blocks throw the shade you can see from far away
  K.big=K.blocks.filter(([,,,w,h,d])=>w*h*d>90).sort((a,b)=>b[3]*b[4]*b[5]-a[3]*a[4]*a[5]).slice(0,k==='barge'?3:4);
  K.legsAt=[];for(let i=0;i<K.legs;i++){const z=lerp(K.box[2]*.72,K.box[5]*.72,K.legs===1?.5:i/(K.legs-1));for(const s of[-1,1])K.legsAt.push({x:s*(K.w-1),y:2.4,z,s,off:((i+(s>0?1:0))%2)*.5+i*.04})}}
const PTS={skim:150,kite:200,gun:200,cell:500};
function make(R=Math.random){
  const rnd=(a,b)=>a+(b-a)*R(),pick=a=>a[R()*a.length|0];
  const p={x:0,y:0,z:0,vx:0,vy:0,vz:-9,yaw:0,pitch:-.08,on:'sand',heat:0,shade:true,glide:T.glide,air:0,airT:0,hook:null,cd:0,buf:0,imm:0,since:0,lean:0,hold:false,trail:0};
  const S={T,p,t:0,G:[],E:[],B:[],F:[],rocks:[],out:[],score:0,combo:0,comboT:0,maxCombo:0,kills:0,giants:0,cells:0,dist:0,day:1,u:.05,night:0,storm:0,stormAt:2,stormT:0,sun:{x:0,y:1,z:0},sunK:1,over:null,id:1,in:{f:0,r:0,glide:false},skimT:16,kiteT:34,slow:1,hit:0,cause:'sun',idle:0,H,best:0};
  const emit=(k,v)=>S.out.push([k,v]);const lv=()=>S.day+S.t/150+S.giants*.18;S.lv=lv;
  /* ---------- sun ---------- */
  function sky(dt){
    if(S.night>0){S.night-=dt;S.sunK=0;const m=hyp(.5,.55,.65);S.sun={x:-.5/m,y:.55/m,z:-.65/m};if(S.night<=0){S.night=0;S.u=0;S.day++;S.stormAt=rnd(.3,.62);add(1000+S.day*500,'Survived the night',null,1);emit('day',S.day)}}
    else{if(!S.demo)S.u+=dt/T.day;const a=Math.PI*clamp(S.u,0,1),e=(11+53*sin(a))*Math.PI/180,x=cos(a),z=-.42,m=hyp(x,z);S.sun={x:x/m*cos(e),y:sin(e),z:z/m*cos(e)};
      if(S.u>S.stormAt&&!S.stormT){S.stormT=T.storm;S.stormAt=9;emit('storm')}
      if(S.u>=1){S.night=T.night;S.stormT=0;emit('night')}}
    if(S.stormT>0){S.stormT-=dt;if(S.stormT<=0){S.stormT=0;emit('stormEnd')}}
    S.storm=lerp(S.storm,S.stormT>2?1:0,1-Math.exp(-.75*dt));
    S.sunK=S.night>0?0:clamp(Math.min(S.u/.035,(1-S.u)/.035),0,1)*(1-clamp(S.storm*1.3,0,1))}
  /* ---------- shade: exactly what the shadows on the sand show ---------- */
  function rayBox(ox,oy,oz,dx,dy,dz,b){let a=0,c=1e9;for(const [o,d,l,h] of[[ox,dx,b[0],b[3]],[oy,dy,b[1],b[4]],[oz,dz,b[2],b[5]]]){if(Math.abs(d)<1e-6){if(o<l||o>h)return false;continue}let t=(l-o)/d,u=(h-o)/d;if(t>u)[t,u]=[u,t];a=Math.max(a,t);c=Math.min(c,u);if(a>c)return false}return true}
  function shaded(x,y,z){const s=S.sun;if(s.y<.02)return'night';
    for(const g of S.G){const K=KINDS[g.kind],b=K.box,ox=x-g.x,oy=y-g.y,oz=z-g.z;if(!rayBox(ox,oy,oz,s.x,s.y,s.z,b))continue;for(const [bx,by,bz,w,h,d] of K.blocks)if(rayBox(ox,oy,oz,s.x,s.y,s.z,[bx-w,by-h,bz-d,bx+w,by+h,bz+d]))return'giant'}
    for(const r of S.rocks){const c=cos(r.a),q=sin(r.a),ox=x-r.x,oz=z-r.z,lx=c*ox-q*oz,lz=q*ox+c*oz,dx=c*s.x-q*s.z,dz=q*s.x+c*s.z;if(rayBox(lx,y-r.y,lz,dx,s.y,dz,[-r.w,-8,-r.d,r.w,r.h,r.d]))return'rock'}
    let t=2;for(let i=0;i<34&&t<330;i++){const h=y+s.y*t-H(x+s.x*t,z+s.z*t);if(h<0)return'dune';if(y+s.y*t>40)break;t+=Math.max(1.4,h*.85)}return null}
  S.shaded=shaded;
  /* ---------- giants ---------- */
  const under=(x,z)=>(H(x,z)*2+H(x+16,z)+H(x-16,z)+H(x,z+24)+H(x,z-24))/6;
  function giant(x,z,kind){
    const K=KINDS[kind],n=Math.min(K.cells.length,2+Math.floor(lv()/2.2)),m=Math.min(K.guns.length,Math.floor(lv()*.8)),g={id:S.id++,kind,x,z,bx:x,y:under(x,z)+K.clear,vx:0,vy:0,vz:-K.speed,speed:K.speed,state:'walk',t:rnd(0,50),dist:rnd(0,60),cells:[],dead:0,ph:rnd(0,6)};
    K.cells.slice(0,n).forEach(([lx,ly,lz,b])=>g.cells.push(foe({k:'cell',g,lx,ly,lz,belly:b,up:b?-1.3:1.5})));K.guns.slice(0,m).forEach(([lx,ly,lz,b])=>foe({k:'gun',g,lx,ly,lz,belly:b,up:b?-.9:1,fire:rnd(2,4)}));S.G.push(g);place(g);return g}
  function foe(o){const e=Object.assign({id:S.id++,x:0,y:0,z:0,vx:0,vy:0,vz:0,hp:1,age:0,fire:rnd(2,3.5),burst:0},o);S.E.push(e);return e}
  function place(g){for(const e of S.E)if(e.g===g){e.x=g.x+e.lx;e.y=g.y+e.ly+e.up;e.z=g.z+e.lz}}
  // feet: planted while they carry, lifted while they swing
  function foot(g,l){const K=KINDS[g.kind],c=g.dist/(K.stride/.65)+l.off,ph=c-Math.floor(c),st=K.stride,zr=ph<.65?lerp(-st/2,st/2,ph/.65):lerp(st/2,-st/2,(ph-.65)/.35),x=g.x+l.x+l.s*9,z=g.z+l.z+zr,u=ph<.65?0:sin((ph-.65)/.35*Math.PI);return{x,z,y:H(x,z)+u*7,up:u,ph}}
  S.foot=foot;S.KINDS=KINDS;
  function giants(dt){
    for(const g of S.G){const K=KINDS[g.kind],oy=g.y,ox=g.x;g.t+=dt;
      if(g.state==='walk'){g.dist+=g.speed*dt;g.z-=g.speed*dt;g.x=g.bx+sin(g.t*.05+g.ph)*14;g.y=lerp(g.y,under(g.x,g.z)+K.clear+sin(g.dist/K.stride*8)*.35,1-Math.exp(-1.4*dt));g.vz=-g.speed;
        for(const l of K.legsAt){const f=foot(g,l),k=l.x+'/'+l.z,was=(g.ft=g.ft||{})[k];if(was!==undefined&&was>.65&&f.ph<=.65){emit('thud',{x:f.x,y:f.y,z:f.z});if(hyp(f.x-p.x,f.z-p.z)<4.2&&p.y<f.y+7&&!(p.imm>0)){const a=Math.atan2(p.x-f.x,p.z-f.z);p.vx+=sin(a)*16;p.vz+=cos(a)*16;p.vy=9;p.on=null;burn(.16,'crushed',f)}}g.ft[k]=f.ph}}
      else{g.dead+=dt;const fl=under(g.x,g.z)-1;g.vz=Math.min(0,g.vz+5*dt);g.z+=g.vz*dt;if(g.y>fl&&!g.down){g.fall=(g.fall||0)+7*dt;g.y-=g.fall*dt;if(g.y<=fl){g.y=fl;g.down=1;emit('crash',g)}}else g.y-=1.15*dt}
      g.vy=(g.y-oy)/dt;g.vx=(g.x-ox)/dt;place(g)}
    S.G=S.G.filter(g=>{const gone=g.z>p.z+300||Math.abs(g.x-p.x)>620||g.z<p.z-900||g.dead&&g.y<under(g.x,g.z)-24;if(gone){S.E=S.E.filter(e=>e.g!==g);if(p.on===g)p.on=null}return!gone});
    // there is always another one within reach
    const live=S.G.filter(g=>g.state==='walk'),ahead=live.filter(g=>hyp(g.x-p.x,g.z-p.z)<215&&g.z<p.z+40);
    if(ahead.length<1||live.length<4){for(let i=0;i<12;i++){const first=ahead.length<1,a=first?rnd(-.75,.75):rnd(-1.1,1.1),d=first?rnd(140,185):rnd(210,430),x=p.x-sin(a)*d,z=p.z-cos(a)*d;if(S.G.some(g=>hyp(g.x-x,(g.z-z)*.7)<78))continue;giant(x,z,S.giants+S.day<2?'barge':pick(['barge','barge','spire','spire','train']));break}}
  }
  // the floor under your board, and the walls in front of it
  function floor(g,x,y,z){let f=null;const ox=x-g.x,oz=z-g.z;for(const [bx,by,bz,w,h,d] of KINDS[g.kind].blocks)if(Math.abs(ox-bx)<=w&&Math.abs(oz-bz)<=d){const t=g.y+by+h;if(t<=y+1.3&&(f===null||t>f))f=t}return f}
  function solid(g,x,y,z){const ox=x-g.x,oz=z-g.z;for(const [bx,by,bz,w,h,d] of KINDS[g.kind].blocks)if(Math.abs(ox-bx)<w+.35&&Math.abs(oz-bz)<d+.35&&y+1.7>g.y+by-h&&y+1.3<g.y+by+h)return true;return false}
  S.floor=floor;
  // where the nearest shade falls on the sand
  S.shelter=()=>{if(S.sunK<.05)return null;const s=S.sun;let b=null,bd=1e9;for(const g of S.G){if(g.state!=='walk')continue;let x=g.x,z=g.z;for(let i=0;i<4;i++){const k=(g.y+4-H(x,z))/s.y;x=g.x-s.x*k;z=g.z-s.z*k}const d=hyp(x-p.x,z-p.z);if(d<bd&&d<420){bd=d;b={x,z,y:H(x,z),d,g}}}return b};
  /* ---------- score ---------- */
  const mult=()=>1+Math.min(18,Math.max(0,S.combo-1))*.25;S.mult=mult;
  function add(n,label,at,flat){const q=Math.round(n*(flat?1:mult())/10)*10;S.score+=q;emit('points',{n:q,label,x:at?at.x:p.x,y:at?at.y+1.5:p.y+3,z:at?at.z:p.z})}
  function chain(n=1){S.combo+=n;S.comboT=T.combo;S.maxCombo=Math.max(S.maxCombo,S.combo);if(S.combo%5===0)emit('combo',S.combo)}
  function burn(d,why,at){if(S.over||S.god)return;p.heat+=d;S.cause=why;emit('hurt',{d,why,x:at?at.x:p.x,z:at?at.z:p.z});check()}
  const check=()=>{if(p.heat>=1&&!S.over){p.heat=1;S.over=S.cause==='sun'?'sun':'raiders';emit('over',S.over)}};
  function smash(e){
    e.hp=0;S.kills++;chain();S.hit=.07;p.cd=.12;p.glide=T.glide;p.heat=Math.max(0,p.heat-(e.k==='cell'?.2:.12));
    if(e.k==='cell'){const g=e.g;S.cells++;add(PTS.cell,'Power cell',e);emit('cell',e);if(!g.cells.some(c=>c.hp>0))topple(g)}else{add(PTS[e.k],{skim:'Raider down',kite:'Kite down',gun:'Gun destroyed'}[e.k],e);emit('kill',e)}
    const s=hyp(p.vx,p.vz)||1,k=e.belly?26:20;p.vx=p.vx/s*k;p.vz=p.vz/s*k;p.vy=e.belly?-3:e.k==='cell'||e.k==='gun'?10:12;p.on=null;p.air=0}
  function topple(g){g.state='fall';g.dead=0;S.giants++;p.heat=0;p.imm=T.cool;add(2500+S.giants*250,'Giant down',{x:g.x,y:g.y+12,z:g.z});emit('giant',g);for(const e of S.E)if(e.g===g&&e.hp>0){e.hp=0;emit('pop',e)}}
  /* ---------- raiders ---------- */
  function shoot(e,sp,err,dmg){const d=hyp(p.x-e.x,p.y+1-e.y,p.z-e.z)||1,t=d/sp*.8,j=()=>(R()-.5)*err*d;let dx=p.x+p.vx*t+j()-e.x,dy=p.y+1+p.vy*t*.4+j()*.6-e.y,dz=p.z+p.vz*t+j()-e.z;const n=hyp(dx,dy,dz)||1;S.B.push({x:e.x,y:e.y,z:e.z,vx:dx/n*sp,vy:dy/n*sp,vz:dz/n*sp,t:0,dmg});emit('bolt',e)}
  function foes(dt){
    const L=lv(),dark=S.night>0||S.storm>.5;
    for(const e of S.E){if(e.hp<=0||e.k==='cell')continue;e.age+=dt;const held=p.hook&&p.hook.e===e;if(held){const k=Math.exp(-5*dt);e.vx*=k;e.vy*=k;e.vz*=k;e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt;continue}const dx=p.x-e.x,dy=p.y+1-e.y,dz=p.z-e.z,d=hyp(dx,dy,dz)||1;
      if(e.k==='gun'){if(d<78&&(e.belly?p.y<e.y:p.y>e.y-9)){e.fire-=dt;if(e.fire<=0){shoot(e,38,.10,.055);e.burst=e.burst>0?e.burst-1:2;e.fire=e.burst>0?.22:rnd(2.4,4)}}}
      else if(e.k==='skim'){
        e.a+=dt*e.spin;const r=e.r,gx=p.x+p.vx*.5+sin(e.a)*r,gz=p.z+p.vz*.5+cos(e.a)*r,ax=(gx-e.x)*1.9-(e.vx-p.vx*.92)*1.6,az=(gz-e.z)*1.9-(e.vz-p.vz*.92)*1.6;e.vx+=ax*dt;e.vz+=az*dt;const n=hyp(e.vx,e.vz);if(n>58){e.vx*=58/n;e.vz*=58/n}e.x+=e.vx*dt;e.z+=e.vz*dt;const gy=Math.max(H(e.x,e.z)+2.6,Math.min(p.y+2,H(e.x,e.z)+34))+sin(e.age*2+e.id)*.6;e.y=lerp(e.y,gy,1-Math.exp(-4*dt));e.y=Math.max(e.y,H(e.x,e.z)+1.6);
        if(d<62){e.fire-=dt;if(e.fire<=0){shoot(e,44+Math.min(12,L),Math.max(.05,.12-L*.006),.06);e.burst=e.burst>0?e.burst-1:Math.min(4,1+Math.floor(L/3));e.fire=e.burst>0?.17:rnd(2.2,3.8)}}}
      else{ // kites circle high up, then fall on you
        e.fire-=dt;if(e.dive>0){e.dive-=dt;const w=1-Math.exp(-2.2*dt),sp=44+Math.min(10,L);e.vx=lerp(e.vx,dx/d*sp+p.vx*.35,w);e.vy=lerp(e.vy,dy/d*sp,w);e.vz=lerp(e.vz,dz/d*sp+p.vz*.35,w);if(d<2.4){e.dive=0;e.fire=rnd(4,6);e.vy=22;burn(.13,'raiders',e);p.vy+=3}if(e.y<H(e.x,e.z)+1){e.dive=0;e.fire=rnd(3,5);e.vy=20}}
        else{e.a+=dt*.9;const gx=p.x+p.vx*.6+sin(e.a)*24,gz=p.z+p.vz*.6+cos(e.a)*24,gy=p.y+27;e.vx=lerp(e.vx,(gx-e.x)*1.7+p.vx,1-Math.exp(-2.4*dt));e.vy=lerp(e.vy,(gy-e.y)*1.6,1-Math.exp(-2.4*dt));e.vz=lerp(e.vz,(gz-e.z)*1.7+p.vz,1-Math.exp(-2.4*dt));if(e.fire<=0&&d<60){e.dive=2.6;emit('dive',e)}}
        e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt}
    }
    S.E=S.E.filter(e=>e.hp>0&&(e.g||hyp(e.x-p.x,e.z-p.z)<330));
    const n=k=>S.E.reduce((a,e)=>a+(e.k===k?1:0),0),a=R()*6.3,far=(d)=>({x:p.x+sin(a)*d,z:p.z+cos(a)*d});
    S.idle=hyp(p.vx,p.vz)<5?S.idle+dt:Math.max(0,S.idle-dt*2);const k=(dark?2:1)*(S.idle>9?2.2:1);
    if((S.skimT-=dt*k)<0){S.skimT=rnd(13,20)/Math.min(2.4,.8+L*.13);if(n('skim')<Math.min(7,1+Math.floor(L*.8)+(dark?1:0)))for(let i=0;i<(L>4&&R()<.6?2:1);i++){const q=far(110);foe({k:'skim',x:q.x+i*8,y:H(q.x,q.z)+4,z:q.z,a,spin:rnd(.25,.6)*(R()<.5?-1:1),r:rnd(17,27)});if(!i)emit('raiders')}}
    if((S.kiteT-=dt*k)<0){S.kiteT=rnd(18,28)/Math.min(2.4,.7+L*.12);if(L>1.6&&n('kite')<Math.min(5,Math.floor(L*.6))){const q=far(90);foe({k:'kite',x:q.x,y:p.y+42,z:q.z,a,dive:0,fire:rnd(3,5)})}}
    for(const b of S.B){b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const dx=b.x-p.x,dz=b.z-p.z,dy=b.y-clamp(b.y,p.y+.2,p.y+1.8);if(dx*dx+dy*dy+dz*dz<.5){b.t=9;burn(b.dmg,'raiders',{x:b.x-b.vx,z:b.z-b.vz})}else if(b.y<H(b.x,b.z)){b.t=9;emit('dust',b)}}
    S.B=S.B.filter(b=>b.t<4);
  }
  /* ---------- flasks and rocks, the same every time you pass ---------- */
  const seen=new Set();let cx=1e9,cz=1e9;const CH=130,seed=R()*1e4,hash=(a,b,c)=>{const n=sin(a*127.1+b*311.7+c*74.7+seed)*43758.5453;return n-Math.floor(n)};
  function ground(){const i=Math.floor(p.x/CH),j=Math.floor(p.z/CH);if(i===cx&&j===cz)return;cx=i;cz=j;const F=[],K=[];
    for(let a=i-3;a<=i+3;a++)for(let b=j-4;b<=j+2;b++){const h=n=>hash(a,b,n),k=a+','+b;if(h(1)<.62&&!seen.has(k)){const x=(a+h(2))*CH,z=(b+h(3))*CH;F.push(S.F.find(f=>f.k===k)||{k,x,z,y:H(x,z)+1.3})}
      if(h(4)<.36&&(a||b||1)){const x=(a+h(5))*CH,z=(b+h(6))*CH,q=.7+h(7)*.9;if(hyp(x,z)<45)continue;K.push(S.rocks.find(r=>r.k===k)||{k,x,z,y:H(x,z),w:5.5*q,d:3.2*q,h:(20+h(8)*22)*q,a:h(9)*3.14,s:h(10)*100})}}
    S.F=F;S.rocks=K}
  /* ---------- you ---------- */
  const look=()=>[-sin(p.yaw)*cos(p.pitch),sin(p.pitch),-cos(p.yaw)*cos(p.pitch)];S.look=look;
  // the camera hangs behind your right shoulder
  function eye(){const [dx,dy,dz]=look(),rx=cos(p.yaw),rz=-sin(p.yaw);let x=p.x+rx*1.15-dx*7.4,y=p.y+2.75-dy*6.2,z=p.z+rz*1.15-dz*7.4;const hx=p.x+rx*.3,hy=p.y+2.1,hz=p.z+rz*.3;for(const g of S.G){if(hyp(g.x-p.x,g.z-p.z)>75)continue;for(let t=.1;t<=1.001;t+=.1){const u=lerp(hx,x,t)-g.x,v=lerp(hy,y,t)-g.y,w=lerp(hz,z,t)-g.z;let hit=false;for(const [bx,by,bz,a,b,c] of KINDS[g.kind].blocks)if(Math.abs(u-bx)<a+.4&&Math.abs(v-by)<b+.4&&Math.abs(w-bz)<c+.4){hit=true;break}if(hit){const k=Math.max(.08,t-.12);x=lerp(hx,x,k);y=lerp(hy,y,k);z=lerp(hz,z,k);break}}}for(let i=0;i<7&&y<H(x,z)+.7;i++){x=lerp(x,hx,.16);y=lerp(y,hy+.5,.16);z=lerp(z,hz,.16)}y=Math.max(y,H(x,z)+.7);return[x,y,z]}S.eye=eye;
  function rim(g){ // edges of a giant you can swing over
    const K=KINDS[g.kind],b=K.box,out=[];const top=K.blocks.filter(q=>q[6]===0&&q[3]*q[5]>200);for(const [bx,by,bz,w,h,d] of top)for(let i=0;i<=4;i++){const z=bz-d+d*2*(i+.5)/5.;for(const s of[-1,1])out.push([bx+s*w,by+h,z,s,0])}for(const [bx,by,bz,w,h,d] of top)for(const s of[-1,1])out.push([bx,by+h,bz+s*d,0,s]);return out}
  const RIM={};
  function clearLine(ax,ay,az,bx,by,bz){const d=hyp(bx-ax,by-ay,bz-az);for(const g of S.G){if(hyp(g.x-ax,g.z-az)>d+60)continue;for(let t=1;t<d-3.2;t+=1.4){const u=t/d,x=lerp(ax,bx,u)-g.x,y=lerp(ay,by,u)-g.y,z=lerp(az,bz,u)-g.z;for(const [cx,cy,cz,w,h,l] of KINDS[g.kind].blocks)if(Math.abs(x-cx)<w&&Math.abs(y-cy)<h&&Math.abs(z-cz)<l)return false}}
    for(let t=6;t<d-4;t+=5){const u=t/d;if(lerp(ay,by,u)<H(lerp(ax,bx,u),lerp(az,bz,u))-.6)return false}return true}
  function aim(){
    const [dx,dy,dz]=look(),[ex,ey,ez]=eye();let best=null,bs=1e9;const c=[];
    const tryIt=(x,y,z,cone,bonus,o)=>{const d=hyp(x-p.x,y-p.y-1,z-p.z);if(d>T.hook.range||d<3)return;const ax=x-ex,ay=y-ey,az=z-ez,n=hyp(ax,ay,az),a=Math.acos(clamp((ax*dx+ay*dy+az*dz)/n,-1,1));if(a>cone+1.6/n)return;c.push({q:a*62+d*.12-bonus,x,y,z,d,...o})};
    for(const e of S.E)if(e.hp>0)tryIt(e.x,e.y,e.z,e.k==='cell'?.2:.19,e.k==='cell'?8:9,{e});
    for(const g of S.G)if(g.state==='walk'&&g!==p.on&&hyp(g.x-p.x,g.z-p.z)<T.hook.range+45)for(const [lx,ly,lz,nx,nz] of(RIM[g.kind]=RIM[g.kind]||rim(g))){const x=g.x+lx,y=g.y+ly,z=g.z+lz,o=(p.x-x)*nx+(p.z-z)*nz;tryIt(x,y,z,.24,p.y>y?-14:o>0?2:-7,{g,lx,ly,lz,nx,nz,inside:o<0&&p.y<y})}
    for(const r of S.rocks)tryIt(r.x,r.y+r.h,r.z,.16,-4,{r});
    c.sort((a,b)=>a.q-b.q);for(const o of c.slice(0,7))if(!o.e||clearLine(p.x,p.y+1,p.z,o.x,o.y,o.z))return o;return best}
  S.aim=aim;
  S.fire=()=>{if(S.over)return;if(p.hook){p.hook=null;p.cd=.15;return emit('unhook')}if(p.cd>0)return;const o=aim();if(!o)return emit('no');p.hook={...o,t:0,step:o.inside?0:1};p.on=null;p.air=0;S.idle=0;emit('hook',o)};
  S.jump=()=>{p.buf=.14};
  function leave(vy){p.on=null;p.vy=vy;p.air=0}
  function touch(hard){p.airT=p.air;if(p.air>.95&&!S.over){const n=Math.round(p.air*70/10)*10;if(hard<11){chain();add(n+50,'Clean landing',null);const s=hyp(p.vx,p.vz)||1;p.vx+=p.vx/s*4;p.vz+=p.vz/s*4;emit('clean',p.air)}else add(n,'Big air',null)}if(hard>24){p.vx*=.62;p.vz*=.62}p.glide=T.glide;p.air=0;emit('land',{hard,on:p.on})}
  function steer(dt,grip,thrust,max){ // keys push where the camera looks. on sand you carve: the speed stays and the direction turns
    const I=S.in,n=Math.max(1,hyp(I.f,I.r)),f=I.f/n,r=I.r/n,s=sin(p.yaw),c=cos(p.yaw),wx=-s*f+c*r,wz=-c*f-s*r,w=hyp(wx,wz),v=hyp(p.vx,p.vz);p.wish=w;
    if(w<.1)return;if(v<2){p.vx+=wx*thrust*dt;p.vz+=wz*thrust*dt;return}
    const a=Math.atan2(p.vx,p.vz),b=Math.atan2(wx,wz);let d=b-a;d=Math.atan2(sin(d),cos(d));
    if(Math.abs(d)>2.2&&I.f<0){const k=Math.max(0,1-24*dt/v);p.vx*=k;p.vz*=k;return}
    const t=clamp(d,-grip*dt,grip*dt),nv=Math.max(0,v+(v<max?thrust*(1-v/max)*Math.max(0,cos(d))*dt:0)-Math.abs(t)*v*.07);p.vx=sin(a+t)*nv;p.vz=cos(a+t)*nv;p.lean=lerp(p.lean,clamp(d,-1,1),1-Math.exp(-7*dt))}
  function you(dt){
    p.buf-=dt;p.cd=Math.max(0,p.cd-dt);p.imm=Math.max(0,p.imm-dt);p.lean*=Math.exp(-2.5*dt);
    const h=p.hook;
    if(h){h.t+=dt;p.air+=dt;let x=h.x,y=h.y,z=h.z;
      if(h.e){if(h.e.hp<=0){p.hook=null;p.vy=Math.max(p.vy,6)}x=h.e.x;y=h.e.y;z=h.e.z}else if(h.g){const g=h.g;x=g.x+h.lx+h.nx*2.6;y=g.y+h.ly+2.2;z=g.z+h.lz+h.nz*2.6;if(h.step===0){const b=KINDS[g.kind].box;x=g.x+h.lx+h.nx*6;z=g.z+h.lz+h.nz*6;y=g.y-2}}else y=h.r.y+h.r.h+2.5;
      h.x=x;h.y=y;h.z=z;const dx=x-p.x,dy=y-(p.y+.9),dz=z-p.z,d=hyp(dx,dy,dz)||1,sp=T.hook.speed+(h.e&&!h.e.g?14:0),k=1-Math.exp(-7*dt);p.vx=lerp(p.vx,dx/d*sp,k);p.vy=lerp(p.vy,dy/d*sp,k);p.vz=lerp(p.vz,dz/d*sp,k);p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const f=H(p.x,p.z)+.25;if(p.y<f){p.y=f;p.vy=Math.max(p.vy,2)}
      const reach=h.e?3.1:3.4;if(p.hook&&d<reach){if(h.e){p.hook=null;smash(h.e)}else if(h.step===0)h.step=1;else{p.hook=null;p.cd=T.hook.cd;p.glide=T.glide;if(h.g){p.vx=-h.nx*11+h.g.vx;p.vz=-h.nz*11+h.g.vz-(h.nz?0:4);p.vy=6.5}else{p.vy=11;const s=hyp(p.vx,p.vz)||1;p.vx=p.vx/s*26;p.vz=p.vz/s*26}emit('unhook')}}
      else if(p.hook&&(h.t>T.hook.time||h.g&&h.g.state!=='walk')){p.hook=null;p.cd=.3;emit('unhook')}
      if(p.buf>0&&p.hook){p.hook=null;p.buf=0;p.cd=.2;p.vy=Math.max(p.vy,8);emit('jump')}
      return}
    if(p.on==='sand'){
      p.air=0;const [gx,gz]=grad(p.x,p.z),m=1+gx*gx+gz*gz,v0=hyp(p.vx,p.vz);p.vx-=T.g*gx/m*.95*dt;p.vz-=T.g*gz/m*.95*dt;steer(dt,2.7-1.1*Math.min(1,v0/50),17,35);
      const v=hyp(p.vx,p.vz),dr=(p.wish>.1?.035:.16)*v+.0032*v*v,k=Math.max(0,1-dr*dt/Math.max(v,.01));p.vx*=k;p.vz*=k;if(v>T.cap){p.vx*=T.cap/v;p.vz*=T.cap/v}
      if(v<1.2&&p.wish<.1){p.vx*=.9;p.vz*=.9}
      p.x+=p.vx*dt;p.z+=p.vz*dt;rocks();const h1=H(p.x,p.z),vg=(h1-p.y)/dt,vb=p.vy-T.g*dt;
      if(p.buf>0){p.buf=0;p.y=h1+.05;leave(Math.max(0,vg)*.8+T.jump);emit('jump');return}
      if(v>13&&p.y+vb*dt>h1+.012&&vb-vg>1.1){p.y+=vb*dt;leave(vb);emit('lift',vb);return}
      p.y=h1;p.vy=clamp(vg,-40,40);return}
    if(p.on){const g=p.on;p.air=0;p.x+=g.vx*dt;p.z+=g.vz*dt;let rx=p.vx-g.vx,rz=p.vz-g.vz;p.vx=rx;p.vz=rz;steer(dt,4.2,26,19);const v=hyp(p.vx,p.vz),k=Math.exp(-(p.wish>.1?.35:2.2)*dt);rx=p.vx*k;rz=p.vz*k;
      const nx=p.x+rx*dt,nz=p.z+rz*dt;if(solid(g,nx,p.y+.05,nz)){if(!solid(g,nx,p.y+.05,p.z)){p.x=nx;rz*=.2}else if(!solid(g,p.x,p.y+.05,nz)){p.z=nz;rx*=.2}else{rx*=-.2;rz*=-.2}}else{p.x=nx;p.z=nz}
      p.vx=rx+g.vx;p.vz=rz+g.vz;const f=floor(g,p.x,p.y+Math.max(0,g.vy*dt),p.z);if(p.buf>0){p.buf=0;leave(T.jump+Math.max(0,g.vy));emit('jump');return}
      if(f===null||f<p.y-1.4||g.y<under(g.x,g.z)-9){leave(g.vy);return}p.y=f;p.vy=g.vy;return}
    // in the air
    p.air+=dt;const wing=S.in.glide&&p.vy<-1&&p.glide>0;p.wing=wing;if(wing)p.glide-=dt;p.vy-=T.g*dt;if(wing)p.vy=Math.max(p.vy,lerp(p.vy,-4.5,1-Math.exp(-9*dt)));p.vy=Math.max(p.vy,-55);if(p.buf>0&&p.air<.13){p.buf=0;p.vy=Math.max(p.vy,T.jump)}steer(dt,wing?2.2:1.5,wing?15:7,wing?34:24);
    const oy=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;rocks();
    for(const g of S.G){const b=KINDS[g.kind].box;if(p.x<g.x+b[0]-1||p.x>g.x+b[3]+1||p.z<g.z+b[2]-1||p.z>g.z+b[5]+1||p.y>g.y+b[4]+2||p.y<g.y+b[1]-3)continue;const f=floor(g,p.x,Math.max(oy,p.y)+.1,p.z);if(f!==null&&p.y<=f&&oy>=f-1.5-Math.abs(g.vy*dt)&&p.vy<=g.vy+.5){const hard=g.vy-p.vy;p.y=f;p.on=g;p.vy=g.vy;touch(hard);return}
      if(solid(g,p.x,p.y,p.z)){if(!solid(g,p.x-p.vx*dt*2,p.y,p.z-p.vz*dt*2)){p.x-=p.vx*dt;p.z-=p.vz*dt;p.vx*=-.25;p.vz*=-.25;p.vx+=g.vx;p.vz+=g.vz}else p.vy=Math.min(p.vy,-3)}}
    const f=H(p.x,p.z);if(p.y<=f){const [gx,gz]=grad(p.x,p.z),n=hyp(gx,1,gz),d=(-gx*p.vx+p.vy-gz*p.vz)/n;p.y=f;p.on='sand';if(d<0){p.vx+=gx/n*d;p.vy-=d/n;p.vz+=gz/n*d;p.vy=gx*p.vx+gz*p.vz}touch(-d)}
  }
  function rocks(){for(const r of S.rocks){if(Math.abs(r.x-p.x)>16||Math.abs(r.z-p.z)>16||p.y>r.y+r.h)continue;const c=cos(r.a),q=sin(r.a),ox=p.x-r.x,oz=p.z-r.z,lx=c*ox-q*oz,lz=q*ox+c*oz,w=r.w*.86+.5,d=r.d*.86+.5;if(Math.abs(lx)<w&&Math.abs(lz)<d){let nx=0,nz=0;if(w-Math.abs(lx)<d-Math.abs(lz))nx=Math.sign(lx)*(w-Math.abs(lx));else nz=Math.sign(lz)*(d-Math.abs(lz));const wx=c*nx+q*nz,wz=-q*nx+c*nz,n=hyp(wx,wz)||1;p.x+=wx;p.z+=wz;const vn=(p.vx*wx+p.vz*wz)/n;if(vn<0){p.vx-=wx/n*vn*1.25;p.vz-=wz/n*vn*1.25;if(vn<-14)emit('bump')}}}}
  function heat(dt){
    const w=shaded(p.x,p.y+1.1,p.z);p.where=w;const sun=S.sunK>.05&&!w;p.shade=!sun;p.sunT=sun?(p.sunT||0)+dt:0;
    if(p.imm>0)p.heat=Math.max(0,p.heat-dt*.3);else if(sun){if(!S.god){p.heat+=dt*S.sunK*(.062+.050*clamp(S.sun.y/.88,0,1)+.013*Math.min(9,S.day-1));if(p.heat>=1){S.cause='sun';check()}}}
    else p.heat=Math.max(0,p.heat-dt*(S.night>0?.11:S.storm>.5?.12:.36));
    for(let i=S.F.length;i--;){const f=S.F[i];if(hyp(f.x-p.x,f.y-p.y-.8,f.z-p.z)<3.2){seen.add(f.k);S.F.splice(i,1);p.heat=Math.max(0,p.heat-.3);chain();add(100,'Water',f);emit('water',f)}}}
  /* ---------- one step ---------- */
  S.step=dt=>{
    if(S.over)return 0;if(S.hit>0){S.hit-=dt;S.slow=.22}else S.slow=lerp(S.slow,1,1-Math.exp(-16*dt));const d=dt*S.slow;S.t+=d;
    sky(d);ground();giants(d);you(d);if(S.over)return d;if(S.demo)return d;foes(d);if(S.over)return d;heat(d);
    const far=-p.z;if(far>S.dist){S.score+=(far-S.dist)*2;S.dist=far}
    if(S.combo>0&&(S.comboT-=d)<0){S.comboT=1;S.combo=Math.max(0,S.combo-(S.combo>8?2:1));if(!S.combo)emit('dropped')}
    return d};
  // you begin in the shade of a giant, just after sunrise
  sky(0);const g0=giant(0,-46,'barge');g0.t=0;g0.ph=0;ground();S.G[0].cells.slice(2).forEach(c=>c.hp=0);g0.cells=g0.cells.slice(0,2);S.E=S.E.filter(e=>e.hp>0);let ok=null;for(let r=8;r<130&&!ok;r+=3){const x=g0.x-S.sun.x/hyp(S.sun.x,S.sun.z)*r,z=g0.z-S.sun.z/hyp(S.sun.x,S.sun.z)*r;if(shaded(x,H(x,z)+1.1,z)==='giant'&&shaded(x-4,H(x-4,z)+1,z)&&shaded(x+4,H(x+4,z)+1,z))ok=[x,z]}if(ok){p.x=ok[0];p.z=ok[1]}S.dist=-p.z;p.y=H(p.x,p.z);p.yaw=Math.atan2(-(g0.x-p.x),-(g0.z-p.z));
  return S}
return{T,make,H,grad,GLSL,KINDS,clamp,lerp,PTS};
})();
if(typeof module!=='undefined')module.exports=SIM;
