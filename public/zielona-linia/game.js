{
const $=i=>document.getElementById(i),{TS,W,H,HALL,D,at:mid,key}=MAZE;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=u=>u*u*(3-2*u);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,touch=matchMedia('(pointer:coarse)').matches;

/* ---------- tuning: each list is for 0, 1, 2 and 3 fuse boxes done ---------- */
const T={
  walk:3.1,run:4.7,wind:4,          // you. wind = seconds of running
  pace:[2,2.2,2.4,2.5],           // it. always a walk, always slower than yours
  leash:[32,30,28,28],              // but it is never further behind you than this many metres
  fuse:5                            // seconds to switch on one box. what you have done stays done
};

/* ---------- state ---------- */
const me={x:0,z:0,y:0,yaw:0,pitch:0,vx:0,vz:0,wind:1,puffed:0,step:0,back:0,tile:null};
const it={x:0,z:0,hx:-1,hz:0,tile:null,trail:[],on:false,walk:0,step:0,lead:99,see:false,drop:0};
const keys={},stick={x:0,y:0};
let M=null,mode='menu',act='wake',time=0,runT=0,done=0,force=null,later=[],sayT=0,eatT=0,riseT=0,told={},paT=20,gooT=8,trickT=24,trick=null,trainT=30,power=0,shut=1,best=0,outT=0;
try{best=+localStorage.getItem('zielona-best')||0}catch(e){}
const after=(t,f)=>later.push({t,f});

// recordings: [English subtitle, Polish as spoken, seconds]
const LINES={
  pa_last:['“Last stop. All passengers, please leave the train.”','Stacja końcowa. Prosimy wszystkich pasażerów o opuszczenie pociągu.',6.5],pa_closed:['“Attention. The station exits are closed. There is no power.”','Uwaga. Wyjścia ze stacji są zamknięte. Brak zasilania.',6.3],
  pa_1:['“Power. One of three.”','Zasilanie. Jeden z trzech.',4],pa_2:['“Power. Two of three.”','Zasilanie. Dwa z trzech.',4],pa_3:['“Power restored. The exit is open.”','Zasilanie przywrócone. Wyjście jest otwarte.',5.4],
  pa_behind:['“Please do not look behind you.”','Prosimy nie oglądać się za siebie.',4.4],pa_run:['“Please do not run. He does not run either.”','Prosimy nie biegać. On też nie biega.',4.8],pa_drink:['“The passenger walking behind you has lost his drink.”','Pasażer, który idzie za tobą, zgubił swój napój.',5.6],pa_close:['“Please walk faster.”','Proszę przyspieszyć kroku.',2.6],
  g_mine:['“That was mine.”','To było moje.',2.3],g_give:['“Give it back.”','Oddaj.',1.8],g_walk:['“I am not running.”','Ja nie biegnę.',2.3],g_where:['“Where are you going?”','Dokąd idziesz?',2.4],g_know:['“I know all the tunnels.”','Znam wszystkie tunele.',3],g_time:['“I have time.”','Mam czas.',2.2],
  y_wake:['You: “I fell asleep. Where is everybody?”','',2.9],y_cup:['You: “Somebody left their matcha. It’s still warm.”','',3.2],y_hello:['You: “Hello? Sir?”','',1.8],y_exit:['You: “No power, no way out. I need to find the fuse boxes.”','',4],y_walk:['You: “Why is it just… walking?”','',2.4],y_one:['You: “One. Two more.”','',1.6],y_two:['You: “Two. Last one.”','',1.6],y_three:['You: “That’s all of them. Now get me out of here.”','',2.6],y_shut:['You: “Closed. Come on.”','',1.7],pa_tun:['“The dispatcher is in the tunnel.”','Dyspozytor jest w tunelu.',3.9],pa_still:['“The dispatcher has stopped.”','Dyspozytor się zatrzymał.',3.9],pa_back:['“The dispatcher is looking back.”','Dyspozytor ogląda się za siebie.',4.2],pa_box:['“The dispatcher is at the fuse box.”','Dyspozytor jest przy rozdzielni.',4.2],pa_order:['“Thank you, dispatcher. We heard you.”','Dziękujemy, dyspozytorze. Słyszeliśmy.',4.6],pa_hall:['“The dispatcher is in the corridor.”','Dyspozytor jest w korytarzu.',4],pa_train:['“Attention. Train with no passengers.”','Uwaga. Pociąg bez pasażerów.',4.4],
  g_hurt:['“That hurt.”','To bolało.',2.2],y_shift:['You: “One empty train still out there. I bring it in, and I go home.”','',4],y_train:['You: “There it goes. He can’t walk through a train.”','',3.2],y_ann:['You: “How do they know where I am?”','',2.2],y_hit:['You: “Did I just… hit him?”','',2.2],y_ride:['You: “That’s all three. Now I stop that train, and I get on it.”','',4],
  y_out:['You: “Fresh air. Oh, thank you.”','',2.4]
};
function say(t,s,pl){$('say').textContent=t;if(pl){const e=document.createElement('small');e.textContent=pl;$('say').append(e)}sayT=s}
function speak(k,x,z,v=1){const l=LINES[k];say(l[0],l[2],l[1]);if(ac)play(k,x===undefined?null:at(x,z,1.7),v)}

/* ---------- the station ---------- */
const tileOf=(x,z)=>[Math.floor(x/TS),Math.floor(z/TS)];
const free=(x,z)=>{const [i,j]=tileOf(x,z);return M.open(i,j)||z<0&&i===M.exit.i&&z>-13};
function sees(x,z,x2,z2){const n=Math.ceil(Math.hypot(x2-x,z2-z)/.4);for(let k=1;k<n;k++)if(!free(lerp(x,x2,k/n),lerp(z,z2,k/n)))return false;return true}
const posts=[];for(let i=HALL.i0+1;i<=HALL.i1;i+=2)posts.push([i*TS,20*TS]);
const BENCH={x:(HALL.i0+1.5)*TS+.6,z:19*TS+.75},CUP={x:BENCH.x+.3,y:.56,z:BENCH.z+.02};
const rise=z=>z<-1?Math.min(5.4,(-1-z)*.55):0; // the stairs to the street
function reset(){
  M=MAZE.make();done=0;force=null;later=[];told={};eatT=riseT=runT=outT=0;act='wake';paT=22;gooT=9;trickT=26;trick=null;trainT=34;power=1;shut=1;
  Object.assign(me,{x:(HALL.i0+3.5)*TS,z:20*TS+2.6,y:0,yaw:.95,pitch:-.04,vx:0,vz:0,wind:1,puffed:0,step:0,back:0});me.tile=tileOf(me.x,me.z);
  railReset();annT=46;stillT=0;tip('');Object.assign(it,{gone:0,blocked:0,x:(HALL.i1-1.5)*TS,z:19.5*TS,hx:-1,hz:0,tile:[HALL.i1-2,19],trail:[],on:false,walk:0,step:0,lead:99,see:false,drop:0,shown:false});
  quiet(1);if(R3)world();
}
function walls(o,r){
  for(let k=0;k<2;k++){const [i,j]=tileOf(o.x,o.z);
    for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const u=i+a,v=j+b;if(M.open(u,v)||v===-1&&u===M.exit.i||v<-1&&u===M.exit.i)continue;push(o,r,u*TS,u*TS+TS,v*TS,v*TS+TS)}
    for(const [x,z] of posts)push(o,r,x-.3,x+.3,z-.3,z+.3);push(o,r,BENCH.x-1,BENCH.x+1,BENCH.z-.25,BENCH.z+.25);
    if(shut>.4)push(o,r,M.exit.x-2,M.exit.x+2,.1,.35)}
}
function push(o,r,x0,x1,z0,z1){const px=clamp(o.x,x0,x1),pz=clamp(o.z,z0,z1),dx=o.x-px,dz=o.z-pz,d=dx*dx+dz*dz;if(d>=r*r)return;
  if(d>1e-8){const q=Math.sqrt(d);o.x=px+dx/q*r;o.z=pz+dz/q*r}else{const a=o.x-x0,b=x1-o.x,c=o.z-z0,e=z1-o.z,m=Math.min(a,b,c,e);if(m===a)o.x=x0-r;else if(m===b)o.x=x1+r;else if(m===c)o.z=z0-r;else o.z=z1+r}}

/* ---------- the empty train: one loop line, one set of points, and you decide ---------- */
const CAR=4.3,CARS=3,TLEN=CAR*CARS,NODE={B:[9,5],E:[9,13]};
const tr={s:0,v:0,go:false,big:true,path:[],on:false,tiles:new Set(),cars:[],horn:0,orders:0,squeal:0};
const ahead=(a,b)=>{const [i,j]=b;if(i===9&&j===5)return tr.big?[10,5]:[9,6];if(j===5&&i<15)return[i+1,5];if(i===15&&j<13)return[15,j+1];if(i===9&&j<13)return[9,j+1];if(j===13&&i>3)return[i-1,13];return[3,j-1]};
function railReset(){tr.big=true;tr.path=[[15,9],[15,10],[15,11],[15,12],[15,13]];Object.assign(tr,{s:TLEN+2.2,v:0,go:false,on:false,horn:0,orders:0});rail(0)}
function railAt(s){const k=Math.max(0,Math.floor(s/TS));while(tr.path.length<k+3)tr.path.push(ahead(0,tr.path[tr.path.length-1]));const u=clamp(s/TS-k,0,1),c=mid(...tr.path[k]),p=k?mid(...tr.path[k-1]):[c[0]*2-mid(...tr.path[k+1])[0],c[1]*2-mid(...tr.path[k+1])[1]],n=mid(...tr.path[k+1]),a=[(p[0]+c[0])/2,(p[1]+c[1])/2],b=[(n[0]+c[0])/2,(n[1]+c[1])/2],q=1-u;return[q*q*a[0]+2*q*u*c[0]+u*u*b[0],q*q*a[1]+2*q*u*c[1]+u*u*b[1]]}
function rail(dt){
  const want=tr.on&&tr.go?4.1:0;tr.v+=clamp(want-tr.v,-dt*2.6,dt*1.5);tr.s+=tr.v*dt;while(tr.s>TLEN+TS*3){tr.path.shift();tr.s-=TS}
  tr.cars=[];tr.tiles.clear();for(let c=0;c<CARS;c++){const f=tr.s-c*CAR,[ax,az]=railAt(f-.5),[bx,bz]=railAt(f-CAR+.6),d=Math.hypot(ax-bx,az-bz)||1;tr.cars.push({x:(ax+bx)/2,z:(az+bz)/2,hx:(ax-bx)/d,hz:(az-bz)/d})}
  for(let k=Math.floor((tr.s-TLEN+.3)/TS);k<=Math.floor((tr.s+.2)/TS);k++)if(tr.path[k])tr.tiles.add(key(...tr.path[k]));
}
function hitTrain(o,r){ // push out of the cars; true if the front ran into it
  let front=false;tr.cars.forEach((c,n)=>{const dx=o.x-c.x,dz=o.z-c.z,u=dx*c.hx+dz*c.hz,w=-dx*c.hz+dz*c.hx,L=CAR/2-.05,Wd=1.18;if(Math.abs(u)>L+r||Math.abs(w)>Wd+r)return;
    if(n===0&&tr.v>.9&&u>L-.7&&Math.abs(w)<Wd-.02){front=true;return}
    const pu=L+r-Math.abs(u),pw=Wd+r-Math.abs(w);if(pw<pu||n!==0&&n!==CARS-1){const s=w<0?-1:1;o.x+=-c.hz*s*pw;o.z+=c.hx*s*pw}else{const s=u<0?-1:1;o.x+=c.hx*s*pu;o.z+=c.hz*s*pu}});return front;
}
function order(k){if(mode!=='play'||act!=='play'||!tr.on)return;if(k==='go'){tr.go=!tr.go;hit(tr.go?'release':'brake')}else{tr.big=!tr.big;const n=Math.floor(tr.s/TS);tr.path.length=Math.max(1,n+1);while(tr.path.length<n+3)tr.path.push(ahead(0,tr.path[tr.path.length-1]));hit('points')}hit('radio');told[k]=1;tr.orders++;if(tr.orders>2&&(annT-=9)<0)after(1.2,()=>announce('pa_order'))}
const path=(a,b,avoid)=>{const d=new Map([[key(...a),null]]),q=[a];for(let n=0;n<q.length;n++){const c=q[n];if(c[0]===b[0]&&c[1]===b[1]){const o=[];let k=c;while(k){o.unshift(k);k=d.get(key(...k))}return o.slice(1)}for(const [u,v] of D){const e=[c[0]+u,c[1]+v],k=key(...e);if(M.open(...e)&&!d.has(k)&&!(avoid&&tr.tiles.has(k))){d.set(k,c);q.push(e)}}}return null};
// the speakers say where you are, and then it stops following and takes the short way
let annT=34,stillT=0;
function announce(k){if(mode!=='play'||done>3||it.gone>0||sayT>0&&k==='pa_order'||!it.on)return;annT=30+Math.random()*16-done*4;speak(k);const p=path(it.tile,tileOf(me.x,me.z),true);if(p&&p.length>4)it.trail=p;if(!told.ann){told.ann=1;after(LINES[k][2]+.3,()=>speak('y_ann'));tip('The speakers tell him where you are. When they do, he takes the short way.',9)}}
function splash(){it.gone=11;it.on=false;it.shown=false;it.blocked=0;for(let i=0;i<26;i++)puddle(it.x+(Math.random()-.5)*4,it.z+(Math.random()-.5)*4,1.8);hit('splash');told.hits=(told.hits||0)+1;after(1.3,()=>{if(told.hits===1)speak('y_hit')})}
function back(){ // it pulls itself together somewhere else
  const f=M.field(...tileOf(me.x,me.z)),o=[];for(let j=1;j<=17;j++)for(let i=1;i<=17;i++){const n=f[key(i,j)];if(n>=9&&n<=12&&!M.isRing.has(key(i,j)))o.push([i,j])}
  const c=o[Math.random()*o.length|0]||[9,17],[x,z]=mid(...c);Object.assign(it,{x,z,tile:c,trail:path(c,tileOf(me.x,me.z))||[],on:true,shown:true});for(let i=0;i<8;i++)puddle(x+(Math.random()-.5)*2,z+(Math.random()-.5)*2,1.6);speak('g_hurt',x,z,4);
}
let tipT=0;function tip(s,t=9){$('tip').textContent=s;$('tip').hidden=!s;tipT=t}
let mapT=0;
function drawMap(){
  const c=$('map'),g=c.getContext('2d'),q=10;g.clearRect(0,0,c.width,c.height);g.fillStyle='#0b100ad8';g.fillRect(0,0,c.width,c.height);const X=x=>x/TS*q,Y=z=>z/TS*q;
  g.fillStyle='#39452f';for(let j=0;j<21;j++)for(let i=0;i<W;i++)if(M.open(i,j)&&!M.isRing.has(key(i,j)))g.fillRect(i*q+2,j*q+2,q-2,q-2);
  const live=tr.on;g.lineWidth=3;const line=(a,col)=>{g.strokeStyle=col;g.beginPath();a.forEach(([i,j],n)=>g[n?'lineTo':'moveTo']((i+.5)*q,(j+.5)*q));g.stroke()},on=live?'#a4cf4e':'#5b6455',off='#5b6455';line([[9,13],[3,13],[3,5],[9,5]],on);line([[9,5],[15,5],[15,13],[9,13]],live&&tr.big?on:off);line([[9,5],[9,13]],live&&!tr.big?on:off);
  M.fuses.forEach((f,n)=>{g.fillStyle=['#e8b93a','#e0683c','#4fa3d8'][n];g.globalAlpha=f.on?.35:1;g.fillRect(X(f.x)-4,Y(f.z)-4,8,8);g.globalAlpha=1});
  g.fillStyle='#fff';for(const t of tr.cars){g.beginPath();g.arc(X(t.x),Y(t.z),3.6,0,7);g.fill()}if(tr.cars[0]){g.fillStyle=tr.v>.2?'#ffe28a':'#ff6a4a';g.beginPath();g.arc(X(tr.cars[0].x),Y(tr.cars[0].z),4.4,0,7);g.fill()}
  if(it.shown&&live&&it.tile&&M.isRing.has(key(...tileOf(it.x,it.z)))&&Math.sin(time*9)>-.4){g.fillStyle='#ff3b2a';g.beginPath();g.arc(X(it.x),Y(it.z),5,0,7);g.fill()}
  g.save();g.translate(X(me.x),Y(me.z));g.rotate(-me.yaw);g.fillStyle='#6fd0ff';g.beginPath();g.moveTo(0,-8);g.lineTo(5.5,6);g.lineTo(-5.5,6);g.fill();g.restore();
}

/* ---------- the thing: it walks exactly where you walked ---------- */
function follow(dt){
  // drop the loops out of your trail: it never walks a circle for nothing
  const t=tileOf(me.x,me.z);if(t[0]!==me.tile[0]||t[1]!==me.tile[1]){me.tile=t;const n=it.trail.findIndex(q=>q[0]===t[0]&&q[1]===t[1]);if(n>=0)it.trail.length=n+1;else if(it.tile[0]===t[0]&&it.tile[1]===t[1])it.trail.length=0;else it.trail.push(t)}
  if(it.gone>0){if((it.gone-=dt)<=0)back();return}if(!it.on)return;
  if(tr.v>.6&&tr.cars.some(c=>Math.hypot(c.x-it.x,c.z-it.z)<1.7))return splash();
  const d=Math.hypot(me.x-it.x,me.z-it.z);it.see=d<40&&sees(it.x,it.z,me.x,me.z);
  let len=0,px=it.x,pz=it.z;for(const q of it.trail.slice(0,-1)){const [x,z]=mid(...q);len+=Math.hypot(x-px,z-pz);px=x;pz=z}len+=Math.hypot(me.x-px,me.z-pz);it.lead=len;
  const leash=T.leash[done];let v=T.pace[done];if(len>leash&&!it.see)v=T.walk+.5;
  const shutIn=()=>{const n=it.trail[0];if(!n)return tr.v<.6&&tr.cars.some(c=>Math.hypot(c.x-it.x,c.z-it.z)<2.3&&!sees(it.x,it.z,me.x,me.z));return tr.tiles.has(key(...n))&&!tr.tiles.has(key(...tileOf(it.x,it.z)))};
  let left=v*dt;if(len>leash+9&&!it.see)left=len-leash-9; // far out of sight it just is closer
  let guard=0;while(left>0&&guard++<40){
    if(shutIn()){const [x,z]=it.trail[0]?mid(...it.trail[0]):[it.x,it.z],q=Math.hypot(x-it.x,z-it.z),m=Math.min(left,Math.max(0,q-2.35));if(q>.01){it.x+=(x-it.x)/q*m;it.z+=(z-it.z)/q*m}if(m<.01){it.blocked+=dt;if(!told.block&&it.blocked>.6){told.block=1;tip('He can’t get past the train. Move on while he waits.',7)}if(it.blocked>10){const p=path(tileOf(it.x,it.z),tileOf(me.x,me.z),true);if(p&&p.length)it.trail=p;it.blocked=0}}v=0;break}
    const straight=it.trail.length<2||d<TS*1.1&&it.see,[gx,gz]=straight?[me.x,me.z]:mid(...it.trail[0]),dx=gx-it.x,dz=gz-it.z,q=Math.hypot(dx,dz);
    if(q>1e-4){it.hx=lerp(it.hx,dx/q,1-Math.exp(-7*dt));it.hz=lerp(it.hz,dz/q,1-Math.exp(-7*dt))}
    if(q<=left&&!straight){it.x=gx;it.z=gz;left-=q;it.tile=it.trail.shift()}else{const s=Math.min(left,q);it.x+=dx/(q||1)*s;it.z+=dz/(q||1)*s;left=0;if(straight&&it.trail.length&&q<TS*.5)it.tile=it.trail[0]}
  }
  it.walk+=v*dt;it.step+=v*dt;if(it.step>.92){it.step=0;hit('slap')}
  it.drop+=v*dt;if(it.drop>1.1){it.drop=0;puddle(it.x+(Math.random()-.5)*.5,it.z+(Math.random()-.5)*.5)}
  if(d<1.05&&it.see){mode='eat';eatT=0;force=null;slam('x_catch')}
}

/* ---------- using things ---------- */
function target(){
  const fx=-Math.sin(me.yaw),fz=-Math.cos(me.yaw),look=(x,z,r)=>{const dx=x-me.x,dz=z-me.z,d=Math.hypot(dx,dz);return d<r&&(d<.7||(dx*fx+dz*fz)/d>.6)};
  if(me.back>.3)return null;
  if(act==='wake'&&look(CUP.x,CUP.z,2.2))return{t:'cup',s:'Pick up the cup'};
  if(act==='play'&&!force)for(const f of M.fuses)if(!f.on&&look(f.x,f.z,2.1))return{t:'fuse',f,s:f.work>.2?'Keep going':'Switch on the fuse box'};
  if(act==='play'&&done===3&&!force&&tr.v<.05&&tr.cars.some(c=>Math.hypot(c.x-me.x,c.z-me.z)<3.1))return{t:'board',f:tr.door,s:'Open the train doors'};
  return null;
}
function use(){
  if(mode!=='play')return;const g=target();if(!g)return;
  if(g.t==='cup'){act='rise';riseT=0;later=[];speak('y_cup')}
  else force={f:g.f,x:me.x,z:me.z,n:0};
}
function step(dt){
  time+=dt;if(act==='play')runT+=dt;
  for(let i=later.length;i--;){const q=later[i];if((q.t-=dt)<=0){later.splice(i,1);q.f()}}
  if(sayT>0&&(sayT-=dt)<=0)$('say').textContent='';
  let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-stick.y,r=(keys.KeyD?1:0)-(keys.KeyA?1:0)+stick.x;const n=Math.max(1,Math.hypot(f,r));f/=n;r/=n;
  if(act==='rise'&&riseT<9.6)f=r=0;
  const moving=Math.hypot(f,r)>.15,run=(keys.ShiftLeft||keys.ShiftRight)&&moving&&!me.puffed;
  me.wind=clamp(me.wind+(run?-dt/T.wind:dt/9),0,1);if(me.wind<=0)me.puffed=1;if(me.puffed&&me.wind>.35)me.puffed=0;if(run)told.ran=1;
  const sp=run?T.run:T.walk,s=Math.sin(me.yaw),c=Math.cos(me.yaw),k=1-Math.exp(-12*dt),ox=me.x,oz=me.z;
  me.vx=lerp(me.vx,(-s*f+c*r)*sp,k);me.vz=lerp(me.vz,(-c*f-s*r)*sp,k);me.x+=me.vx*dt;me.z+=me.vz*dt;walls(me,.34);if(act!=='wake'){if(hitTrain(me,.34)){mode='eat';eatT=0;ride=true;force=null;slam('x_horn');return}walls(me,.34)}me.y=rise(me.z);
  const m=Math.hypot(me.x-ox,me.z-oz);me.step+=m;if(me.step>(run?1.7:1.35)){me.step=0;hit('step',run?1:.6)}
  const wantBack=keys.KeyQ||keys.Back?1:0;me.back=clamp(me.back+(wantBack?dt:-dt)/.2,0,1);
  if(act==='rise')waking(dt);
  if(force){const q=force.f;q.work+=dt;if((force.n-=dt)<0){force.n=.55;hit('spark',q)}
    if(Math.hypot(me.x-force.x,me.z-force.z)>.4||me.back>.6)force=null;
    else if(q===tr.door){if(tr.v>.05)force=null;else if(q.work>=2.2){force=null;return win()}}
    else if(q.work>=T.fuse){q.on=true;force=null;done++;hit('power');lightUp();paT=Math.max(paT,16);gooT=Math.max(gooT,9);
      speak(['y_one','y_two','y_ride'][done-1]);after(2.6,()=>{if(done<3)speak('pa_'+done)});if(done===1){tr.on=tr.go=true;after(6.8,()=>speak('pa_train'));after(11.6,()=>speak('y_train'));after(12,()=>tip(touch?'You drive the train now. Use Train and Points.':'You drive the train now. F stops it or starts it. R switches the points.',14))}if(done===3){try{signs()}catch(e){}}}}
  rail(dt);if(tipT>0&&(tipT-=dt)<=0)tip('');
  if(!told.shut&&act==='play'&&Math.hypot(me.x-M.exit.x,me.z)<3){told.shut=1;speak('y_shut')}
  follow(dt);if(act==='play'&&mode==='play')mind(dt);
}
// the cup, the lights, and what is standing at the far end of the platform
function waking(dt){
  const a=riseT;riseT+=dt;const cue=(t,f)=>{if(a<t&&riseT>=t)f()};
  cue(2.9,()=>{hit('power');power=.12;hit('spill')});cue(4.6,()=>{it.shown=true;for(let i=0;i<7;i++)puddle(it.x+(Math.random()-.5)*2,it.z+(Math.random()-.5)*1.6,1.6)});
  cue(6,()=>{power=.55;hit('buzz')});cue(7.4,()=>speak('y_hello'));cue(10.2,()=>{speak('g_mine',it.x,it.z,3.2)});
  cue(12.6,()=>{act='play';it.on=true;it.trail=[];const t=tileOf(me.x,me.z);for(let i=it.tile[0]-1;i>=t[0];i--)it.trail.push([i,19]);if(t[1]!==19)it.trail.push(t);me.tile=t;speak('pa_closed');after(7,()=>speak('y_shift'));after(12,()=>speak('y_exit'));after(18.5,()=>speak('y_walk'))});
  if(riseT>4.8&&riseT<9.6){let d=Math.atan2(-(it.x-me.x),-(it.z-me.z))-me.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));me.yaw+=d*(1-Math.exp(-3.2*dt));me.pitch=lerp(me.pitch,.02,1-Math.exp(-3*dt))}
}
// it does not need to hurry you. the station does that
function mind(dt){
  const sp=Math.hypot(me.vx,me.vz);stillT=sp<.3&&!force?stillT+dt:0;
  if((annT-=dt)<0&&sayT<=0&&it.on&&it.lead>9&&done<4){const o=stillT>4?'pa_still':force?'pa_box':me.back>.5?'pa_back':M.isRing.has(key(...tileOf(me.x,me.z)))?'pa_tun':'pa_hall';announce(o)}
  if(tr.v>.6){const c=tr.cars[0],dx=me.x-c.x,dz=me.z-c.z,d=Math.hypot(dx,dz);if((tr.horn-=dt)<0&&d<26&&(dx*c.hx+dz*c.hz)/d>.8&&M.isRing.has(key(...tileOf(me.x,me.z)))){tr.horn=5;hit('horn')}}
  if(sayT<=0&&(paT-=dt)<0&&!force&&done<4){paT=26+Math.random()*16;const o=['pa_behind','pa_drink','pa_close','pa_run'].filter(k=>!told[k]&&(k!=='pa_run'||told.ran)&&(k!=='pa_close'||it.lead<20));if(o.length&&me.z>4){const k=o[Math.random()*o.length|0];told[k]=1;speak(k)}}
  if(sayT<=0&&(gooT-=dt)<0&&it.lead<19){gooT=11+Math.random()*9;const o=['g_give','g_walk','g_where','g_know','g_time'].filter(k=>!told[k]);const k=o.length?o[Math.random()*o.length|0]:'g_give';told[k]=1;speak(k,it.x,it.z,3)}
  if((trainT-=dt)<0){trainT=48+Math.random()*30;if(ac)play('x_train',null,.8)}
  // now and then a sign tells you something else
  if(trick){trick.t-=dt;if(trick.t<0){trick=null;signs()}}
  else if((trickT-=dt)<0){const s=M.signs.find(s=>{const dx=s.x-me.x,dz=s.z-me.z,d=Math.hypot(dx,dz);return d>9&&d<22&&(-dx*Math.sin(me.yaw)-dz*Math.cos(me.yaw))/d>.8&&D[s.h][0]*dx+D[s.h][1]*dz>0&&sees(me.x,me.z,s.x,s.z)});if(s){trickT=34+Math.random()*20;trick={s,t:4.5};signs();hit('flip',s)}else trickT=.4}
}

/* ---------- sound ---------- */
const raw={},buf={};let ac=null,loud,bed,master,rev,nz,heart=0,muted=false,whisk=6,rumble,clack=0;
function audio(){
  if(ac){ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  master=ac.createGain();master.gain.value=muted?0:.85;bed=ac.createGain();const c=ac.createDynamicsCompressor();master.connect(bed);bed.connect(c);c.connect(ac.destination);loud=ac.createGain();loud.gain.value=muted?0:.96;loud.connect(ac.destination);
  for(const k in raw)decode(k);
  const n=ac.sampleRate*2;nz=ac.createBuffer(1,n,ac.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const ir=ac.createBuffer(2,ac.sampleRate*2.6,ac.sampleRate);for(let k=0;k<2;k++){const b=ir.getChannelData(k);for(let i=0;i<b.length;i++)b[i]=(Math.random()*2-1)*Math.pow(1-i/b.length,3)}
  rev=ac.createConvolver();rev.buffer=ir;const g=ac.createGain();g.gain.value=.4;rev.connect(g);g.connect(master);
  for(const [f,q,v] of[[190,.6,.09],[70,.7,.16]]){const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),a=ac.createGain();s.buffer=nz;s.loop=true;fl.type='lowpass';fl.frequency.value=f;fl.Q.value=q;a.gain.value=v;s.connect(fl);fl.connect(a);a.connect(master);s.start()}
  {const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain(),p=ac.createPanner();s.buffer=nz;s.loop=true;fl.type='lowpass';fl.frequency.value=150;g.gain.value=0;p.panningModel='HRTF';p.refDistance=4;s.connect(fl);fl.connect(g);g.connect(p);p.connect(master);p.connect(rev);s.start();rumble={g,p,fl}}
  for(const [f,v,t] of[[50,.03,'sine'],[100,.016,'sawtooth'],[36.5,.05,'sine'],[38.9,.05,'sine']]){const o=ac.createOscillator(),a=ac.createGain(),l=ac.createBiquadFilter();o.type=t;o.frequency.value=f;l.type='lowpass';l.frequency.value=320;a.gain.value=v;o.connect(l);l.connect(a);a.connect(master);o.start()}
}
const decode=k=>ac.decodeAudioData(raw[k].slice(0)).then(b=>{buf[k]=b},()=>{});
function at(x,z,y=1){const p=ac.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=2;p.rolloffFactor=1;if(p.positionX){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z}else p.setPosition(x,y,z);const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=sees(x,z,me.x,me.z)?9500:1100;p.connect(f);f.connect(master);f.connect(rev);setTimeout(()=>{p.disconnect();f.disconnect()},9000);return p}
function play(k,dst,v=1,rate=1,n=0){if(!ac)return;if(!buf[k]){if(raw[k]&&n<20)setTimeout(()=>{if(mode==='play')play(k,dst,v,rate,n+1)},120);return}const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[k];s.playbackRate.value=rate;g.gain.value=v;s.connect(g);g.connect(dst||master);s.start()}
function quiet(v,t=.01){if(ac){bed.gain.cancelScheduledValues(ac.currentTime);bed.gain.setTargetAtTime(v,ac.currentTime,t)}}
function slam(k){quiet(0,.004);if(ac&&buf[k]){const s=ac.createBufferSource();s.buffer=buf[k];s.connect(loud);s.start()}}
function puff(f,dur,vol,type='lowpass',to=f,dst=master,t0=0){const t=ac.currentTime+t0,s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nz;s.loop=true;fl.type=type;fl.frequency.setValueAtTime(f,t);fl.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(fl);fl.connect(g);g.connect(dst);s.start(t,Math.random());s.stop(t+dur)}
function tone(f,to,dur,vol,type='sine',dst=master,t0=0,att=.012){const t=ac.currentTime+t0,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(.0008,t);g.gain.exponentialRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(dst);o.start(t);o.stop(t+dur)}
const snd={
  step:v=>{puff(1100,.06,.2*v);puff(380,.1,.2*v);puff(900,.05,.06*v,'bandpass',900,rev)},
  slap:()=>play('x_step'+(Math.random()*3|0),at(it.x,it.z,.1),2.4,.88+Math.random()*.2),
  spark:f=>{const p=at(f.x,f.z,1.3);puff(3800,.06,.8,'bandpass',2500,p);tone(100,100,.4,.35,'sawtooth',p);tone(1500+Math.random()*900,700,.05,.3,'square',p,.1)},
  power:()=>{tone(66,40,.8,.9);puff(2600,.12,.6,'lowpass',300);tone(100,100,1.6,.1,'sawtooth',master,.15,.4)},
  buzz:()=>{tone(100,100,1.2,.14,'sawtooth');puff(4200,.05,.2,'bandpass')},
  spill:()=>play('x_pour',at(it.x,it.z,.3),3.5),
  flip:s=>{const p=at(s.x,s.z,2.4);for(let i=0;i<9;i++)puff(2400,.025,.7,'bandpass',1800,p,i*.05)},
  horn:()=>{const c=tr.cars[0],p=at(c.x,c.z,2);for(const f of[311,370,466])tone(f,f*.99,1.5,.5,'sawtooth',p,0,.03)},
  brake:()=>{const c=tr.cars[0],p=at(c.x,c.z,.4);tone(2300,1500,1.7,.35,'sine',p,0,.2);puff(3000,1.5,.5,'bandpass',1500,p);puff(1800,.5,.9,'highpass',900,p,1.6)},release:()=>{const c=tr.cars[0],p=at(c.x,c.z,.4);puff(2600,.6,1.1,'highpass',1200,p);tone(70,140,2.4,.4,'sawtooth',p,.4,.8)},
  points:()=>{const p=at(38,22,.2);tone(140,70,.12,2,'square',p,.3);puff(1900,.08,2,'bandpass',900,p,.36)},radio:()=>{puff(2300,.12,.16,'bandpass',1800);tone(1200,1200,.07,.1,'sine',master,.1)},
  splash:()=>{const p=at(it.x,it.z,.8);tone(110,30,.6,2.4,'sine',p);puff(1500,.5,2.6,'lowpass',200,p);play('x_pour',p,4,1.3)},
  win:()=>[262,330,392,523].forEach((f,i)=>tone(f,f,3.2,.1,'sine',master,i*.25,.2))
};
const hit=(k,a)=>{if(ac&&snd[k])try{snd[k](a)}catch(e){console.warn(k,e)}};
function ambience(dt){
  if(!ac)return;const L=ac.listener,y=me.yaw+Math.PI*ease(me.back),fx=-Math.sin(y),fz=-Math.cos(y);
  if(L.positionX){L.positionX.value=me.x;L.positionY.value=1.6;L.positionZ.value=me.z;L.forwardX.value=fx;L.forwardY.value=0;L.forwardZ.value=fz;L.upX.value=0;L.upY.value=1;L.upZ.value=0}else{L.setPosition(me.x,1.6,me.z);L.setOrientation(fx,0,fz,0,1,0)}
  if(rumble){const c=tr.cars[0]||{x:0,z:0},p=rumble.p;if(p.positionX){p.positionX.value=c.x;p.positionY.value=1;p.positionZ.value=c.z}else p.setPosition(c.x,1,c.z);rumble.g.gain.setTargetAtTime(mode==='play'?tr.v/4.1*2.6:0,ac.currentTime,.1);if(mode==='play'&&tr.v>1&&(clack-=dt*tr.v)<0){clack=4;const q=at(c.x,c.z,.2);tone(150,70,.07,1.1,'triangle',q);tone(140,70,.07,.9,'triangle',q,.11)}}
  if(mode!=='play'||!it.on)return;const near=clamp(1-(it.lead-3)/18,0,1);
  if((heart-=dt)<0){heart=lerp(1.25,.36,near);if(near>.08){tone(58,36,.15,.08+near*.65);tone(52,32,.16,.06+near*.4,'sine',master,.16)}}
  if((whisk-=dt)<0){whisk=7+Math.random()*6;play('x_whisk',at(it.x,it.z,1.6),2.2)}
}

/* ---------- picture ---------- */
let R3,scene,cam,torch,pts=[],tx={},lampAt=[],lampMesh,thing,heads=[],eyes=[],slime,slimeN=0,signMesh,atlas,cup,bars,boxes=[],trainWin,street,hemi,A,B;
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t};
const speck=(base,a,b)=>cv(256,256,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=Math.random()<.5?`rgba(0,0,0,${Math.random()*a})`:`rgba(255,255,240,${Math.random()*b})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,1+Math.random()*3)}});
function art(){
  tx.floor=cv(512,512,(g,w,h)=>{for(let y=0;y<4;y++)for(let x=0;x<4;x++){const l=96+Math.random()*16;g.fillStyle=`rgb(${l},${l},${l-5})`;g.fillRect(x*128,y*128,128,128);for(let i=0;i<150;i++){const q=Math.random()*70|0;g.fillStyle=`rgba(${q},${q},${q},.45)`;g.fillRect(x*128+Math.random()*126,y*128+Math.random()*126,2,2)}g.strokeStyle='#3a3b38';g.lineWidth=3;g.strokeRect(x*128,y*128,128,128)}for(let i=0;i<9;i++){const x=Math.random()*w,y=Math.random()*h,r=30+Math.random()*70,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'#15180f80');q.addColorStop(1,'#15180f00');g.fillStyle=q;g.fillRect(0,0,w,h)}});
  tx.ceil=cv(256,256,(g,w,h)=>{g.fillStyle='#8a8d86';g.fillRect(0,0,w,h);g.strokeStyle='#4c4f49';g.lineWidth=2;for(let i=0;i<=8;i++){g.beginPath();g.moveTo(0,i*32);g.lineTo(w,i*32);g.stroke()}});
  tx.rough=speck('#a8a8a2',.3,.12);
  tx.skin.repeat.set(3,1.6);for(const k of['wall','conc','skin'])tx[k].wrapS=tx[k].wrapT=THREE.MirroredRepeatWrapping,tx[k].anisotropy=8;for(const k of['floor','ceil','rough'])tx[k].wrapS=tx[k].wrapT=THREE.RepeatWrapping;
  tx.blob=cv(128,128,(g,w)=>{g.translate(64,64);for(let i=0;i<16;i++){const a=Math.random()*6.3,d=Math.random()*30,r=8+Math.random()*20,q=g.createRadialGradient(Math.cos(a)*d,Math.sin(a)*d,0,Math.cos(a)*d,Math.sin(a)*d,r);q.addColorStop(0,'#fff');q.addColorStop(.7,'#fff');q.addColorStop(1,'#fff0');g.fillStyle=q;g.fillRect(-64,-64,w,w)}});
  tx.glow=cv(32,32,g=>{const q=g.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(.35,'#e6ffd0a0');q.addColorStop(1,'#0000');g.fillStyle=q;g.fillRect(0,0,32,32)});
  // one picture holds every word on every sign
  const F='"Archivo Narrow","Arial Narrow",Arial,sans-serif';atlas=cv(1024,512,(g,w,h)=>{g.fillStyle='#0d120c';g.fillRect(0,0,w,h);const rows=[['A','Rozdzielnia','Fuse box','#e8b93a'],['B','Rozdzielnia','Fuse box','#e0683c'],['C','Rozdzielnia','Fuse box','#4fa3d8'],['M','Tory','Train line','#8fce3c'],['!','ZA TOBĄ','Behind you','#d8342a']];
    g.textBaseline='middle';rows.forEach(([a,b,c,col],i)=>{const y=i*80;g.fillStyle=i===4?'#d8342a':'#0d120c';g.fillRect(0,y,820,80);g.fillStyle=col;if(i!==4)g.fillRect(8,y+8,64,64);g.fillStyle=i===4?'#fff':'#0d120c';g.textAlign='center';g.font=`700 52px ${F}`;g.fillText(a,40,y+43);g.textAlign='left';g.fillStyle='#fff';g.font=`700 56px ${F}`;g.fillText(b,96,y+43);const m=g.measureText(b).width;g.fillStyle=i===4?'#ffd9d4':'#aab5a3';g.font=`400 40px ${F}`;g.fillText(c,116+m,y+45)});
    const arrow=(y,bg)=>{g.fillStyle=bg;g.fillRect(864,y,160,160);g.strokeStyle='#fff';g.lineWidth=20;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(944,y+130);g.lineTo(944,y+34);g.moveTo(902,y+76);g.lineTo(944,y+32);g.lineTo(986,y+76);g.stroke()};arrow(0,'#0d120c');arrow(170,'#d8342a')});
  const poster=(f)=>cv(256,384,(g,w,h)=>{f(g,w,h);for(let i=0;i<60;i++){g.fillStyle=`rgba(20,24,12,${Math.random()*.25})`;g.fillRect(Math.random()*w,Math.random()*h,Math.random()*30,2+Math.random()*20)}}),txt=(g,t,y,s,c='#fff')=>{g.fillStyle=c;g.textAlign='center';g.font=`700 ${s}px ${F}`;g.fillText(t,128,y)},cupAt=(g,x,y,s)=>{g.fillStyle='#f4f1e4';g.beginPath();g.moveTo(x-34*s,y);g.lineTo(x+34*s,y);g.lineTo(x+25*s,y+92*s);g.lineTo(x-25*s,y+92*s);g.fill();g.fillStyle='#7ba63a';g.fillRect(x-31*s,y+26*s,62*s,38*s)};
  tx.posters=[poster((g,w,h)=>{g.fillStyle='#58822a';g.fillRect(0,0,w,h);txt(g,'MATCHA',70,58);cupAt(g,128,120,1.5);txt(g,'2 za 1',320,52);txt(g,'dopóki idziesz',356,24)}),
    poster((g,w,h)=>{g.fillStyle='#ece7d6';g.fillRect(0,0,w,h);txt(g,'ZGUBIONO',66,48,'#a02a1e');cupAt(g,128,100,1.3);txt(g,'jeden napój',270,32,'#222');txt(g,'Oddaj.',330,44,'#222')}),
    poster((g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#f2a65a');s.addColorStop(1,'#c9486a');g.fillStyle=s;g.fillRect(0,0,w,h);g.fillStyle='#3a1f3d';palace(g,128,330,1.25);g.fillRect(0,330,w,60);txt(g,'WARSZAWA',50,46);txt(g,'zostań na dłużej',366,24)}),
    poster((g,w,h)=>{g.fillStyle='#20303c';g.fillRect(0,0,w,h);txt(g,'NIE BIEGAJ',80,46);g.fillStyle='#e8b93a';g.beginPath();g.arc(128,170,26,0,7);g.fill();g.fillRect(114,196,28,80);g.fillRect(100,270,20,50);g.fillRect(136,270,20,50);txt(g,'On też nie biega.',362,28)})];
}
// the Palace of Culture, as a silhouette
function palace(g,x,y,s){const r=(w,h,b)=>g.fillRect(x-w*s/2,y-(b+h)*s,w*s,h*s);r(150,26,0);r(100,44,0);r(44,120,0);r(34,150,0);r(22,172,0);r(12,190,0);for(const q of[-1,1])for(const w of[44,68])g.fillRect(x+q*w*s-4*s,y-58*s,8*s,20*s);g.beginPath();g.moveTo(x-5*s,y-190*s);g.lineTo(x,y-250*s);g.lineTo(x+5*s,y-190*s);g.fill()}
function build(){
  R3=new THREE.WebGLRenderer({canvas:$('view'),antialias:true});R3.setPixelRatio(Math.min(devicePixelRatio||1,1.4));R3.shadowMap.enabled=true;R3.shadowMap.type=THREE.PCFSoftShadowMap;
  cam=new THREE.PerspectiveCamera(74,1,.04,90);cam.rotation.order='YXZ';A=new THREE.Vector3();B=new THREE.Vector3();art();reset();size();addEventListener('resize',size);
}
const HT=t=>t===3||t===4?4.4:t===2?3.6:3.25;
function world(){
  if(scene)scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)[].concat(o.material).forEach(m=>m.dispose())});
  scene=new THREE.Scene();scene.background=new THREE.Color(0x050704);scene.fog=new THREE.FogExp2(0x060905,.036);scene.add(cam);pts=[];heads=[];eyes=[];boxes=[];lampAt=[];
  hemi=new THREE.HemisphereLight(0xc4d6c0,0x20261c,.2);scene.add(hemi);
  torch=new THREE.SpotLight(0xf3f6ff,1.25,17,.55,.6,1.1);torch.castShadow=true;torch.shadow.mapSize.set(1024,1024);torch.shadow.camera.near=.15;torch.shadow.camera.far=17;torch.shadow.bias=-.003;scene.add(torch,torch.target);
  for(let i=0;i<5;i++){const p=new THREE.PointLight(0xffffff,0,12,1.35);scene.add(p);pts.push(p)}
  const P=(c,m,s=10,sp=0x20221e)=>new THREE.MeshPhongMaterial({color:c,map:m||null,shininess:s,specular:sp});
  const def={floor:[P(0xa9aba2,tx.floor,40,0x3a3c36),4],wall:[P(0xb3b6a8,tx.wall,45,0x33362f),1.9],conc:[P(0x8f8f88,tx.conc,6),3.4],dirt:[P(0x4d4a44,tx.rough,4),2],ceil:[P(0x8d9088,tx.ceil,5),4],dark:[P(0x24282a,null,30),1],steel:[P(0x8b9294,tx.rough,70,0x4a4e50),1.5],band:[P(0x5f8d2c,null,40),1],yellow:[P(0xc7a52c,tx.rough,10),1],wood:[P(0x6e4c30,tx.rough,12),1],red:[P(0x9b2f24,null,40),1],body:[P(0xb9bfc0,tx.rough,80,0x4a4e50),3],stair:[P(0x7f827b,tx.rough,8),1.2]};
  const bag={};for(const k in def)bag[k]={p:[],n:[],u:[]};
  const quad=(k,a,b,c,d,n,u)=>{const g=bag[k],s=def[k][1];for(const i of[0,1,2,0,2,3]){g.p.push(...[a,b,c,d][i]);g.n.push(...n);g.u.push(u[i][0]/s,u[i][1]/s)}};
  const box=(k,x0,y0,z0,x1,y1,z1)=>{const r=(a,c,d,e)=>[[a,d],[c,d],[c,e],[a,e]];
    quad(k,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],r(x0,x1,y0,y1));quad(k,[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],r(x1,x0,y0,y1));quad(k,[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],r(z1,z0,y0,y1));quad(k,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],r(z0,z1,y0,y1));quad(k,[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],[[x0,z1],[x1,z1],[x1,z0],[x0,z0]]);quad(k,[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0],[[x0,z0],[x1,z0],[x1,z1],[x0,z1]])};
  // a flat piece of wall on side n of tile (i,j), seen from inside the tile
  const wall=(k,i,j,n,y0,y1,o=0)=>{const x0=i*TS+o,x1=i*TS+TS-o,z0=j*TS+o,z1=j*TS+TS-o,r=[[0,y0],[TS,y0],[TS,y1],[0,y1]].map(([a,b])=>[a+(i*7+j*3)%5*TS,b]);
    if(n===0)quad(k,[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[0,0,1],r);if(n===2)quad(k,[x1,y0,z1],[x0,y0,z1],[x0,y1,z1],[x1,y1,z1],[0,0,-1],r);if(n===3)quad(k,[x0,y0,z1],[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[1,0,0],r);if(n===1)quad(k,[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],[-1,0,0],r)};
  const spots=[];
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const t=M.G(i,j);if(!t)continue;const x0=i*TS,z0=j*TS,x1=x0+TS,z1=z0+TS,h=HT(t),y=t===4?-1.05:0,tun=t===2||t===4;
    quad(tun?'dirt':'floor',[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],[0,1,0],[[x0,z1],[x1,z1],[x1,z0],[x0,z0]]);quad(tun?'conc':'ceil',[x0,h,z0],[x1,h,z0],[x1,h,z1],[x0,h,z1],[0,-1,0],[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]);
    for(let n=0;n<4;n++){const u=i+D[n][0],v=j+D[n][1],q=M.G(u,v);
      if(!q){if(i===M.exit.i&&j===0&&n===0)continue;if(tun){wall('conc',i,j,n,y,h);if(t===2){wall('dark',i,j,n,2.35,2.43,.05);wall('dark',i,j,n,2.52,2.57,.05);wall('steel',i,j,n,1.98,2.1,.07)}}
        else{wall('wall',i,j,n,0,h);wall('dark',i,j,n,0,.16,.02);wall('band',i,j,n,t===3?2.5:1.62,t===3?2.86:1.74,.015);if(t===1&&(i*31+j*17+n*7)%6===0&&!M.fuses.some(f=>f.i===i&&f.j===j&&f.w===n))spots.push([i,j,n])}}
      else if(HT(q)<h)wall(tun?'conc':'wall',i,j,n,HT(q),h);if(q===4&&t===3)wall('conc',i,j+1,0,-1.05,0,-.001);
      if(t===2&&q===2){const e=D[n],cx=x0+TS/2,cz=z0+TS/2;for(const s of[-.72,.72]){const px=e[1]?s:0,pz=e[0]?s:0,ax=cx+px,az=cz+pz,bx=ax+e[0]*TS/2,bz=az+e[1]*TS/2;box('steel',Math.min(ax,bx)-.035,0,Math.min(az,bz)-.035,Math.max(ax,bx)+.035,.09,Math.max(az,bz)+.035)}for(let k=0;k<3;k++){const o=.35+k*.65,ax=cx+e[0]*o,az=cz+e[1]*o;e[0]?box('wood',ax-.1,0,az-1.05,ax+.1,.035,az+1.05):box('wood',ax-1.05,0,az-.1,ax+1.05,.035,az+.1)}}}
    // lamps
    const lit=t===3?j===19:t===1?(i+j)%2===0||(i*5+j*3)%7===0:t===2?(i*3+j*5)%4===0:false;if(lit){const r=t===3?1:((i*73+j*151)%97)/97;lampAt.push({x:x0+TS/2,y:h-.06,z:z0+TS/2,s:t===2?.42:r<.14?0:r<.26?-1:1,ph:r*20,b:0,wide:t===3})}}
  // platform: edge, columns, bench
  const hx0=HALL.i0*TS,hx1=(HALL.i1+1)*TS;box('yellow',hx0,.001,21*TS-.75,hx1,.012,21*TS-.45);for(const [x,z] of posts){box('wall',x-.3,0,z-.3,x+.3,4.4,z+.3);box('band',x-.31,2.5,z-.31,x+.31,2.86,z+.31);box('dark',x-.32,0,z-.32,x+.32,.16,z+.32)}
  box('wood',BENCH.x-1,.42,BENCH.z-.22,BENCH.x+1,.48,BENCH.z+.22);box('wood',BENCH.x-1,.62,BENCH.z-.25,BENCH.x+1,.92,BENCH.z-.2);for(const s of[-.8,.8])box('dark',BENCH.x+s-.04,0,BENCH.z-.2,BENCH.x+s+.04,.42,BENCH.z+.2);
  // the train you slept on
  const tz=21*TS+.25;box('body',hx0-6,-.7,tz,hx1+10,3,tz+2.9);box('dark',hx0-6,3,tz+.2,hx1+10,3.25,tz+2.7);box('band',hx0-6,.05,tz-.012,hx1+10,.32,tz);box('dark',hx0-6,-1,tz+.3,hx1+10,-.7,tz+2.6);
  const win=[];trainWin=new THREE.MeshBasicMaterial({color:0xffffff});for(let x=hx0-3;x<hx1+6;x+=6){for(const o of[0,1.55])win.push([x+o,1.72,1.35,1]);for(const o of[-.72,-1.42])win.push([x+3.9+o+.9,1.35,.55,1.7]);box('dark',x+2.75,.02,tz-.02,x+4.35,2.55,tz-.002)}
  {const g=[];for(const [x,y,w,h] of win){const q=new THREE.PlaneGeometry(w,h);q.rotateY(Math.PI);q.translate(x,y,tz-.03);g.push(q)}const m=new THREE.Group();for(const q of g)m.add(new THREE.Mesh(q,trainWin));scene.add(m)}
  // way out: shutter and stairs
  const ex=M.exit.i*TS;for(let k=0;k<20;k++)box('stair',ex,k*.275-.4,-1-k*.5-.5,ex+TS,k*.275+.14,-1-k*.5);box('floor',ex,-.1,-1,ex+TS,0,0);box('stair',ex,4.9,-16,ex+TS,5.35,-10.9);for(const s of[ex-.2,ex+TS])box('wall',s,-.4,-16,s+.2,9,0);box('ceil',ex,HT(1),-3.4,ex+TS,HT(1)+.2,0);
  const day=new THREE.Mesh(new THREE.PlaneGeometry(TS+2,7),new THREE.MeshBasicMaterial({color:0xf6dcc0,fog:false}));day.position.set(ex+TS/2,8.2,-15.8);scene.add(day);const dl=new THREE.PointLight(0xffd9b0,1.5,20,1.2);dl.position.set(ex+TS/2,8,-11);scene.add(dl);
  bars=new THREE.Group();{const m=new THREE.MeshPhongMaterial({color:0x70777a,shininess:70});for(let k=0;k<14;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(TS,.05,.05),m);b.position.set(ex+TS/2,.12+k*.2,.22);bars.add(b)}for(let k=0;k<9;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(.04,2.8,.04),m);b.position.set(ex+.2+k*.45,1.4,.24);bars.add(b)}}scene.add(bars);
  for(const k in bag){const b=bag[k];if(!b.p.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));const m=new THREE.Mesh(g,def[k][0]);m.receiveShadow=true;m.castShadow=!['floor','ceil'].includes(k);if(k==='wall'||k==='conc')def[k][0].side=THREE.DoubleSide;scene.add(m)}
  // posters
  spots.forEach(([i,j,n],q)=>{const [x,z]=mid(i,j),m=new THREE.Mesh(new THREE.PlaneGeometry(1,1.5),new THREE.MeshPhongMaterial({map:tx.posters[q%4],shininess:50,specular:0x333333}));m.position.set(x+D[n][0]*(TS/2-.03),1.45,z+D[n][1]*(TS/2-.03));m.rotation.y=Math.atan2(-D[n][0],-D[n][1]);scene.add(m)});
  // station name
  const nm=cv(1024,128,(g,w,h)=>{g.fillStyle='#4f7a22';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='700 92px "Archivo Narrow","Arial Narrow",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('ZIELONA',w/2,h/2+6)});for(const i of[7,11]){const m=new THREE.Mesh(new THREE.PlaneGeometry(5.6,.7),new THREE.MeshPhongMaterial({map:nm,shininess:40}));m.position.set(i*TS+2,3.35,19*TS+.03);scene.add(m)}
  // fuse boxes
  M.fuses.forEach((f,n)=>{const g=new THREE.Group(),m=(w,h,d,c,x,y,z,b)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),b?new THREE.MeshBasicMaterial({color:c}):new THREE.MeshPhongMaterial({color:c,shininess:50}));o.position.set(x,y,z);o.castShadow=!b;g.add(o);return o},col=[0xe8b93a,0xe0683c,0x4fa3d8][n];m(1.1,1.5,.2,0x59605c,0,1.35,.02);m(.98,.24,.02,col,0,1.93,.13);const lamp=m(.16,.16,.05,0xff2a1c,.33,1.62,.14,true);for(let k=0;k<4;k++)m(.1,.3,.06,0x1d211f,-.36+k*.17,1.2,.14);const lever=m(.09,.42,.08,0xc23a2a,.33,1.15,.17);
    const l=cv(256,64,(c,w,h)=>{c.fillStyle='#'+col.toString(16).padStart(6,'0');c.fillRect(0,0,w,h);c.fillStyle='#10140e';c.font='700 46px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('ABC'[n]+'  230 V',w/2,h/2+3)}),q=new THREE.Mesh(new THREE.PlaneGeometry(.96,.24),new THREE.MeshPhongMaterial({map:l}));q.position.set(0,1.93,.142);g.add(q);g.position.set(f.x,0,f.z);g.rotation.y=Math.atan2(f.nx,f.nz);scene.add(g);boxes.push({f,lamp,lever})});
  // lamps, slime, signs, cup
  lampMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1.5,.07,.28),new THREE.MeshBasicMaterial(),lampAt.length);const m4=new THREE.Matrix4(),c0=new THREE.Color();lampAt.forEach((l,i)=>{m4.makeScale(l.wide?1.8:1,1,1).setPosition(l.x,l.y,l.z);lampMesh.setMatrixAt(i,m4);lampMesh.setColorAt(i,c0)});lampMesh.frustumCulled=false;scene.add(lampMesh);
  slime=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshPhongMaterial({color:0x5c8f22,map:tx.blob,transparent:true,depthWrite:false,shininess:140,specular:0xa8d070,polygonOffset:true,polygonOffsetFactor:-2}),170);slime.count=0;slime.frustumCulled=false;slimeN=0;scene.add(slime);
  signMesh=null;signs();
  cup=new THREE.Group();{const p=new THREE.MeshPhongMaterial({color:0xf3f0e2,shininess:30}),b=new THREE.MeshPhongMaterial({color:0x6f9d31,shininess:30}),l=new THREE.MeshPhongMaterial({color:0x2d3328,shininess:60}),y=(a,c,h,m,o)=>{const q=new THREE.Mesh(new THREE.CylinderGeometry(a,c,h,18),m);q.position.y=o;q.castShadow=true;cup.add(q)};y(.052,.04,.16,p,0);y(.05,.0455,.06,b,0);y(.055,.055,.016,l,.086)}cup.position.set(CUP.x,CUP.y,CUP.z);scene.add(cup);
  monster();skyline();trainSet();
}
let cars=[],headL,headS=[],pointM;
function trainSet(){
  cars=[];headS=[];const m=(c,s=60,o={})=>new THREE.MeshPhongMaterial(Object.assign({color:c,shininess:s,specular:0x444c4e,map:tx.rough},o)),body=m(0xaeb5b4),band=m(0x5f8d2c),dark=m(0x1d2224),b=(g,k,w,h,d,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),k);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o};
  const pic=n=>cv(512,128,(g,w,h)=>{g.fillStyle='#12160f';g.fillRect(0,0,w,h);for(const x of[14,180,346]){const q=g.createLinearGradient(0,14,0,96);q.addColorStop(0,'#f6f0c4');q.addColorStop(1,'#a3a77a');g.fillStyle=q;g.fillRect(x,14,152,84);g.fillStyle='#5d6a3d';g.fillRect(x,78,152,20)}if(n===1){g.fillStyle='#0c0f09';g.beginPath();g.ellipse(270,52,11,17,0,0,7);g.fill();g.fillRect(250,68,40,30)}if(n===2)for(const x of[60,112,220,420]){g.fillStyle='#0c0f09';g.beginPath();g.ellipse(x,50,10,16,0,0,7);g.fill();g.fillRect(x-18,65,36,33)}});
  for(let n=0;n<CARS;n++){const g=new THREE.Group();scene.add(g);cars.push(g);b(g,body,2.3,2.2,CAR-.2,0,1.55,0);b(g,dark,2.1,.35,CAR-.3,0,.4,0);b(g,band,2.32,.24,CAR-.18,0,.82,0);b(g,dark,2,.14,CAR-.4,0,2.7,0);const w=new THREE.MeshBasicMaterial({map:pic(n)});for(const s of[-1,1]){const o=new THREE.Mesh(new THREE.PlaneGeometry(CAR-.5,1),w);o.position.set(s*1.165,1.75,0);o.rotation.y=s*Math.PI/2;g.add(o)}g.win=w;
    if(n===0){b(g,dark,1.9,.95,.05,0,1.95,CAR/2-.09);for(const s of[-1,1]){const l=new THREE.Sprite(new THREE.SpriteMaterial({map:tx.glow,color:0xfff2c8,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));l.position.set(s*.75,.95,CAR/2);l.scale.set(.7,.7,1);g.add(l);headS.push(l)}}}
  headL=new THREE.SpotLight(0xfff0c8,0,26,.55,.6,1);scene.add(headL,headL.target);
  tr.door=tr.door||{work:0,x:0,z:0};tr.door.work=0;
  for(const [i,j] of[[9,5],[3,9],[15,9],[6,13]]){const g=new THREE.Group(),[x,z]=mid(i,j);g.position.set(x+(j===9?1.78:.9),0,z+(j===9?0:1.78));scene.add(g);b(g,dark,.24,.6,.18,0,2.3,0);const l=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),new THREE.MeshBasicMaterial({color:0xff3020}));l.position.set(j===9?-.1:0,2.38,j===9?0:-.1);g.add(l);cars.push({sig:l})}
}
function drawTrain(){
  tr.cars.forEach((c,n)=>{const g=cars[n];g.position.set(c.x,0,c.z);g.rotation.y=Math.atan2(c.hx,c.hz);g.win.color.setScalar(tr.on?(n===1&&!calm&&Math.sin(time*13)>.8?.35:.9):.07)});const c=tr.cars[0];headS.forEach(l=>l.material.opacity=tr.on?.95:0);headL.intensity=tr.on?1.5:0;headL.position.set(c.x+c.hx*2.3,1.2,c.z+c.hz*2.3);headL.target.position.set(c.x+c.hx*12,.6,c.z+c.hz*12);for(const g of cars)if(g.sig)g.sig.material.color.setHex(!tr.on?0x301008:tr.go?0x52ff5a:0xff3020);
}
function signs(){ // every board is two triangles per word, all in one mesh
  if(signMesh){scene.remove(signMesh);signMesh.geometry.dispose()}
  const p=[],u=[],add=(cx,cy,cz,rx,rz,w,h,[a,b,c,d],rot=0,o=0)=>{const nx=rz,nz=-rx,q=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([s,t])=>[cx+rx*s-nx*o,cy+t,cz+rz*s-nz*o]);let uv=[[a,d],[c,d],[c,b],[a,b]];for(let k=0;k<rot;k++)uv=[uv[1],uv[2],uv[3],uv[0]];for(const i of[0,1,2,0,2,3]){p.push(...q[i]);u.push(uv[i][0]/1024,1-uv[i][1]/512)}};
  for(const s of M.signs){const odd=trick&&trick.s===s,rows=odd?[4]:done===3?[3]:[0,1,2,3].filter(k=>k===3||!M.fuses[k].on),n=rows.length,rx=-D[s.h][1],rz=D[s.h][0],rh=.2,W2=2.3,top=M.G(s.i,s.j)===2?3.4:3.12;
    add(s.x,top-n*rh/2,s.z,rx,rz,W2+.08,n*rh+.06,[842,30,850,38],0,-.02);
    rows.forEach((k,q)=>{const y=top-rh*(q+.5),t=odd?2:s.to[k];add(s.x+rx*.2,y,s.z+rz*.2,rx,rz,W2-.42,rh-.02,[0,k*80,740,k*80+80],0,.012);const ay=odd?170:0;if(t>=0)add(s.x-rx*(W2/2-.16),y,s.z-rz*(W2/2-.16),rx,rz,rh-.02,rh-.02,[864,ay,1024,ay+160],[0,1,2,3][t],.012)})}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));signMesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:atlas,color:0xc8ccc4,side:THREE.DoubleSide}));signMesh.frustumCulled=false;scene.add(signMesh);
}
function lightUp(){for(const b of boxes)if(b.f.on){b.lamp.material.color.setHex(0x62ff3a);b.lever.position.y=1.42}signs()}
function puddle(x,z,s=1){if(!slime)return;const i=slimeN++%170,m=new THREE.Matrix4(),e=new THREE.Euler(-Math.PI/2,0,Math.random()*6.3),r=(.5+Math.random()*.6)*s;m.compose(new THREE.Vector3(x,.02+i*.00004,z),new THREE.Quaternion().setFromEuler(e),new THREE.Vector3(r,r,r));slime.setMatrixAt(i,m);slime.count=Math.min(170,slimeN);slime.instanceMatrix.needsUpdate=true}
const limb=(p,len,r0,r1,m)=>{const g=new THREE.Group(),c=new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,len,10),m),j=new THREE.Mesh(new THREE.SphereGeometry(r0*1.1,10,8),m);c.position.y=-len/2;c.castShadow=j.castShadow=true;g.add(c,j);p.add(g);return g};
function monster(){
  const m=new THREE.MeshPhongMaterial({color:0xb4c4a0,map:tx.skin,shininess:70,specular:0x33421f,emissive:0x050a02}),pale=new THREE.MeshPhongMaterial({color:0x9dbb62,shininess:50,specular:0x9cc060});thing=new THREE.Group();const j=thing.j={};
  // a long coat of thick tea, running down into the floor
  const coat=(prof,seg=30)=>{const g=new THREE.LatheGeometry(prof.map(([r,y])=>new THREE.Vector2(r,y)),seg),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),k=1+.09*Math.sin(a*9)*clamp((1.7-y)/1.7,0,1)+.05*Math.sin(a*4+y*5);p.setXYZ(i,x*k,y,z*k*.74)}g.computeVertexNormals();const o=new THREE.Mesh(g,m);o.castShadow=true;return o};
  j.low=coat([[.46,0],[.36,.05],[.29,.25],[.24,.7],[.22,1.05],[.2,1.2]]);thing.add(j.low);j.top=new THREE.Group();j.top.position.y=1.12;thing.add(j.top);const t=coat([[.21,-.06],[.2,.2],[.25,.55],[.27,.76],[.2,.88],[.09,.95],[.075,1.12],[.07,1.2]]);j.top.add(t);
  const drip=(p,x,y,z,l,r)=>{const c=new THREE.Mesh(new THREE.ConeGeometry(r,l,7),m);c.rotation.x=Math.PI;c.position.set(x,y-l/2,z);p.add(c);const b=new THREE.Mesh(new THREE.SphereGeometry(r*.62,7,6),pale);b.position.set(x,y-l*.86,z);p.add(b)};
  for(const s of[-1,1]){const a=limb(j.top,.7,.07,.055,m);a.position.set(s*.27,.78,0);a.rotation.z=s*.07;const f=limb(a,.78,.056,.036,m);f.position.y=-.68;const h=new THREE.Group();h.position.y=-.78;f.add(h);for(let k=0;k<5;k++){const b=limb(h,.24,.019,.012,m);b.rotation.set(.08,0,(k-2)*.16);const e=limb(b,.22,.014,.005,pale);e.position.y=-.24}for(let k=0;k<4;k++)drip(k<2?a:f,(Math.random()-.5)*.04,-.18-k%2*.32,.02,.13+Math.random()*.1,.024);j[s]={a,f,h}}
  scene.add(thing);
  const g=new THREE.PlaneGeometry(1,1,30,30),a=g.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),q=1-(x/.27)**2-((y-.01)/.5)**2;a.setZ(i,q>0?.26*Math.sqrt(q):-.1)}g.computeVertexNormals();j.head=new THREE.Group();scene.add(j.head);
  for(const k of['shut','open']){const f=new THREE.Mesh(g,new THREE.MeshPhongMaterial({map:tx[k],alphaTest:.45,side:THREE.DoubleSide,shininess:30,specular:0x1c2412,emissive:0xffffff,emissiveMap:tx[k],emissiveIntensity:.1}));j.head.add(f);heads.push(f)}
  j.back=new THREE.Mesh(new THREE.SphereGeometry(.2,16,12),m);j.back.scale.set(1.05,2,1.05);j.back.position.set(0,.03,-.08);j.head.add(j.back);
  for(let i=0;i<2;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx.glow,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));j.head.add(s);eyes.push(s)}
}
const EYE=[.123,.04];
function skyline(){ // the street, kept far away until you reach it
  street=new THREE.Group();street.position.set(600,0,0);const pic=cv(1024,512,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h*.8);s.addColorStop(0,'#3d5a86');s.addColorStop(.5,'#d98d74');s.addColorStop(1,'#ffd49a');g.fillStyle=s;g.fillRect(0,0,w,h);g.fillStyle='#b77a78';for(let i=0;i<26;i++)g.fillRect(i*42-10,h*.8-30-Math.random()*70,30+Math.random()*30,200);g.fillStyle='#5b4058';palace(g,560,h*.8,1.32);for(const [x,y,b] of[[60,170,92],[185,128,70],[300,205,60],[760,215,66],[850,150,84],[960,190,70]]){g.fillStyle='#3a2c40';g.fillRect(x-b/2,h*.8-y,b,y+20);g.fillStyle='#ffd98c';for(let q=0;q<26;q++)if(Math.random()<.4)g.fillRect(x-b/2+6+(q%5)*(b-10)/5,h*.8-y+10+(q/5|0)*26,5,8)}g.fillStyle='#2a2530';g.fillRect(0,h*.8,w,h)});
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(110,55),new THREE.MeshBasicMaterial({map:pic,fog:false}));sky.position.set(-4,16.2,-30);street.add(sky);const b=(w,h,d,c,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:c,fog:false}));o.position.set(x,y,z);street.add(o)};
  b(60,.1,30,0x3b3540,0,-.05,-10);for(const z of[-11,-12.2])b(60,.02,.08,0xe0a27c,0,.02,z);b(60,.16,3,0x5a5058,0,.04,-3.5);
  b(8,3.4,2,0x2b2530,7.4,1.7,-6);b(5.6,1.9,.1,0xffe3a6,7.2,1.35,-4.95);b(.12,1.9,.12,0x2b2530,7.2,1.35,-4.88);const s=new THREE.Mesh(new THREE.PlaneGeometry(5.6,.8),new THREE.MeshBasicMaterial({fog:false,map:cv(512,74,(g,w,h)=>{g.fillStyle='#5f8d2c';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='700 56px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('MATCHA  ·  otwarte',w/2,h/2+3)})}));s.position.set(7.2,2.85,-4.94);street.add(s);
  street.visible=false;scene.add(street);
}
function size(){const w=innerWidth,h=innerHeight;R3.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?86:74;cam.updateProjectionMatrix()}
function pose(dt){
  const j=thing.j,ph=it.walk*3.4,s=Math.sin(ph);thing.position.set(it.x,0,it.z);thing.rotation.y=Math.atan2(it.hx,it.hz);
  const up=act==='rise'?ease(clamp((riseT-4.6)/3.4,0,1)):1;thing.scale.set(lerp(1.7,1,up),lerp(.03,.94,up),lerp(1.7,1,up));
  j.top.rotation.set(.1,s*.06,s*.035);j.low.rotation.z=-s*.03;j.low.scale.z=1+.06*Math.cos(ph*2);for(const q of[-1,1]){j[q].a.rotation.x=-.1+s*q*.13;j[q].f.rotation.x=-.12}
  A.set(0,2.23*up+.02,.16).applyAxisAngle(B.set(0,1,0),thing.rotation.y).add(thing.position);j.head.position.copy(A);
  let y=Math.atan2(cam.position.x-A.x,cam.position.z-A.z),r=y-thing.rotation.y;r=clamp(Math.atan2(Math.sin(r),Math.cos(r)),-1.2,1.2);j.head.rotation.set(clamp(Math.atan2(A.y-cam.position.y,Math.hypot(cam.position.x-A.x,cam.position.z-A.z)),-.2,.6),thing.rotation.y+r,.1*Math.sin(time*.6),'YXZ');j.head.scale.setScalar(.6*lerp(.3,1,up));
}
let slow=0,frames=0,tier=0,seen=0,exposure=1;
function pace(raw){ // drop detail in steps on slow machines, and leave time for clicks
  if(document.hidden||++seen<4||raw>5){slow=frames=0;return}slow+=raw;frames++;if(slow<1.5||frames<4)return;const a=slow/frames;slow=frames=0;if(tier===0&&a>.036||tier===1&&a>.06){tier++;R3.setPixelRatio(tier===1?.8:.45);size()}
}
const next=()=>tier>1&&mode!=='play'&&mode!=='eat'?setTimeout(()=>requestAnimationFrame(frame),300):requestAnimationFrame(frame);
const tmp=[];let C1,C2;
function draw(dt){
  C1=C1||new THREE.Color();C2=C2||new THREE.Color(0x7dff2a);
  let x=me.x,y=1.64+me.y,z=me.z,yw=me.yaw+Math.PI*ease(me.back),pt=me.pitch*(1-me.back),rl=0;const hd=thing.j.head;let open=false;
  if(!calm&&mode==='play')y+=Math.sin(me.step/1.35*Math.PI*2)*.022*clamp(Math.hypot(me.vx,me.vz)/3,0,1.4);
  if(act==='rise'&&riseT<2.9){const u=ease(clamp(riseT,0,1));cup.position.set(lerp(CUP.x,x-Math.sin(yw)*.55+Math.cos(yw)*.1,u),lerp(CUP.y,y-.16,u),lerp(CUP.z,z-Math.cos(yw)*.55-Math.sin(yw)*.1,u))}else if(act!=='wake')cup.visible=false;
  thing.visible=hd.visible=it.shown;
  if(mode==='menu'){x=(HALL.i0+2.2)*TS+Math.sin(time*.1)*.5;y=1.7;z=19*TS+3.1;yw=-1.42+Math.sin(time*.08)*.06;pt=.02}
  const out=mode==='won';street.visible=out;if(out){x=600+Math.sin(time*.15)*.3;y=1.7;z=3.5;yw=-.12;pt=.1}
  if(it.shown)pose(dt);drawTrain();
  if(mode==='eat'&&ride){thing.visible=hd.visible=false;const c=tr.cars[0];yw=Math.atan2(-(c.x-x),-(c.z-z));pt=lerp(0,.5,clamp(eatT-.1,0,1));rl=clamp(eatT*2,0,1)*.9;y-=clamp(eatT*2.4,0,1)*1.1}
  else if(mode==='eat'){const d=lerp(.46,.34,Math.min(1,eatT/.06));pt=0;yw=me.yaw;open=true;thing.visible=false;hd.visible=true;hd.position.set(x-Math.sin(yw)*d,y-.01,z-Math.cos(yw)*d);hd.rotation.set(0,yw,-.08,'YXZ');hd.scale.setScalar(.62);if(!calm){rl=(Math.random()-.5)*.09;x+=(Math.random()-.5)*.014;y+=(Math.random()-.5)*.035}}
  const fv=(innerWidth<innerHeight?86:74)+(mode==='eat'?16*Math.min(1,eatT/.12):0);if(cam.fov!==fv){cam.fov=fv;cam.updateProjectionMatrix()}
  cam.position.set(x,y,z);cam.rotation.set(pt,yw,rl);heads[0].visible=!open;heads[1].visible=open;heads[1].material.emissiveIntensity=mode==='eat'?.6:.1;
  eyes.forEach((e,i)=>{e.position.set((i?1:-1)*EYE[0],EYE[1],.26);const d=hd.position.distanceTo(cam.position),s=clamp(.05+d*.012,.06,.5);e.scale.set(s,s,1);e.material.opacity=mode==='eat'?0:clamp(.2+d*.05,.25,.95)});
  // lamps die and turn green as it passes under them
  const near=it.on?clamp(1-(it.lead-3)/16,0,1):0;tmp.length=0;
  lampAt.forEach((l,i)=>{let b=l.s>0?l.s:l.s<0&&!calm?(Math.sin(time*2.1+l.ph)+Math.sin(time*3.7+l.ph*2)>.5?.75:.06):.06;b*=power===1?1:power<.2?.04:lerp(.62,1,done/3);if(act==='rise'&&it.shown&&Math.hypot(l.x-it.x,l.z-it.z)<3.5)b=1.5;const g=it.shown?clamp(1-(Math.hypot(l.x-it.x,l.z-it.z)-2)/9,0,1):0;b*=1-g*.55;if(!calm&&g>.3)b*=.75+.25*Math.sin(time*5+l.ph);l.b=lerp(l.b,b,1-Math.exp(-8*dt));C1.setRGB(1,.98,.9).lerp(C2,g*.92);l.r=C1.r;l.g=C1.g;l.v=C1.b;C1.multiplyScalar(.12+l.b*.95);lampMesh.setColorAt(i,C1);const d=Math.hypot(l.x-x,l.z-z);if(l.b>.1&&d<22)tmp.push([d-(l.wide?1:0),l])});
  lampMesh.instanceColor.needsUpdate=true;tmp.sort((a,b)=>a[0]-b[0]);pts.forEach((p,i)=>{const q=tmp[i];if(!q||out){p.intensity=lerp(p.intensity,0,.2);return}const l=q[1],fade=clamp((20-q[0])/6,0,1);p.position.set(l.x,l.y-.3,l.z);p.color.setRGB(l.r,l.g,l.v);p.intensity=l.b*fade*(l.wide?1.05:.92)});
  const px=-Math.sin(yw)*Math.cos(pt),py=Math.sin(pt),pz=-Math.cos(yw)*Math.cos(pt);torch.position.set(x+Math.cos(yw)*.16,y-.2,z-Math.sin(yw)*.16);B.set(x+px*6,y+py*6-.15,z+pz*6);if(torch.target.position.distanceTo(B)>4)torch.target.position.copy(B);else torch.target.position.lerp(B,1-Math.exp(-16*dt));
  const hz=hd.visible?hd.position.distanceTo(cam.position):9;exposure=mode==='eat'?.75:lerp(exposure,lerp(1,.4,clamp(1-(hz-.4)/2.8,0,1)),1-Math.exp(-9*dt));torch.intensity=act==='wake'||mode==='menu'||out?0:1.25*exposure*(!calm&&near>.55?.86+.14*Math.sin(time*9):1);torch.castShadow=tier===0;hemi.intensity=mode==='menu'||act==='wake'?.32:.17;
  bars.position.y=(1-shut)*2.75;const tw=act==='wake'||mode==='menu'?1:act==='rise'&&riseT<2.9?1:.05;trainWin.color.setRGB(.95*tw,.93*tw,.78*tw);scene.fog.density=out?.001:.036;
  for(const b of boxes)if(force&&force.f===b.f&&!b.f.on)b.lamp.material.color.setHex(Math.sin(time*18)>0&&!calm?0xffc93a:0xff2a1c);
  $('fear').style.opacity=mode==='play'?near*.75:0;$('black').style.opacity=mode==='eat'?(eatT>(ride?.28:.82)?1:0):mode==='dead'?1:mode==='won'?clamp(1-outT/1.6,0,1):0;R3.render(scene,cam);
}

/* ---------- screens ---------- */
const clock=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
function menu(h,t,b,k){$('head').textContent=h;$('text').textContent=t;$('play').textContent=b;$('keys').hidden=!k;$('warn').hidden=!k;$('menu').hidden=false;$('hud').hidden=true;$('touch').hidden=true}
function release(){for(const k in keys)keys[k]=0;stick.x=stick.y=0;$('nub').style.transform='';$('tRun').className='';$('tBack').className=''}
let fresh=true,skip=false,ride=false;
function start(){
  audio();if(mode!=='pause'){if(!fresh)reset();fresh=false;if(skip){act='rise';riseT=4.5;power=.12;cup.visible=false;later=[]}else{after(.8,()=>speak('pa_last'));after(8.4,()=>{if(act==='wake')speak('y_wake')})}}
  ride=false;mode='play';release();$('menu').hidden=true;$('hud').hidden=false;$('touch').hidden=!touch;goal='';lock();
}
function pause(){if(mode!=='play')return;mode='pause';if(ac)ac.suspend();release();menu('Paused','It has stopped too. Probably.','Keep walking',true)}
const unlock=()=>{if(document.pointerLockElement)document.exitPointerLock()};
function dead(){mode='dead';skip=true;release();unlock();if(ride){ride=false;return menu('The train was on time','It has no driver, so it can’t see you. When you hear it, get out of the tunnel or press yourself against the wall. The map shows where it is.','Try again',false)}menu('It caught up',`${done?`You had ${done} of 3 fuse boxes on. `:''}It walks where you walked, unless the speakers give you away. ${done?'Stop the train between you and him, or let it run him over.':'If it’s close, leave the fuse box and walk a loop. Your work on the box isn’t lost.'}`,'Try again',false)}
function win(){if(mode!=='play')return;mode='won';skip=true;outT=0;release();unlock();quiet(1,.3);hit('win');if(ac)setTimeout(()=>play('y_out',null,1),900);const rec=!best||runT<best;if(rec){best=runT;try{localStorage.setItem('zielona-best',runT)}catch(e){}}menu('Good morning, Warsaw',`You brought the last train in. It climbs out of the tunnel into the morning, and nobody else gets off. You got out in ${clock(runT)}${rec?', your best so far':`. Your best is ${clock(best)}`}${told.hits?`, and you ran him over ${told.hits===1?'once':told.hits+' times'}`:''}. On the corner, a café is just opening.`,'Go back down',false)}
let goal='',useT='';
function hud(){
  const g=act==='wake'?(later.length>1?'':'Look at the bench'):act==='rise'?'':done<3?'Switch on the fuse boxes. Follow the signs.':'Stop the train and get on it';if(g!==goal)$('goal').textContent=goal=g;
  $('lamps').hidden=act!=='play'||done===3;$('map').hidden=act!=='play';if(act==='play'&&time>mapT){mapT=time+.08;drawMap()}for(const q of['tTrain','tSwitch'])$(q).hidden=!tr.on;[...$('lamps').children].forEach((e,i)=>{e.className=i<done?'on':''});
  const t=target(),u=t?(touch?t.s:'E: '+t.s.charAt(0).toLowerCase()+t.s.slice(1)):'';if(u!==useT)$('use').textContent=useT=u;
  $('bar').hidden=!force;if(force)$('bar').firstElementChild.style.width=force.f.work/(force.f===tr.door?2.2:T.fuse)*100+'%';$('wind').style.opacity=me.wind<.99?1:0;$('wind').firstElementChild.style.width=me.wind*100+'%';
}

/* ---------- controls ---------- */
let drag=touch,locked=false,dragId=null,px=0,py=0,stickId=null;const view=$('view');
function lock(){if(touch||!view.requestPointerLock)return;try{const r=view.requestPointerLock();if(r&&r.catch)r.catch(()=>{drag=true})}catch(e){drag=true}}
document.addEventListener('pointerlockerror',()=>{drag=true});document.addEventListener('pointerlockchange',()=>{const n=document.pointerLockElement===view;if(n)drag=false;else if(locked)pause();locked=n});
function turn(dx,dy,k){if(mode!=='play'||act==='rise'&&riseT>4.7&&riseT<9.6)return;me.yaw-=dx*k;me.pitch=clamp(me.pitch-dy*k,-1.4,1.4)}
document.addEventListener('mousemove',e=>{if(locked)turn(clamp(e.movementX,-200,200),clamp(e.movementY,-200,200),.0021)});
addEventListener('keydown',e=>{
  if(['play','mute'].includes(e.target.id)&&(e.code==='Space'||e.code==='Enter'))return;if(e.code==='KeyM'&&!e.repeat)return void $('mute').click();
  if(mode==='play'){if(/^(Space|Arrow)/.test(e.code))e.preventDefault();if(e.code==='Escape'||e.code==='KeyP')return pause();if(e.code==='KeyE'&&!e.repeat)use();if(e.code==='KeyF'&&!e.repeat)order('go');if(e.code==='KeyR'&&!e.repeat)order('switch');keys[e.code]=1}
  else if(e.code==='Enter'&&mode!=='eat'&&!$('play').disabled)start();
});
addEventListener('keyup',e=>{keys[e.code]=0});addEventListener('blur',()=>pause());document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});view.addEventListener('contextmenu',e=>e.preventDefault());
view.addEventListener('pointerdown',e=>{if(mode!=='play')return;
  if(e.pointerType==='mouse'){if(e.button===2){keys.Back=1;return}if(locked)use();else{lock();if(drag){dragId=e.pointerId;px=e.clientX;py=e.clientY;view.setPointerCapture(e.pointerId)}}return}
  $('touch').hidden=false;view.setPointerCapture(e.pointerId);if(e.clientX<innerWidth*.42&&stickId===null){stickId=e.pointerId;moveStick(e)}else if(dragId===null){dragId=e.pointerId;px=e.clientX;py=e.clientY}});
addEventListener('pointerup',e=>{if(e.button===2)keys.Back=0});
function moveStick(e){const b=$('stick').getBoundingClientRect(),x=(e.clientX-b.left-b.width/2)/50,y=(e.clientY-b.top-b.height/2)/50,n=Math.max(1,Math.hypot(x,y));stick.x=x/n;stick.y=y/n;$('nub').style.transform=`translate(${stick.x*36}px,${stick.y*36}px)`}
view.addEventListener('pointermove',e=>{if(e.pointerId===stickId)moveStick(e);else if(e.pointerId===dragId&&!locked){turn(e.clientX-px,e.clientY-py,.0052);px=e.clientX;py=e.clientY}});
for(const t of['pointerup','pointercancel'])view.addEventListener(t,e=>{if(e.pointerId===stickId){stickId=null;stick.x=stick.y=0;$('nub').style.transform=''}if(e.pointerId===dragId)dragId=null});
$('tUse').addEventListener('pointerdown',e=>{e.preventDefault();use()});$('tRun').addEventListener('pointerdown',e=>{e.preventDefault();keys.ShiftLeft=keys.ShiftLeft?0:1;$('tRun').className=keys.ShiftLeft?'on':''});$('tBack').addEventListener('pointerdown',e=>{e.preventDefault();keys.Back=1;$('tBack').className='on'});for(const t of['pointerup','pointercancel','pointerleave'])$('tBack').addEventListener(t,()=>{keys.Back=0;$('tBack').className=''});
for(const [b,k] of[['tTrain','go'],['tSwitch','switch']])$(b).addEventListener('pointerdown',e=>{e.preventDefault();order(k)});$('play').addEventListener('click',start);
$('mute').addEventListener('click',()=>{muted=!muted;if(ac){master.gain.setTargetAtTime(muted?0:.85,ac.currentTime,.02);loud.gain.value=muted?0:.96}$('mute').textContent=muted?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',muted);$('mute').blur()});
$('keys').innerHTML=(touch?[['Left thumb','walk'],['Right thumb','look'],['Train','stop or start it'],['Points','send it round the other loop'],['Behind','hold to look over your shoulder']]:[['W A S D','walk'],['Mouse','look (left and right arrows also turn)'],['Q or right click','hold to look over your shoulder while you walk'],['E or click','pick up, switch on, open doors'],['F','stop or start the train'],['R','switch the points'],['Shift','run, for a few seconds'],['Esc','pause']]).map(k=>`<dt>${k[0]}</dt><dd>${k[1]}</dd>`).join('');

/* ---------- loop ---------- */
const DT=1/60;let prev=0,acc=0;
function frame(now){
  const raw=(now-prev)/1000||0,dt=Math.min(.05,raw);prev=now;
  if(mode==='play'){turn((keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),0,2.2*dt);acc+=dt;while(acc>=DT&&mode==='play'){step(DT);acc-=DT}if(mode==='play')hud()}else if(mode!=='pause')time+=dt;
  if(mode==='won')outT+=dt;if(mode==='eat'){eatT+=dt;$('hud').hidden=true;if(eatT>2.6)dead()}
  pace(raw);ambience(dt);draw(dt);next();
}
function boot(){
  const fail=e=>{console.error(e);$('text').textContent='This game needs 3D graphics, and this browser could not start them. Try a current version of Chrome, Edge, Firefox or Safari.';$('play').textContent='Cannot start'};
  if(!window.THREE)return fail('three.js did not load');
  for(const k of[...Object.keys(LINES),'x_catch','x_whisk','x_pour','x_train','x_horn','x_step0','x_step1','x_step2'])fetch(k+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(b=>{raw[k]=b;if(ac&&!buf[k])decode(k)}).catch(e=>console.warn(k,e));
  const files={shut:'face-shut.webp',open:'face-open.webp',wall:'wall.jpg',conc:'conc.jpg',skin:'skin.jpg'},n=Object.keys(files).length;let left=n;
  for(const k in files)new THREE.TextureLoader().load(files[k],t=>{tx[k]=t;$('play').textContent=`Loading ${n-(--left)} of ${n}`;if(left)return;(document.fonts?.load?Promise.race([document.fonts.load('700 20px "Archivo Narrow"'),new Promise(r=>setTimeout(r,1500))]):Promise.resolve()).catch(()=>{}).then(()=>{try{build();$('play').disabled=false;$('play').textContent='Start';requestAnimationFrame(frame)}catch(e){fail(e)}})},undefined,()=>fail(files[k]+' did not load'));
}
window.metro={tr,order,announce,path,splash,rail,railReset,set done(v){done=v},set annT(v){annT=v},get ride(){return ride},me,it,keys,T,step,use,target,reset,start,buf,get M(){return M},get mode(){return mode},set mode(v){mode=v},get act(){return act},set act(v){act=v},get done(){return done},get riseT(){return riseT},set riseT(v){riseT=v},get force(){return force},get told(){return told},get eatT(){return eatT},get trick(){return trick},set trick(v){trick=v},signs,sees,set shut(v){shut=v},set power(v){power=v}};
if(window.claude?.hot?.ready)window.claude.hot.ready(boot);else boot();
}
