{
const $=i=>document.getElementById(i),{KIDS,night,notes,LIMIT,cap}=DESK;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,k_=(r,dt)=>1-Math.exp(-r*dt),pick=a=>a[Math.random()*a.length|0];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,touch=matchMedia('(pointer:coarse)').matches;
const FRONT=-2.05,BACK=-4.5,FAR=-12;

/* ---------- the night ---------- */
let mode='menu',time=0,later=[],q=[],i=-1,v=null,phase='idle',t=0,busy=0,ringT=0,ringN=0,strikes=0,home=0,sayT=0,noteT=0,told={},scare=null,scareT=0,dark=0,shut=0,shutV=0,lampT=0,backT=0,fog=0,fogV=0,padN=0,peek=0,moonAt=null,ends={},outT=0,ending='',best=0,used={};
const me={yaw:0,pitch:0,ty:0,tp:0},kid={o:null,x:0,z:FAR,tx:0,tz:FAR,y:0,vy:0,limp:0,bob:0,lunge:0};
try{best=+localStorage.getItem('lost-child-home')||0}catch(e){}
const after=(s,f)=>later.push({t:s,f});
function say(s,d){$('say').textContent=s;sayT=d}
function note(s,d=7){$('note').textContent=s;$('note').hidden=!s;noteT=d}
function speak(k,p,vol=1){const [s,d]=LINES[k];say(s,d+.5);play(k,p&&ac?at(...p):null,vol);return d}
const KP=()=>[kid.x,kid.z,1.3],stage=()=>phase==='desk'?Math.min(8,Math.floor(t/LIMIT(i)*9)):phase==='ring'?Math.min(8,Math.floor(t/26*9)):0;

function begin(){q=night();i=-1;strikes=home=0;later=[];told=told.keep?{keep:1}:{};v=null;phase='idle';dark=shut=shutV=lampT=backT=fog=fogV=peek=outT=0;moonAt=scare=null;ending='';drop();
  note('');$('say').textContent='';pad();ui();after(.6,()=>{const d=speak('pa',[-4,-8,5],2.6);after(d+.4,next)})}
function next(){
  i++;v=q[i];phase='idle';t=0;used={};drop();shut=0;ui();
  let w=.5;if(i===6&&!told.peek){told.peek=1;w=2.6;after(.35,()=>{peek=.9;hit('slam')})}
  if(v.again){after(w+.4,()=>{note(`Somebody else is walking up to the window. The phone isn’t ringing.`,6);come()});return}
  after(w,()=>{if(v.tape){const d=speak(v.tape,[.95,-1.1,.85],1.5);if(v.last)after(.1,()=>{hit('sag');dark=.7});after(d+.5,ring)}else ring()});
}
function ring(){phase='ring';t=0;ringT=0;if(!told.ring){told.ring=1;note(touch?'The phone is ringing. Tap “Answer the phone”.':'The phone is ringing. Press Space to answer.',12)}ui()}
function answer(){
  if(mode!=='play'||phase!=='ring')return;phase='call';hit('pickup');note('');const n=v.last?null:notes(v.kid);padN=0;pad();ui();
  const d=speak(v.last?'z_call':'c_'+v.kid.id,[-.8,-1.1,1],1.5);if(n)for(let j=0;j<6;j++)after(.8+d*(j+.6)/6.4,()=>{padN=j+1;pad();hit('pen')});else for(let j=0;j<4;j++)after(5+j*2.2,()=>{padN=j+1;pad();hit('pen')});
  after(d+.7,()=>{hit('hang');come()});
}
function come(){phase='walk';if(v.again){padN=6;pad()}kid.o=make(v);scene.add(kid.o);Object.assign(kid,{x:v.last?-.3:pick([-1.6,1.4]),z:FAR,tx:0,tz:FRONT,y:0,vy:0,limp:0,lunge:0});ui();after(3.5,()=>{phase='desk';t=0;speak(v.last?'z_hi':'a_'+v.kid.id,KP(),2);ui();
  if(v.last)note('The same checks work on her. You decide if you go.',9);else if(i===0)note('Check the child against your notes. You can’t see boots from here: ask them to step back.',11);else if(v.again)note(`Your notes still say ${v.kid.name}.`,6);else if(i===3)note('New check: ask them to breathe on the glass.',8);else if(i===5)note('New check: the lamp. Look above the head.',8)})}
function act(k){
  if(mode!=='play'||phase!=='desk'||busy>0)return;const g=v.kid.g,f=v.tell,p=KP();used[k]=1;hit('click');
  if(k==='ask'){busy=1.6;speak(v.last?'z_who':f==='who'?pick(['bad0_','bad1_'])+g:'w_'+v.kid.id,p,2)}
  if(k==='back'){busy=5;backT=4.1;kid.tz=v.last?BACK-.6:BACK;if(!v.last)after(1.3,()=>{if(phase==='desk')speak('back_'+g,KP(),3)});for(let j=0;j<4;j++)after(.15+j*.27,()=>hit('step',kid.z))}
  if(k==='breath'){busy=2.6;play('x_breath',ac?at(0,-1.7,1.3):null,2);if(f==='breath'){after(1.3,()=>{if(phase==='desk'&&Math.random()<.6&&!v.last)speak('cant_'+g,KP(),2)})}else fogV=1}
  if(k==='lamp'){busy=3.1;lampT=3;hit('lamp');after(.8,()=>{if(phase!=='desk'||v.last)return;if(f==='strings')speak('up_'+g,KP(),2);else if(Math.random()<.6)speak('lamp_'+g,KP(),2)})}
  ui();
}
function decide(open){
  if(mode!=='play'||phase!=='desk')return;const g=v.kid.g;phase='out';lampT=backT=0;fogV=0;busy=0;note('');ui();
  if(v.last)return finale(open);
  if(open){hit('door');kid.tx=3.6;kid.tz=FRONT-.1;if(!v.fake){speak('thx_'+g,KP(),2);after(2.4,()=>{home++;const d=speak('home_'+v.kid.v,[-.8,-1.1,1],1.4);note(`${v.kid.name} went home.`,4);ui();after(d+.8,next)})}
    else{after(1.5,()=>{hit('sag');dark=1});after(2.3,()=>play('x_giggle',ac?at(1.6,1.8,.8):null,3));after(4,()=>speak('in_'+g,[.5,1.1,1.1],2.6));after(6,()=>pounce('broken',()=>{speak('not_'+v.kid.v,[-.8,-1.1,1],1.4);wrong(`That wasn’t ${v.kid.name}. ${v.why}`)}))}}
  else if(!v.fake){speak('ok_'+g,KP(),2);after(1.2,()=>{shut=1;hit('shutter')});kid.tz=FAR-2;after(3.4,()=>{hit('wood');take()});after(5.2,()=>{const d=speak('sent_'+v.kid.v,[-.8,-1.1,1],1.4);wrong(`That really was ${v.kid.name}. Everything matched your notes.`,d)})}
  else{const l=used.lungeN=Math.random()<(i<2?1:.45);speak(pick(['good_','cross_',v.again||i===7?'other_':'cross_'])+g,KP(),2);after(2,()=>{if(l){kid.lunge=.75;hit('slam')}after(l?.75:.1,()=>{kid.limp=1;hit('rattle')});after(l?1.35:.8,()=>{kid.vy=.6;hit('wood')});after(l?2.5:2,()=>{shut=1;hit('shutter')});after(l?3.1:2.6,()=>{note(`Right. That wasn’t ${v.kid.name}. ${v.why}`,6)});after(l?5:4.5,next)})}
}
function take(){moonAt=[0,-3.4];after(1.2,()=>{moonAt=null})}
function wrong(s,d=2.4){strikes++;ui();note(`${s} Mistake ${strikes} of 3.`,8);dark=0;if(strikes>=3)after(d+1.6,lost);else after(d+2.4,next)}
function late(){ // the park went dark before you decided
  phase='out';busy=lampT=backT=0;fogV=0;ui();dark=1;hit('sag');
  if(v.fake&&!v.last)after(1.6,()=>pounce('broken',()=>{kid.o&&drop();wrong(`You waited too long, and it stopped waiting. ${v.why}`)}));
  else after(1.4,()=>{moonAt=[.55,-3.1];hit('wood');speak('m_near',[.5,-3,2.4],2);after(3.6,()=>{moonAt=null;drop();hit('rattle');if(v.last)return finale(false);wrong(`You waited too long. He took ${v.kid.name}.`)})});
}
function missed(){phase='out';ui();dark=1;hit('sag');after(1,()=>{moonAt=[.55,-3.1];speak('m_near',[.5,-3,2.4],2)});after(4.8,()=>{moonAt=null;wrong('Nobody answered the phone, so nobody came for the child.')})}
function pounce(face,f){scare={face,f};scareT=0;$('hud').hidden=true;slam('x_catch')}
function lost(){phase='out';dark=1;hit('sag');note('');drop();shut=0;after(1.2,()=>{moonAt=[0,-2.6];hit('wood')});after(1.8,()=>{const d=speak('m_end',[0,-2.4,2],2.4);after(d+.2,()=>pounce('moon',()=>end('moon')))})}
function finale(open){
  if(open){hit('door');if(!v.fake){speak('z_home',KP(),2);kid.tx=3.6;after(3,()=>end('home'))}else{dark=.8;after(1,()=>{speak('z_bad',KP(),3);after(2.3,()=>pounce('moon',()=>end('strings')))})}}
  else{shut=1;hit('shutter');if(v.fake){after(1.4,()=>hit('slam'));after(3.4,()=>{dark=0;end('dawn')})}else{after(2,()=>{speak('m_kept',[0,-2.6,2.2],2.4)});after(7,()=>end('kept'))}}
}
function step(dt){
  t+=dt;for(let j=later.length;j--;){const e=later[j];if((e.t-=dt)<=0){later.splice(j,1);e.f();if(mode!=='play'||scare)return}}
  if(sayT>0&&(sayT-=dt)<=0)$('say').textContent='';if(noteT>0&&(noteT-=dt)<=0)note('');
  if(busy>0&&(busy-=dt)<=0)ui();if(lampT>0)lampT-=dt;if(peek>0)peek-=dt;if(backT>0&&(backT-=dt)<=0&&phase==='desk'){kid.tz=FRONT;for(let j=0;j<4;j++)after(j*.27,()=>hit('step',kid.z))}
  if(phase==='ring'){if((ringT-=dt)<=0){ringT=2.7;hit('ring')}if(t>26)missed()}
  if(phase==='desk'){if(t>LIMIT(i))late();else{const s=stage();if(s!==told.stage){if(s>0){hit('out',s);if(s===6&&!told.near){told.near=1;note('The park lights are going out. When the last one goes, he’s here.',7)}}told.stage=s}}}
  // walking
  const k=kid,dx=k.tx-k.x,dz=k.tz-k.z,d=Math.hypot(dx,dz),sp=(phase==='walk'?3.2:2.6)*dt;if(d>.01){const m=Math.min(1,sp/d);k.x+=dx*m;k.z+=dz*m;k.bob+=dt*9;if(phase==='walk'&&k.bob-(k.last||0)>3.14){k.last=k.bob;hit('step',k.z)}}else{k.bob*=.8;k.last=0}
  if(k.vy){k.vy+=dt*9;k.y+=k.vy*dt}if(k.lunge>0)k.lunge-=dt;
}

/* ---------- sound ---------- */
const raw={},buf={};let ac=null,loud,bed,master,rev,nz,muted=false,wind,carousel,heart=0,beat=0,noteI=0;
function audio(){
  if(ac){ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  master=ac.createGain();master.gain.value=muted?0:.85;bed=ac.createGain();const c=ac.createDynamicsCompressor();master.connect(bed);bed.connect(c);c.connect(ac.destination);loud=ac.createGain();loud.gain.value=muted?0:.96;loud.connect(ac.destination);for(const k in raw)decode(k);
  const n=ac.sampleRate*3;nz=ac.createBuffer(1,n,ac.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const ir=ac.createBuffer(2,ac.sampleRate*.7,ac.sampleRate);for(let k=0;k<2;k++){const b=ir.getChannelData(k);for(let i=0;i<b.length;i++)b[i]=(Math.random()*2-1)*Math.pow(1-i/b.length,4)}rev=ac.createConvolver();rev.buffer=ir;const g=ac.createGain();g.gain.value=.22;rev.connect(g);g.connect(master);
  const loop=(f,q,type,v)=>{const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),a=ac.createGain();s.buffer=nz;s.loop=true;fl.type=type;fl.frequency.value=f;fl.Q.value=q;a.gain.value=v;s.connect(fl);fl.connect(a);a.connect(master);s.start();return{fl,a}};
  wind=[loop(340,4,'bandpass',.05),loop(620,7,'bandpass',.02),loop(110,.8,'lowpass',.12)];
  carousel=ac.createPanner();carousel.panningModel='HRTF';carousel.refDistance=5;if(carousel.positionX){carousel.positionX.value=-6;carousel.positionY.value=2;carousel.positionZ.value=-14}else carousel.setPosition(-6,2,-14);{const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=2400;carousel.connect(f);f.connect(master);f.connect(rev)}
}
const decode=k=>ac.decodeAudioData(raw[k].slice(0)).then(b=>{buf[k]=b},()=>{});
function at(x,z,y=1){const p=ac.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=2.2;p.rolloffFactor=1;if(p.positionX){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z}else p.setPosition(x,y,z);const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=z<-3?3400:9000;p.connect(f);f.connect(master);f.connect(rev);setTimeout(()=>{p.disconnect();f.disconnect()},11000);return p}
function play(k,dst,v=1,rate=1,n=0){if(!ac)return;if(!buf[k]){if(raw[k]&&n<20)setTimeout(()=>{if(mode==='play')play(k,dst,v,rate,n+1)},120);return}const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[k];s.playbackRate.value=rate;g.gain.value=v;s.connect(g);g.connect(dst||master);s.start()}
function quiet(v,t=.01){if(ac){bed.gain.cancelScheduledValues(ac.currentTime);bed.gain.setTargetAtTime(v,ac.currentTime,t)}}
function slam(k){quiet(0,.004);if(ac&&buf[k]){const s=ac.createBufferSource();s.buffer=buf[k];s.connect(loud);s.start()}}
function puff(f,dur,vol,type='lowpass',to=f,dst=master,t0=0){const t=ac.currentTime+t0,s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nz;s.loop=true;fl.type=type;fl.frequency.setValueAtTime(f,t);fl.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(fl);fl.connect(g);g.connect(dst);s.start(t,Math.random()*2);s.stop(t+dur)}
function tone(f,to,dur,vol,type='sine',dst=master,t0=0,att=.012){const t=ac.currentTime+t0,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(.0008,t);g.gain.exponentialRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(dst);o.start(t);o.stop(t+dur)}const PH=()=>at(-.8,-1.1,.9);
const snd={
  ring:()=>{const p=PH();for(let r=0;r<2;r++)for(let i=0;i<13;i++){const f=i%2?1320:1050;tone(f,f,.07,.32,'triangle',p,r*.95+i*.05);tone(f*2.02,f*2.02,.05,.12,'sine',p,r*.95+i*.05)}},
  pickup:()=>{const p=PH();puff(1800,.05,.6,'bandpass',900,p);tone(160,90,.08,.4,'sine',p)},hang:()=>{const p=PH();puff(1300,.06,.7,'bandpass',700,p);tone(110,60,.12,.5,'sine',p)},
  pen:()=>puff(5200,.16,.05,'bandpass',3400),click:()=>puff(2300,.03,.25,'bandpass',1500),lamp:()=>{tone(180,90,.05,.3);puff(3200,.03,.4,'bandpass')},
  door:()=>{const p=at(2.1,.1);tone(120,120,.55,.3,'sawtooth',p);puff(900,.3,.6,'bandpass',500,p,.6);tone(85,50,.25,.8,'sine',p,.75)},
  shutter:()=>{for(let i=0;i<9;i++)puff(1700-i*70,.05,.5,'bandpass',1100,master,i*.035);tone(90,42,.3,.9,'sine',master,.34);puff(700,.2,.8,'lowpass',200,master,.34)},
  step:z=>{const p=at(kid.x,z,0);puff(620,.07,1.5,'bandpass',260,p);tone(95,60,.06,.8,'sine',p)},
  out:s=>{const p=at((s%2?-1:1)*4,-30+s*3.2,3);puff(2600,.06,3,'bandpass',900,p);tone(70,38,.7,2.2,'sine',p);puff(260,.35,2.6,'lowpass',90,p,.25)},
  sag:()=>tone(130,38,1.8,.4,'sawtooth'),wood:()=>play('x_rattle',at(0,-3,2),2.6,.6),rattle:()=>play('x_rattle',at(0,-2.2,1.6),2.6),
  slam:()=>play('x_slam',null,1.5),win:()=>[262,330,392,523].forEach((f,i)=>tone(f,f,3.2,.1,'sine',master,i*.25,.2))
};
const hit=(k,a)=>{if(ac&&snd[k])try{snd[k](a)}catch(e){console.warn(k,e)}};
// the carousel plays by itself, and runs down as the lights go
const TUNE=[69,76,76,68,76,76,67,76,74,66,74,73,65,72,72,64,71,71,64,68,71,69,0,0,72,79,79,71,79,79,70,77,77,69,77,76,65,74,74,64,72,71,64,68,71,57,0,0];
function ambience(dt){
  if(!ac)return;const L=ac.listener,fx=-Math.sin(me.yaw),fz=-Math.cos(me.yaw);if(L.positionX){L.positionX.value=0;L.positionY.value=1.35;L.positionZ.value=.25;L.forwardX.value=fx;L.forwardY.value=0;L.forwardZ.value=fz;L.upX.value=0;L.upY.value=1;L.upZ.value=0}else{L.setPosition(0,1.35,.25);L.setOrientation(fx,0,fz,0,1,0)}
  const g=.5+.5*Math.sin(time*.23)*Math.sin(time*.11+1);wind[0].fl.frequency.value=250+g*260;wind[0].a.gain.value=.03+g*.06;
  if(mode!=='play'||scare)return;const s=stage()/8,hush=dark>.5?0:sayT>.5?.35:1;
  if((beat-=dt)<0){beat=.27*(1+s*1.5);const m=TUNE[noteI++%TUNE.length];if(m&&hush){const f=440*2**((m-69-s*2.2+(Math.random()-.5)*s*.9)/12);tone(f,f,.95,.5*hush,'triangle',carousel,0,.004);tone(f*3.01,f*3.01,.35,.13*hush,'sine',carousel,0,.003)}}
  const near=dark>.5?1:s>.55?s:0;if((heart-=dt)<0){heart=lerp(1.1,.42,near);if(near){tone(58,36,.15,.15+near*.45);tone(52,32,.16,.1+near*.3,'sine',master,.16)}}
}

/* ---------- picture ---------- */
let R3,scene,eye,tx={},M,bulbs=[],wheel,carous,cbulbs,moon={},face1,windowL,starL,room1,lampL,fogM,shutM,led,coatM,stringsM,sky,blob=[],ringer,signM;
const C={red:0xc02a24,blue:0x2a62cc,yellow:0xf2b920,white:0xefece2,plum:0x3b2540,black:0x15131a};
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t};
const speck=(b,a,l,n=2600)=>cv(256,256,(g,w,h)=>{g.fillStyle=b;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){g.fillStyle=Math.random()<.5?`rgba(0,0,0,${Math.random()*a})`:`rgba(255,255,255,${Math.random()*l})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,1+Math.random()*3)}});
const P=(c,m,s=12,sp=0x222222,o={})=>new THREE.MeshPhongMaterial(Object.assign({color:c,map:m||null,shininess:s,specular:sp},o)),basic=(c,o={})=>new THREE.MeshBasicMaterial(Object.assign({color:c},o));
const mesh=(g,m,x,y,z,p,s=true)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=s;p.add(o);return o};
const box=(m,w,h,d,x,y,z,p=scene)=>{const g=new THREE.BoxGeometry(w,h,d);if(m.map&&m.map.wrapS===THREE.RepeatWrapping){const u=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*(Math.abs(n.getX(i))>.5?d:w)/1.1,u.getY(i)*(Math.abs(n.getY(i))>.5?d:h)/1.1)}return mesh(g,m,x,y,z,p)};
const cyl=(m,r,h,x,y,z,p=scene,r2=r,n=14)=>mesh(new THREE.CylinderGeometry(r,r2,h,n),m,x,y,z,p),ball=(m,r,x,y,z,p,a=1,b=1,c=1)=>{const o=mesh(new THREE.SphereGeometry(r,20,14),m,x,y,z,p);o.scale.set(a,b,c);return o};
const lathe=(p,m,w=.05,flat=.82,parent)=>{const g=new THREE.LatheGeometry(p.map(([r,y])=>new THREE.Vector2(r,y)),26),q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),a=Math.atan2(z,x),k=1+w*Math.sin(a*5+y*7)+w*.6*Math.sin(a*9-y*4);q.setXYZ(i,x*k,y,z*k*flat)}g.computeVertexNormals();return mesh(g,m,0,0,0,parent)};
let faceG;
function mask(k,s,em=.12){const o=new THREE.Mesh(faceG,new THREE.MeshPhongMaterial({map:tx[k],alphaTest:.45,side:THREE.DoubleSide,shininess:24,specular:0x222222,emissive:0xffffff,emissiveMap:tx[k],emissiveIntensity:em}));o.scale.setScalar(s);return o}
const SKIN=[0xe0a184,0x5b2c20,0xe6e2de,0xa98853];
function make(v){ // a child, or something dressed as one
  const g=new THREE.Group(),l=v.look,K=v.kid,adult=v.last,cl=(c,s=8)=>P(C[c],tx.felt,s),coat=cl(l.coat),skin=P(adult?0xc99c82:SKIN[K.face],null,14),dk=P(0x2a2530,tx.felt),j=g.j={};
  for(const s of[-1,1]){const L=j['l'+s]=new THREE.Group();L.position.set(s*.085,.42,0);g.add(L);cyl(dk,.055,.34,0,-.15,0,L);const b=cl(l.boots,40);cyl(b,.075,.2,0,-.28,0,L,.08);ball(b,.085,0,-.375,.045,L,1,.62,1.5)}
  const b=j.body=new THREE.Group();g.add(b);lathe([[.2,.36],[.215,.4],[.19,.62],[.165,.86],[.12,1.0],[.05,1.05]],coat,.04,.85,b);for(let i=0;i<3;i++)ball(P(0x2a1c14,null,60,0x666666),.017,0,.55+i*.14,.175-i*.012,b,1,1,.6);lathe([[.1,.99],[.125,1.02],[.1,1.06]],coat,.05,.95,b);
  for(const s of[-1,1]){const A=j['a'+s]=new THREE.Group();A.position.set(s*.165,.94,0);b.add(A);cyl(coat,.055,.26,0,-.12,0,A,.06);ball(coat,.062,0,0,0,A);const F=new THREE.Group();F.position.y=-.24;A.add(F);cyl(coat,.056,.22,0,-.1,0,F,.062);ball(skin,.05,0,-.23,0,F);A.rotation.set(-.35,0,s*.12);F.rotation.set(-1.05,0,-s*.55)}
  const h=j.head=new THREE.Group();h.position.set(0,1.27,0);g.add(h);ball(skin,.17,0,.0,-.045,h,.98,1.14,.85);j.face=mask(adult?'her':'kid'+K.face,.46);h.add(j.face);j.broken=mask('broken',.62,.5);j.broken.position.z=.07;j.broken.visible=false;h.add(j.broken);
  const hair=P(adult?0x8f8a86:K.hair,tx.felt,10),H=l.hat;
  if(!H||H[0]==='earmuffs'){const c=mesh(new THREE.SphereGeometry(.2,24,12,0,Math.PI*2,0,Math.PI*.5),hair,0,.035,-.03,h);c.scale.set(1,.98,1.02);c.rotation.x=-.28;if(!adult)for(let i=0;i<9;i++){const a=(i-4)*.2,o=ball(hair,.045,Math.sin(a)*.185,.135-.012*Math.abs(i-4)+(i%2)*.012,-.03+Math.cos(a)*.165,h,.8,1.2,.55);o.rotation.z=-a*.8}}
  if(adult)ball(hair,.085,0,.2,-.13,h);
  else if(K.g==='g')for(const s of[-1,1])for(let i=0;i<4;i++)ball(hair,.05-.006*i,s*(.185+.012*i),-.06-i*.07,-.04,h,1,.95,1);else for(const s of[-1,1])ball(hair,.06,s*.165,.02,-.07,h,.6,1.3,1);
  if(H){const m=cl(H[1]);if(H[0]==='earmuffs'){const t=mesh(new THREE.TorusGeometry(.215,.016,8,24,Math.PI),m,0,.02,-.02,h);t.scale.y=1.05;for(const s of[-1,1])ball(m,.072,s*.205,.0,-.0,h,.6,1,1)}
    else{const c=mesh(new THREE.SphereGeometry(.205,24,12,0,Math.PI*2,0,Math.PI*.5),m,0,.075,-.02,h);c.scale.set(1,H[0]==='cap'?.75:1.08,1.02);c.rotation.x=-.1;if(H[0]==='cap'){const vz=mesh(new THREE.CylinderGeometry(.17,.17,.018,20,1,false,-Math.PI/2,Math.PI),m,0,.095,.12,h);vz.scale.z=.9;vz.rotation.x=.12}else{const r=mesh(new THREE.TorusGeometry(.2,.032,10,28),m,0,.09,-.02,h);r.rotation.x=Math.PI/2-.1;ball(P(0xefece2,tx.felt),.055,0,.32,-.04,h)}}}
  const T=j.toy=new THREE.Group();b.add(T);const [tk,tc]=l.toy;
  if(tk==='balloon'){const m=P(C[tc],null,90,0x888888,{emissive:C[tc],emissiveIntensity:.16});ball(m,.17,.43,1.44,-.05,T,1,1.16,1);cyl(basic(0xcfc8bb),.003,.72,.31,1.0,.1,T).rotation.z=-.3}
  if(tk==='rabbit'){const m=P(0xb9a58f,tx.felt);T.position.set(0,.6,.24);ball(m,.075,0,0,0,T,1,1.25,.9);ball(m,.062,0,.13,.01,T);for(const s of[-1,1]){ball(m,.022,s*.03,.24,0,T,1,3.2,.7);ball(m,.026,s*.075,-.0,.03,T,1,1.7,1);ball(m,.03,s*.04,-.1,.05,T,1,1.4,1);ball(P(0x111111,null,90),.009,s*.024,.145,.066,T)}}
  if(tk==='windmill'){T.position.set(0,.6,.24);cyl(P(0xb98f5a),.008,.34,0,0,0,T);const w=j.spin=new THREE.Group();w.position.set(0,.19,.02);T.add(w);for(let i=0;i<4;i++){const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(.11,.02);s.lineTo(.055,.1);const o=mesh(new THREE.ShapeGeometry(s),P([0xd23a4a,0xf0c040,0x3aa6a0,0xefece2][i],null,20,0x333333,{side:THREE.DoubleSide}),0,0,0,w);o.rotation.z=i*Math.PI/2;o.rotation.y=.25}}
  if(tk==='lantern'){T.position.set(0,.56,.25);box(P(0x33281f),.12,.02,.12,0,.09,0,T);box(P(0x33281f),.12,.02,.12,0,-.09,0,T);box(basic(0xffc25a),.085,.16,.085,0,0,0,T);for(const a of[-1,1])for(const c of[-1,1])box(P(0x33281f),.012,.18,.012,a*.05,0,c*.05,T);const p=new THREE.PointLight(0xffa63c,.7,1.6,1.6);p.position.z=.12;T.add(p)}
  // what holds it up
  const S=j.str=new THREE.Group();g.add(S);if(v.tell==='strings')for(const [x,y,z] of[[0,1.46,0],[-.17,.98,0],[.17,.98,0],[-.1,.7,.2],[.1,.7,.2],[.0,1.05,-.12]]){const o=mesh(new THREE.CylinderGeometry(.0045,.0045,8,5),basic(0xf3ead2,{transparent:true,opacity:0,depthWrite:false}),x,y+4,z,S,false)}
  if(adult)g.scale.setScalar(1.24);return g;
}
function drop(){if(kid.o){scene.remove(kid.o);kid.o.traverse(o=>{if(o.geometry&&o.geometry!==faceG)o.geometry.dispose()});kid.o=null}}
function glowTex(){return cv(64,64,c=>{const q=c.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.18,'#fffc');q.addColorStop(.4,'#fff3');q.addColorStop(1,'#fff0');c.fillStyle=q;c.fillRect(0,0,64,64)})}
function build(){
  R3=new THREE.WebGLRenderer({canvas:$('view'),antialias:true});R3.setPixelRatio(Math.min(devicePixelRatio||1,1.5));R3.shadowMap.enabled=true;R3.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x0d0a18);scene.fog=new THREE.FogExp2(0x171129,.034);eye=new THREE.PerspectiveCamera(66,1,.05,140);eye.rotation.order='YXZ';scene.add(eye);
  faceG=new THREE.PlaneGeometry(1,1,28,28);{const p=faceG.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),a=1-(x/.41)**2-((y-.02)/.48)**2;p.setZ(i,a>0?.27*Math.sqrt(a):-.06)}faceG.computeVertexNormals()}
  tx.felt=speck('#d9d5cf',.28,.14,5200);tx.metal=speck('#a7adb0',.25,.12);tx.wood=cv(256,256,(g,w,h)=>{g.fillStyle='#b98f68';g.fillRect(0,0,w,h);for(let i=0;i<6;i++){const y=i*43;g.fillStyle=`rgba(40,20,10,${.1+Math.random()*.18})`;g.fillRect(0,y,w,42);g.fillStyle='#1c0f08';g.fillRect(0,y+41,w,2)}for(let i=0;i<420;i++){g.fillStyle=`rgba(${Math.random()<.5?'30,14,6':'230,190,150'},${Math.random()*.16})`;g.fillRect(Math.random()*w,Math.random()*h,20+Math.random()*90,1)}});tx.wet=speck('#8f8c98',.35,.1,5000);tx.glow=glowTex();for(const k of['felt','metal','wood','wet'])tx[k].wrapS=tx[k].wrapT=THREE.RepeatWrapping;
  M={wood:P(0x5a3f48,tx.wood,14),trim:P(0x8c2f38,tx.wood,30,0x333333),desk:P(0x7a5238,tx.wood,26,0x333333),dark:P(0x1d1826,tx.metal,20),steel:P(0x7d8a90,tx.metal,50,0x444444),cream:P(0xd8c69c,tx.felt),red:P(0xa82824,null,70,0x666666),ground:P(0x3a3546,tx.wet,70,0x55506a)};
  /* the booth: 4.4 wide, window to the north */
  box(M.wood,4.6,.1,3.6,0,-.05,.1);box(M.wood,4.6,.1,3.6,0,2.6,.1);box(M.wood,4.6,2.6,.1,0,1.3,1.8);for(const s of[-1,1])box(M.wood,.1,2.6,3.6,s*2.25,1.3,.1);
  box(M.wood,4.6,.8,.1,0,.4,-1.5);box(M.wood,4.6,.42,.1,0,2.37,-1.5);for(const s of[-1,1]){box(M.wood,1.1,1.4,.1,s*1.75,1.48,-1.5);box(M.trim,.09,1.5,.18,s*1.22,1.48,-1.47)}box(M.trim,2.6,.09,.22,0,2.18,-1.45);box(M.trim,2.6,.06,.3,0,.79,-1.44);
  box(M.desk,3.2,.06,.75,0,.7,-1.1);for(const x of[-1.5,1.5])box(M.dark,.07,.7,.6,x,.35,-1.1);
  // telephone, tape machine, bell, lamp
  const ph=ringer=new THREE.Group();ph.position.set(-.82,.73,-1.08);ph.rotation.y=.3;scene.add(ph);box(M.red,.26,.1,.22,0,.05,0,ph);cyl(M.cream,.07,.02,0,.11,.03,ph).rotation.x=.3;const hs=new THREE.Group();ph.add(hs);ph.hs=hs;box(M.red,.32,.035,.05,0,.17,-.05,hs);for(const s of[-1,1])cyl(M.red,.045,.05,s*.14,.145,-.05,hs);
  box(M.dark,.36,.1,.24,.95,.78,-1.08);for(const s of[-1,1]){const r=cyl(M.steel,.07,.015,.95+s*.085,.84,-1.1);blob.push(r)}led=mesh(new THREE.BoxGeometry(.02,.012,.02),basic(0x40100c),1.1,.835,-.99,scene,false);
  const card=(w,h,x,y,z,ry,f)=>{const t=cv(256,Math.round(256*h/w),f),o=mesh(new THREE.PlaneGeometry(w,h),P(0xffffff,t,6),x,y,z,scene);o.rotation.y=ry;return o},star=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,R=i%2?r*.45:r;g.lineTo(x+Math.cos(a)*R,y+Math.sin(a)*R)}g.fill()};
  const moonDraw=(g,x,y,r)=>{g.fillStyle='#f0dfae';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='#4a2c3a';for(const s of[-1,1]){g.beginPath();g.ellipse(x+s*r*.36,y-r*.14,r*.1,r*.15,0,0,7);g.fill()}g.strokeStyle='#4a2c3a';g.lineWidth=r*.08;g.beginPath();g.arc(x,y+r*.05,r*.56,.25,Math.PI-.25);g.stroke()};
  card(.7,.95,-1.75,1.45,-1.44,0,(g,w,h)=>{g.fillStyle='#7c2533';g.fillRect(0,0,w,h);moonDraw(g,w/2,h*.44,w*.32);g.fillStyle='#f0dfae';g.font='700 34px Caprasimo,serif';g.textAlign='center';g.fillText('MOONWOOD',w/2,50);g.font='600 21px sans-serif';g.fillText('Stay as long as you like',w/2,h-26);star(g,34,h*.75,16,'#f0dfae');star(g,w-34,h*.72,12,'#f0dfae')});
  card(.62,.44,1.75,1.7,-1.44,0,(g,w,h)=>{g.fillStyle='#e6dabb';g.fillRect(0,0,w,h);g.fillStyle='#33202a';g.font='700 27px sans-serif';['1  Answer the phone','2  Write it down','3  Check the child','4  Never look up'].forEach((s,i)=>g.fillText(s,16,42+i*40))});
  // a small blue coat that has been here for a long time
  {const g=coatM=new THREE.Group();g.position.set(2.1,.62,-.35);g.rotation.y=-Math.PI/2;scene.add(g);const m=P(C.blue,tx.felt);lathe([[.2,.2],[.21,.24],[.18,.5],[.16,.72],[.06,.84]],m,.07,.45,g);for(const s of[-1,1]){const a=cyl(m,.05,.46,s*.2,.52,0,g,.055);a.rotation.z=s*.16}box(M.steel,.02,.1,.08,0,.9,-.05,g);const pm=mesh(new THREE.CircleGeometry(.06,24),P(0xffffff,cv(128,128,g=>moonDraw(g,64,64,62)),6,0,{emissive:0xf0dfae,emissiveIntensity:.12}),.075,.5,.1,g,false);coatM.pm=pm}
  // the door on the right, and lost things on the left
  box(M.trim,.08,2.05,.95,2.2,1.02,.75);ball(M.steel,.035,2.13,1,.42,scene);for(let k=0;k<2;k++){box(M.desk,.3,.04,1.8,-2.05,1.1+k*.5,.1);for(let i=0;i<6;i++){const c=[C.red,C.blue,C.yellow,C.white,0x5a8a6a,0x8a5a7a][(i*5+k)%6],z=-.65+i*.29;if(i%3===0)ball(P(c,tx.felt),.085,-2.03,1.18+k*.5,z,scene,1,.8,1);else if(i%3===1)box(P(c,tx.felt),.18,.08+.05*k,.18,-2.03,1.17+k*.5,z);else for(const s of[-1,1])ball(P(c,null,40),.05,-2.03,1.15+k*.5,z+s*.05,scene,1.7,.7,.8)}}
  /* the park */
  const gr=new THREE.PlaneGeometry(90,60);gr.rotateX(-Math.PI/2);{const u=gr.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*30,u.getY(i)*20)}mesh(gr,M.ground,0,-.02,-31,scene);
  {const s=mesh(new THREE.CircleGeometry(.62,5),basic(0x000000,{visible:false}),0,0,0,scene,false);const t=cv(256,256,g=>{star(g,128,132,120,'#e8c25a');star(g,128,132,92,'#a8303c')}),o=mesh(new THREE.PlaneGeometry(1.7,1.7),P(0xffffff,t,20,0x222222,{transparent:true,depthWrite:false}),0,.004,BACK,scene);o.rotation.x=-Math.PI/2;o.castShadow=false}
  for(let r=0;r<8;r++){const z=-33+r*3.5,p=new Float32Array(39),n=13;for(let j=0;j<n;j++){const u=j/(n-1);p[j*3]=lerp(-6.5,6.5,u);p[j*3+1]=4.9-Math.sin(u*Math.PI)*1.1;p[j*3+2]=z}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const o=new THREE.Points(g,new THREE.PointsMaterial({size:.55,map:tx.glow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:[0xffc46a,0xff8a5a,0xffe0a0][r%3],fog:false}));scene.add(o);bulbs.push(o);for(const x of[-6.5,6.5])cyl(M.dark,.06,5,x,2.5,z)}
  // stalls on both sides
  for(let s=-1;s<2;s+=2)for(let k=0;k<4;k++){const z=-9-k*6.5,x=s*8.2,g=new THREE.Group();g.position.set(x,0,z);scene.add(g);box(M.dark,2.6,2.3,3.2,0,1.15,0,g);for(let a=0;a<6;a++){const o=box(a%2?M.cream:M.trim,1.5,.05,.54,-s*1.6,2.35,-1.35+a*.54,g);o.rotation.z=s*.4}}
  // carousel
  carous=new THREE.Group();carous.position.set(-4.4,0,-15);scene.add(carous);cyl(M.trim,3,.35,0,.18,0,carous);cyl(M.trim,.05,1.3,0,4.35,0,carous,3.3,20);cyl(M.cream,.45,3.6,0,2,0,carous);for(let i=0;i<8;i++){const a=i*Math.PI/4,x=Math.cos(a)*2.3,z=Math.sin(a)*2.3;cyl(M.steel,.035,3.4,x,2,z,carous);const h=new THREE.Group();h.position.set(x,1.25,z);h.rotation.y=-a;carous.add(h);h.ph=i;const m=[M.cream,M.trim,M.steel][i%3];ball(m,.27,0,0,0,h,.75,.8,1.6);ball(m,.14,0,.42,.45,h,.7,1,1.5);cyl(m,.09,.5,0,.22,.36,h).rotation.x=.5;for(const c of[-1,1])for(const e of[-1,1])cyl(m,.035,.5,c*.12,-.35,e*.28,h)}
  {const p=[];for(let i=0;i<32;i++){const a=i*Math.PI/16;p.push(Math.cos(a)*3.25,3.72,Math.sin(a)*3.25)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));cbulbs=new THREE.Points(g,new THREE.PointsMaterial({size:.6,map:tx.glow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:0xffb04a,fog:false}));carous.add(cbulbs)}
  // the big wheel, far off
  wheel=new THREE.Group();wheel.position.set(13,11,-44);scene.add(wheel);for(const r of[9,8.3]){const o=new THREE.Mesh(new THREE.TorusGeometry(r,.1,6,60),basic(0x2b2140,{fog:false}));wheel.add(o)}for(let i=0;i<12;i++){const a=i*Math.PI/6,o=new THREE.Mesh(new THREE.BoxGeometry(18,.09,.09),basic(0x2b2140,{fog:false}));o.rotation.z=a;if(i<6)wheel.add(o)}{const p=[];for(let i=0;i<48;i++){const a=i*Math.PI/24;p.push(Math.cos(a)*9,Math.sin(a)*9,.2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));const o=new THREE.Points(g,new THREE.PointsMaterial({size:1.1,map:tx.glow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:0xe05a8a,fog:false}));wheel.add(o);wheel.pt=o}
  /* Mr. Moon */
  {const g=moon.o=new THREE.Group();scene.add(g);const st=cv(128,128,(c,w,h)=>{c.fillStyle='#17131f';c.fillRect(0,0,w,h);c.fillStyle='#4a4456';for(let i=0;i<6;i++)c.fillRect(i*22,0,6,h)}),suit=P(0x8d86a0,st,8);lathe([[.3,.9],[.36,1.1],[.33,1.7],[.38,2.35],[.2,2.62],[.08,2.7]],suit,.02,.7,g);for(const s of[-1,1]){cyl(suit,.12,1.1,s*.16,.5,0,g,.09);const a=cyl(suit,.085,1.25,s*.45,1.9,.05,g,.07);a.rotation.z=s*.1;const f=cyl(suit,.07,1.1,s*.52,.85,.12,g,.05);f.rotation.x=-.1;for(let i=0;i<4;i++){const e=cyl(M.cream,.02,.42,s*.52+(i-1.5)*.05,.16,.2,g,.008,6);e.rotation.x=-.12}}ball(M.dark,.09,0,2.55,.24,g,2,.7,.6);moon.head=mask('moon',1.25,.55);moon.head.position.set(0,3.05,.15);g.add(moon.head);const hb=ball(M.cream,.5,0,3.05,-.05,g,1,1,.7);const s=moon.halo=new THREE.Sprite(new THREE.SpriteMaterial({map:tx.glow,color:0xd8d0a8,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:.35,fog:false}));s.position.set(0,3.05,-.3);s.scale.set(3.4,3.4,1);g.add(s);moon.l=new THREE.PointLight(0xe8e2c0,0,6,1.5);moon.l.position.set(0,3,1);g.add(moon.l)}
  face1={broken:mask('broken',.5,.6),moon:mask('moon',.62,.6)};for(const k in face1){face1[k].visible=false;scene.add(face1[k])}
  // glass, breath, shutter
  fogM=mesh(new THREE.PlaneGeometry(.75,.6),basic(0xdfe8ef,{map:cv(128,128,g=>{for(let i=0;i<40;i++){const a=Math.random()*6.3,r=Math.random()*34,q=g.createRadialGradient(64+Math.cos(a)*r,64+Math.sin(a)*r,0,64+Math.cos(a)*r,64+Math.sin(a)*r,24);q.addColorStop(0,'#ffffff38');q.addColorStop(1,'#ffffff00');g.fillStyle=q;g.fillRect(0,0,128,128)}}),transparent:true,opacity:0,depthWrite:false,fog:false}),0,1.17,-1.53,scene,false);
  shutM=new THREE.Group();shutM.position.set(0,2.16,-1.42);scene.add(shutM);for(let k=0;k<14;k++)box(M.steel,2.42,.092,.04,0,-.05-k*.1,0,shutM);shutM.visible=false;
  {const t=cv(512,96,(g,w)=>{g.fillStyle='#ffd98a';g.font='700 70px Caprasimo,serif';g.textAlign='center';g.fillText('MOONWOOD',w/2,72)});signM=mesh(new THREE.PlaneGeometry(6,1.12),basic(0xffffff,{map:t,transparent:true,fog:false,side:THREE.DoubleSide}),0,6.1,-26,scene,false)}
  /* light */
  scene.add(new THREE.HemisphereLight(0x6a60a0,0x1c1420,.34));const L=(c,i,d,x,y,z)=>{const p=new THREE.PointLight(c,i,d,1.4);p.position.set(x,y,z);scene.add(p);return p};
  windowL=L(0xffdcae,1.7,4.2,.25,2.1,-1.72);starL=new THREE.SpotLight(0xffe2b0,2.2,9,.42,.5,1);starL.position.set(.9,4.6,BACK+2.2);starL.target.position.set(0,.4,BACK);starL.castShadow=true;starL.shadow.mapSize.set(512,512);starL.shadow.bias=-.003;scene.add(starL,starL.target);room1=L(0xffb870,.62,5,.2,2.3,.5);L(0xff8a4a,.5,14,-4.4,3,-12);
  lampL=new THREE.SpotLight(0xffffff,0,9,.5,.6,.8);lampL.position.set(.15,1.5,-.2);scene.add(lampL,lampL.target);
  size();addEventListener('resize',size);
}
function size(){const w=innerWidth,h=innerHeight;R3.setSize(w,h,false);eye.aspect=w/h;eye.fov=w<h?80:64;eye.updateProjectionMatrix()}
let zoom=0,slow=0,frames=0,tier=0,seen=0;
function pace(raw){if(document.hidden||++seen<4||raw>5){slow=frames=0;return}slow+=raw;frames++;if(slow<1.5||frames<4)return;const a=slow/frames;slow=frames=0;if(tier===0&&a>.036||tier===1&&a>.06){tier++;R3.setPixelRatio(tier===1?.8:.45);starL.castShadow=false;size()}}
const next_=()=>tier>1&&mode!=='play'?setTimeout(()=>requestAnimationFrame(frame),300):requestAnimationFrame(frame);
function draw(dt){
  const s=mode==='menu'?1.6:stage(),live=mode==='play'||mode==='pause',dk=live?dark:0,W=k_(9,dt);
  bulbs.forEach((b,r)=>{b.visible=!(dk>.5)&&r>=s&&!(live&&s>4&&!calm&&r===Math.floor(s)&&Math.sin(time*31)>.6)});cbulbs.visible=signM.visible=!(dk>.5)&&s<6;wheel.pt.visible=!(dk>.5)&&s<3;carous.rotation.y+=dt*.35*(1-s/9)*(dk>.5?0:1);carous.children.forEach(h=>{if(h.ph!==undefined)h.position.y=1.25+Math.sin(time*1.1*(1-s/10)+h.ph*1.7)*.22});wheel.rotation.z+=dt*.04;
  const pw=dk>.5?(dk>=1?.05:.35):1;windowL.intensity=lerp(windowL.intensity,1.7*pw,W);starL.intensity=lerp(starL.intensity,2.3*pw,W);room1.intensity=lerp(room1.intensity,.62*pw*(!calm&&dk>.5?.6+.4*Math.sin(time*23):1),W);
  shutV=lerp(shutV,mode==='menu'?0:shut,k_(13,dt));shutM.visible=shutV>.01;shutM.scale.y=Math.max(.01,shutV);
  lampL.intensity=lerp(lampL.intensity,lampT>0?.75:0,k_(18,dt));fog=lerp(fog,fogV,k_(fogV?2.2:1.2,dt));fogM.material.opacity=fog*.85;if(fogV&&fog>.93)fogV=0;
  led.material.color.setHex(sayT>0&&v&&phase==='idle'?0xff5a3a:0x40100c);if(sayT>0&&phase==='idle')blob.forEach(r=>r.rotation.y+=dt*3);ringer.hs.rotation.z=phase==='ring'&&ringT>1.7&&!calm?Math.sin(time*60)*.03:0;ringer.hs.position.y=phase==='call'?.5:0;ringer.hs.visible=phase!=='call';coatM.pm.material.emissiveIntensity=v&&v.last?.5+.3*Math.sin(time*2):.12;
  // him
  {let vis=true,x,z,y=0,sc=1,l=0;if(mode==='menu'){x=3.1;z=-13;sc=1}else if(peek>0){x=0;z=-2.2;y=-1.55;l=1}else if(moonAt){[x,z]=moonAt;y=z>-3?-1.5:-1.25;l=1.1}else{const u=s/8;x=lerp(7,.95,Math.min(1,u*1.05));z=lerp(-40,-5.4,u**.8);y=lerp(9,0,Math.min(1,u*2.2));sc=lerp(2.1,1,Math.min(1,u*2));vis=dk<1||s>0;if(s===8)l=.35}
    moon.o.visible=vis;moon.o.position.set(x,y,z);moon.o.scale.setScalar(sc);moon.o.rotation.y=Math.atan2(-x,.25-z);moon.head.rotation.z=.12*Math.sin(time*.6);moon.l.intensity=l;moon.halo.material.opacity=moonAt||peek>0?.12:.35}
  // the child
  if(kid.o){const o=kid.o,j=o.j,hop=Math.abs(Math.sin(kid.bob))*.035;let z=kid.z,y=kid.y+hop;if(kid.lunge>0){z=lerp(z,-1.63,Math.min(1,(.75-kid.lunge)*9))}o.position.set(kid.x+(kid.lunge>0&&!calm?(Math.random()-.5)*.03:0),y,z);
    const mv=Math.hypot(kid.tx-kid.x,kid.tz-kid.z)>.05,away=phase==='out'&&!v.fake&&kid.tz<FRONT-1,side=kid.tx>2;o.rotation.y=lerp(o.rotation.y,away?Math.PI:side&&mv?1.2:Math.atan2(-kid.x,.25-kid.z),k_(6,dt));
    for(const q of[-1,1])j['l'+q].rotation.x=mv?Math.sin(kid.bob)*q*.55:lerp(j['l'+q].rotation.x,kid.vy?Math.sin(time*9+q)*.4:0,W);j.body.rotation.z=Math.sin(time*.8)*.012;const lp=kid.limp;j.head.rotation.x=lerp(j.head.rotation.x,lp?.75:lampT>0&&v.tell!=='strings'?.16:-.07*Math.min(1,Math.max(0,(-1.2-kid.z)/1)),W);j.head.rotation.z=lerp(j.head.rotation.z,lp?.5:phase==='out'&&v.fake?.3:Math.sin(time*.55+i)*.05,k_(3,dt));if(lp)for(const q of[-1,1])j['a'+q].rotation.x=lerp(j['a'+q].rotation.x,.4,W);
    const bk=kid.lunge>0;j.broken.visible=bk;j.face.visible=!bk;if(j.spin)j.spin.rotation.z+=dt*2;j.str.children.forEach(c=>{c.material.opacity=lerp(c.material.opacity,lampT>0?.95:lp?.55:.035,k_(8,dt))});lampL.target.position.set(kid.x,1.7,kid.z)}
  // your eyes
  if(mode!=='play'){me.yaw=lerp(me.yaw,mode==='menu'?Math.sin(time*.13)*.09:0,k_(2,dt));me.pitch=lerp(me.pitch,.02,k_(2,dt))}else{const z=backT>.2,up=lampT>0?.16:0;zoom=lerp(zoom,z&&backT<3.7?1:0,k_(5,dt));me.yaw=lerp(me.yaw,z?0:me.ty,k_(9,dt));me.pitch=lerp(me.pitch,z?(v&&v.last?-.1:-.15):me.tp+up,k_(9,dt))}
  let x=0,y=1.35,z=.25,yw=me.yaw,pt=me.pitch,rl=0,fv=(innerWidth<innerHeight?80:64)-zoom*20;for(const k in face1)face1[k].visible=!!scare&&scare.face===k;
  if(scare){const f=face1[scare.face],d=lerp(.5,scare.face==='moon'?.43:.31,Math.min(1,scareT/.06));pt=0;f.position.set(x-Math.sin(yw)*d,y-.01,z-Math.cos(yw)*d);f.rotation.set(0,yw,.06,'YXZ');fv+=14*Math.min(1,scareT/.12);if(!calm){rl=(Math.random()-.5)*.09;x+=(Math.random()-.5)*.012;y+=(Math.random()-.5)*.03}}
  if(eye.fov!==fv){eye.fov=fv;eye.updateProjectionMatrix()}eye.position.set(x,y,z);eye.rotation.set(pt,yw,rl);
  $('fear').style.opacity=mode==='play'?clamp(.15+s/11+(dk>.5?.3:0),0,.9):.3;$('black').style.opacity=scare&&scareT>.85?1:mode==='end'?(ending==='home'||ending==='dawn'?.25:1):0;R3.render(scene,eye);
}

/* ---------- screens ---------- */
const TOOLS=[['ask','Ask who’s coming'],['back','Step back'],['breath','Breathe on glass'],['lamp','Lamp']];
function menu(h,x,b,k){$('head').textContent=h;$('text').textContent=x;$('play').textContent=b;$('keys').hidden=!k;$('warn').hidden=!k;$('menu').hidden=false;$('hud').hidden=true}
function pad(){const n=v&&!v.last?notes(v.kid):v?[['Name','not given'],['Coat','blue, a paper moon on it'],['Lost','twenty years ago'],['Now','grown up, sitting at a desk']]:[];$('pad').hidden=!padN||!v;$('pad').innerHTML=n.slice(0,padN).map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}
function ui(){
  const on=phase==='desk',last=v&&v.last;$('answer').hidden=phase!=='ring';$('tools').hidden=$('verdict').hidden=!on;for(const [k] of TOOLS){$('t-'+k).disabled=busy>0;$('t-'+k).className=used[k]?'used':''}
  $('yes').firstChild.data=last?'Go with her':'Let them in';$('no').firstChild.data=last?'Stay inside':'Close the shutter';$('pad').hidden=!padN||!v||phase==='idle'||phase==='ring';
  const m=last?0:clamp(i,0,9)*20;$('clock').textContent=last?'00:00':`${21+Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`;$('score').textContent=`Sent home: ${home}`;[...$('miss').children].forEach((e,j)=>e.className=j<strikes?'x':'');$('miss').setAttribute('aria-label',`${strikes} of 3 mistakes`);
}
function start(){
  audio();if(mode!=='pause'){mode='play';quiet(1);me.ty=me.tp=0;begin()}mode='play';$('menu').hidden=true;$('hud').hidden=false;$('play').blur();ui();
}
function pause(){if(mode!=='play'||scare)return;mode='pause';if(ac)ac.suspend();menu('Paused','The carousel has stopped. Nobody at the window has moved.','Back to the desk',true)}
const kids=n=>n===1?'1 child':n+' children';
const END={
  moon:()=>['He has you now',`Three mistakes, and the desk belongs to him. You sent ${kids(home)} home first. Check everything before you decide: clothes, who’s coming, breath and strings.`,'Try again'],
  strings:()=>['That wasn’t her',`You wanted it to be her. ${v.why} You sent ${kids(home)} home, and nobody sent you.`,'Try again'],
  kept:()=>['She was real','She waited at the window until it got light, and then she went home without you. Tomorrow at nine the phone will ring again, and you’ll answer it.','Work another night'],
  dawn:()=>['You kept the shutter down',`${v.why} You sent ${kids(home)} home and lived until morning. Somewhere, the real one is still looking for you.`,'Work another night'],
  home:()=>['Going home',`She buttons the little blue coat around your shoulders. It doesn’t fit any more. You sent ${kids(home)} home tonight, and then yourself.`,'Work another night']};
function end(k){ending=k;mode='end';told.keep=1;outT=0;drop();later=[];moonAt=null;const w=k==='home'||k==='dawn';if(w){dark=0;shut=0;hit('win');if(home>best){best=home;try{localStorage.setItem('lost-child-home',best)}catch(e){}}}v=v||q[0];quiet(w?1:.3,.3);phase='idle';menu(...END[k](),false)}

/* ---------- controls ---------- */
$('tools').innerHTML=TOOLS.map(([k,n],j)=>`<button id="t-${k}" type="button">${n}${touch?'':`<small>key ${j+1}</small>`}</button>`).join('');for(const [k] of TOOLS)$('t-'+k).addEventListener('click',e=>{act(k);e.currentTarget.blur()});
$('yes').addEventListener('click',e=>{decide(true);e.currentTarget.blur()});$('no').addEventListener('click',e=>{decide(false);e.currentTarget.blur()});$('answer').addEventListener('click',e=>{answer();e.currentTarget.blur()});if(touch)document.querySelectorAll('#verdict small,#answer small').forEach(e=>e.remove());
const view=$('view');let dragId=null,px=0,py=0;
addEventListener('pointermove',e=>{if(mode!=='play')return;if(e.pointerType==='mouse'){if(e.target.closest&&e.target.closest('#deck'))return;const a=(e.clientX/innerWidth-.5)*2,m=clamp((Math.abs(a)-.15)/.85,0,1);me.ty=-Math.sign(a)*m**1.3*1.5;me.tp=clamp(-(e.clientY/innerHeight-.42)*.6,-.3,.3)}else if(e.pointerId===dragId){me.ty=clamp(me.ty+(e.clientX-px)*.005,-1.9,1.9);me.tp=clamp(me.tp+(e.clientY-py)*.004,-.4,.4);px=e.clientX;py=e.clientY}});
view.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'){dragId=e.pointerId;px=e.clientX;py=e.clientY;view.setPointerCapture(e.pointerId)}});for(const n of['pointerup','pointercancel'])view.addEventListener(n,e=>{if(e.pointerId===dragId)dragId=null});
addEventListener('keydown',e=>{
  if(e.target.id==='play'&&(e.code==='Space'||e.code==='Enter'))return;if(e.code==='KeyM'&&!e.repeat)return void $('mute').click();
  if(mode==='play'){if(e.repeat)return;const n=/^(?:Digit|Numpad)([1-4])$/.exec(e.code);if(n)return act(TOOLS[n[1]-1][0]);if(e.code==='Space'){e.preventDefault();answer()}if(e.code==='KeyE')decide(true);if(e.code==='KeyQ')decide(false);if(e.code==='Escape'||e.code==='KeyP')pause()}
  else if(e.code==='Enter'&&!$('play').disabled)start();
});
addEventListener('blur',()=>pause());document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
$('play').addEventListener('click',start);
$('mute').addEventListener('click',()=>{muted=!muted;if(ac){master.gain.setTargetAtTime(muted?0:.85,ac.currentTime,.02);loud.gain.value=muted?0:.96}$('mute').textContent=muted?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',muted);$('mute').blur()});
$('keys').innerHTML=[['Phone','a parent tells you who they lost'],['Ask','who is coming to collect them'],['Step back','shows boots and what they carry'],['Glass','only the living leave breath on it'],['Lamp','shows what is above their head'],['Decide','before the park lights go out']].map(k=>`<dt>${k[0]}</dt><dd>${k[1]}</dd>`).join('');

/* ---------- loop ---------- */
const DT=1/60;let prev=0,acc=0;
function tick(dt){if(scare){scareT+=dt;if(scareT>2.2){const f=scare.f;scare=null;quiet(1,.2);$('hud').hidden=false;drop();f()}}else step(dt)}
function frame(now){
  const raw=(now-prev)/1000||0,dt=Math.min(.05,raw);prev=now;if(mode!=='pause')time+=dt;
  if(mode==='play'){acc+=Math.min(.25,raw);while(acc>=DT&&mode==='play'){tick(DT);acc-=DT}}
  pace(raw);ambience(dt);draw(dt);next_();
}
function boot(){
  const fail=e=>{console.error(e);$('text').textContent='This game needs 3D graphics, and this browser could not start them. Try a current version of Chrome, Edge, Firefox or Safari.';$('play').textContent='Cannot start'};if(!window.THREE)return fail('three.js did not load');
  for(const k of[...Object.keys(LINES),'x_catch','x_slam','x_rattle','x_giggle','x_breath'])fetch(k+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(b=>{raw[k]=b;if(ac&&!buf[k])decode(k)}).catch(e=>console.warn(k,e));
  const F=['kid0','kid1','kid2','kid3','broken','moon','her'];let left=F.length;for(const k of F)new THREE.TextureLoader().load(k+'.webp',t=>{t.anisotropy=8;tx[k]=t;$('play').textContent=`Loading ${F.length-(--left)} of ${F.length}`;if(left)return;(document.fonts?Promise.race([document.fonts.load('40px Caprasimo'),new Promise(r=>setTimeout(r,1500))]).catch(()=>{}):Promise.resolve()).then(()=>{try{build();$('play').disabled=false;$('play').textContent='Sit at the desk';requestAnimationFrame(frame)}catch(e){fail(e)}})},undefined,()=>fail(k+' did not load'));
}
window.moonwood={me,buf,kid,tick,start,act,decide,answer,draw,get s(){return{mode,phase,i,v,t,strikes,home,ending,busy,scare,dark}},set mode(m){mode=m},force(o){if('v'in o){v=o.v;drop();kid.o=make(v);scene.add(kid.o);Object.assign(kid,{x:0,z:FRONT,tx:0,tz:FRONT,y:0,vy:0,limp:0,lunge:0});phase='desk';t=0;padN=6;busy=0;sayT=0;later=[];note('');pad();ui()}if('t'in o)t=o.t;if('peek'in o)peek=o.peek;if('moonAt'in o)moonAt=o.moonAt;if('dark'in o)dark=o.dark;if('i'in o)i=o.i;if('strikes'in o)strikes=o.strikes;if('pounce'in o)pounce(o.pounce,()=>{});if('end'in o)end(o.end)}};
boot();
}
