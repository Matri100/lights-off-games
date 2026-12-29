{
const $=i=>document.getElementById(i),{SYS,COST,T}=NIGHT;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=u=>u*u*(3-2*u),k_=(r,dt)=>1-Math.exp(-r*dt);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,touch=matchMedia('(pointer:coarse)').matches;
const NAMES={heat:'Heat',lights:'Floodlights',cams:'Cameras',locks:'Door locks',radio:'Radio'},CAMS=['Ridge','Yard','West door','East door','Inside'];

/* ---------- state ---------- */
let held={},answers={},footT=0,crankT=0,huntT=0,knockT=9;const ropeAt=u=>u<.12?[lerp(-2.95,-4.5,u/.12),0]:[lerp(-4.5,-8.6,(u-.12)/.88),lerp(0,-11.5,(u-.12)/.88)];
let nt=1,open_=1,S=NIGHT.make(),mode='menu',time=0,cam=1,later=[],sayT=0,hintT=0,eatT=0,told={},burst=0,ghost=0,ghostT=70,rattle=0,tap=0,whisperT=0,stepT=0,prints=0,best=0,outT=0,shake={west:0,east:0},blackout=0;
const me={yaw:0,pitch:-.02,ty:0,tp:-.02};
try{best=+localStorage.getItem('outpost-nights')||0;open_=Math.max(best?2:1,+localStorage.getItem('outpost-open')||1);nt=Math.min(3,open_)}catch(e){}
const LINES={...LINES23,
  b22:['Base: “Outpost Nine, this is Base. The storm has grounded the plane until six. You’re on your own tonight. Check in every hour.”',8],b23:['Base: “Good to hear you. Did Jonas get back from the ridge?”',3.7],b00:['Base: “That’s odd. His locator says he’s right outside your station.”',4.4],b01:['Base: “Outpost Nine, listen to me. Jonas is here. He’s asleep in the medical bay. He came in this morning, without his coat.”',8.4],
  b02:['Base: “Whatever is wearing that coat, keep it outside. It follows the warmth.”',5.1],b03:['Base: “Your generator is losing power. You won’t have enough for everything. You’ll have to choose.”',5.9],b05:['Base: “Outpost Nine, we did not call you at four. Do not unlock anything. The plane is in the air. Give them lights to land.”',7.7],b06:['Base: “We see you, Outpost Nine. We see your lights.”',3.6],b_miss:['Base: “Outpost Nine? You missed a check-in. Please answer.”',3.8],
  f04:['Base: “Outpost Nine. This is Base. It is safe now. Unlock the doors.”',6.8],
  p22:['You: “Copy, Base. Just me and the heater.”',2.6],p23:['You: “Jonas? No. I thought he was with you.”',2.7],p00:['You: “I can see his orange parka. He’s just… standing there.”',4.3],p01:['You: “Then who is that?”',1.6],p02:['You: “It keeps trying the doors.”',1.9],p03:['You: “Choose? Choose what?”',1.7],p04:['You: “Base? You sound different.”',2],p05:['You: “Lights. Okay. Please hurry.”',2.1],
  p06:['You: “I see it. I see the plane!”',2],p_trip:['You: “No, no, no. Too much at once.”',2.2],p_cold:['You: “I can’t feel my hands.”',1.9],p_behind:['You: “There’s somebody behind me.”',2.1],p_window:['You: “It’s at the window.”',1.6],p_door:['You: “It’s at the door. The locks!”',1.9],
  m_cold:['“I’m so cold.”',2.6],m_in:['“Let me in.”',2.2],m_warm:['“You are warm.”',2.2],m_jonas:['“It’s Jonas.”',2.3]
};
const after=(t,f)=>later.push({t,f});
function say(t,s){$('say').textContent=t;sayT=s}
function hint(t,s=9){$('hint').textContent=t;hintT=s}
function speak(k,x,z,v=1){say(...LINES[k]);if(ac)play(k,x===undefined?null:at(x,z,1.4),v)}
const FACTS=[['What’s your daughter’s name?','“Ingrid. Her name is Ingrid.”','Ida'],['Which hand is hurt?','“The right one.”','the left hand'],['What are you bringing me?','“Your red mug.”','a blue mug']];
const WHERE={west:[-3.1,0],east:[3.1,0],window:[.6,-3.3]};

function flip(s){if(mode!=='play')return;S.toggle(s);drain()}
function drain(){for(const [k,v] of S.out.splice(0))event(k,v)}
function event(k,v){
  if(k==='on'||k==='off'){hit('switch');if(v==='locks')hit(k==='on'?'bolt':'unbolt');if(v==='lights')hit('flood',k);if(v==='cams')burst=.5;ui()}
  else if(k==='dead')hit('dead');
  else if(k==='trip'){hit('trip');blackout=1;if(!busy())speak('p_trip');hint('That was more than the generator can give. Switch something off first.',7);ui()}
  else if(k==='back'){hit('switch');blackout=0;ui()}
  else if(k==='cap'){hit('sag');ui();if(S.night===2||S.guest)return;hint(v===2?'The generator is failing: only 2 power now.':'The generator is back to 3 power.',8)}
  else if(k==='ring'){hit('ring');ui();if(v===0&&S.night===1)after(.4,()=>hint('The radio is calling. Switch it on (5) and leave it on until they finish.',12));else if(v===6)hint('04:00. The radio is calling.',7)}
  else if(k==='line')speak(v);
  else if(k==='cut'){hit('static');say('',.1);if(!told.cut){told.cut=1;hint('You cut them off. Switch the radio back on to finish the check-in.',7)}}
  else if(k==='done'){hit('static');ui();if(S.night===2&&v===0)after(.6,()=>hint('When the generator stops, you only have 2 power until you go out and fix it.',10));if(S.night===3&&v===0)after(.6,()=>hint('Listen to what Base tells you about Jonas tonight. You’ll need it.',10));if(S.night>1)return;if(v===0)after(.6,()=>hint('Now save power. The cold will kill you, but the warmth is what it follows.',10));if(v===5)hint('Two power: floodlights take both. Everything has to wait its turn.',9);if(v===7)hint('Floodlights on for the plane, whenever you dare.',12)}
  else if(k==='missed'){ui();speak('b_miss',undefined,undefined,.8);hint(`Missed check-in ${v} of ${T.miss}. After ${T.miss}, the plane isn’t coming.`,8)}
  else if(k==='landing'){speak('b06');after(3.8,()=>speak('p06'));hint('They can see you. Hold on until six.',10);if(ac)play('x_plane',at(0,-30,8),3)}
  else if(k==='gen'){hit('trip');hit('sag');blackout=.9;after(.8,()=>{blackout=0});ui();if(!busy())speak(v===1?'g_stop':'g_again');hint(`The generator stopped. Only 2 power until you restart it. Check where it is, then go out${touch?'':' (G)'}.`,12)}
  else if(k==='out'){hit('unbolt');hit('creak');blackout=1;after(.35,()=>{blackout=0});me.ty=0;ui();if(!told.rope){told.rope=1;hint(touch?'Hold Forward to follow the rope. Hold Start at the generator.':'Hold W to follow the rope, S to come back. Hold E at the generator.',9)}}
  else if(k==='home'){hit('bolt');hit('creak');blackout=1;after(.35,()=>{blackout=0});held={};ui();if(S.pos==='west')hint('It followed you to the west door. Locks (4)!',7)}
  else if(k==='fixed'){hit('engine');ui();speak('g_go');hint('It’s running. Get back inside.',7)}
  else if(k==='guests'){hit('knock','west');after(.9,()=>hit('knock','east'));ui();$('say').textContent='';after(2,()=>door('west',v.jonas==='west'?'jr_hi':'jf_hi'));after(5.8,()=>door('east',v.jonas==='east'?'jr_hi':'jf_hi'));after(9.6,()=>speak('g_two'));hint('Two people are knocking. Ask what only Jonas would know, then open one door.',16)}
  else if(k==='answer'){const [x,z]=WHERE[v.side];me.ty=v.side==='west'?1.35:-1.35;hit('click');const id=(v.real?'jr':v.ok?'jf':'jw')+v.q;after(.7,()=>door(v.side,id));if(!v.ok)told.lie=v.q;answers[v.side+v.q]=LINES[id][0].replace('At the door: ','');after(2,ui);ui()}
  else if(k==='move')moved(v);
  else if(k==='repel'){const [x,z]=WHERE[v];for(let i=0;i<6;i++)after(.4+i*.62,()=>hit('crunch',[x*(1+i*.25),z*(1+i*.25)-i*.7,1-i*.13]));if(!told['r'+v]){told['r'+v]=1;hint(v==='window'?'It hates the light.':'It gave up on that door. For now.',6)}}
  else if(k==='open'){quiet(0,.02);hit('give',v);blackout=1;$('say').textContent=''}
  else if(k==='over')over(v);
}
const busy=()=>S.call&&S.call.talk;
function moved({from,to}){
  burst=Math.max(burst,.7);if(S.walk&&to==='yard'){hit('static');after(.5,()=>speak('p_behind'));hint('It has seen you. Get back inside.',7);return}
  if(to==='yard'||to==='far'){const x=to==='yard'?3:-6,z=to==='yard'?-13:-24;for(let i=0;i<4;i++)after(i*.7,()=>hit('crunch',[x-i*.5,z+i*.5,1.6]))}
  if(to==='west'||to==='east'){const [x,z]=WHERE[to];for(let i=0;i<4;i++)after(i*.42,()=>hit('crunch',[x*(1.9-i*.25),z-1.5+i*.4,1.5]));rattle=1.9;whisperT=3+Math.random()*3;if(!told.door){told.door=1;after(1.7,()=>{if(!busy())speak('p_door')});hint(`Something is at the ${to} door. Door locks on (4) until it gives up.`,9)}}
  if(to==='window'){tap=.7;prints=Math.min(1,prints+.34);if(!told.win){told.win=1;after(.6,()=>{if(!busy())speak('p_window')});hint('It’s at the window. Floodlights (2) drive it off, but they take double power.',9)}else if(!busy()&&Math.random()<.4)after(1.4,()=>{if(S.pos==='window'&&!busy())speak('m_warm',.6,-3.2,2)})}
}
function step(dt){
  S.step(dt);drain();if(mode!=='play')return;
  for(let i=later.length;i--;){const q=later[i];if((q.t-=dt)<=0){later.splice(i,1);q.f()}}
  if(sayT>0&&(sayT-=dt)<=0)$('say').textContent='';if(hintT>0&&(hintT-=dt)<=0)$('hint').textContent='';
  S.dir=held.w?1:held.s?-1:0;S.fix=!!held.e;if(S.walk){if(S.dir&&(footT-=dt)<0){footT=.55;const [x,z]=ropeAt(S.walk.u);hit('crunch',[x,z,1])}if(S.fix&&S.broken&&S.walk.u>.96&&(crankT-=dt)<0){crankT=.7;hit('crank')}if(S.pos==='yard'&&(huntT-=dt)<0){huntT=lerp(.75,.32,S.hunted/T.hunt);hit('crunch',[SPOTS.out[0],SPOTS.out[1],1.8])}}
  if(S.guest&&!S.guest.done&&(knockT-=dt)<0){knockT=6+Math.random()*4;hit('knock',Math.random()<.5?'west':'east')}
  const p=S.pos;
  if(p==='west'||p==='east'){if((rattle-=dt)<0){rattle=S.on.locks?1.9:2.3;shake[p]=1;if(!told['k'+p]){told['k'+p]=1;hit('knock',p);rattle=3}else hit('handle',p)}
    if((whisperT-=dt)<0){whisperT=9;if(!busy()&&sayT<=0){const o=['m_in','m_cold','m_jonas'].filter(q=>!told[q]);speak(o[0]||'m_in',...WHERE[p],2.4);told[o[0]]=1}}}
  if(p==='window'&&(tap-=dt)<0){tap=2.9;hit('glass')}
  if(S.temp<5&&!told.cold){told.cold=1;if(!busy())speak('p_cold');hint('You’re freezing. Heat on (1).',7)}
  // the inside camera, once or twice a night
  if(ghost>0){ghost-=dt;if(ghost<=0)burst=.6}
  if((ghostT-=dt)<0&&S.on.cams&&!busy()&&!WHERE[p]&&p!=='in'&&S.t<7*T.hour){ghostT=95+Math.random()*30;ghost=3.4;cam=4;burst=.9;hit('static');cams();after(1.5,()=>{if(!busy())speak('p_behind')})}
}

/* ---------- sound ---------- */
const raw={},buf={};let ac=null,loud,bed,master,rev,nz,muted=false,wind,hum,heart=0;
function audio(){
  if(ac){ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  master=ac.createGain();master.gain.value=muted?0:.85;bed=ac.createGain();const c=ac.createDynamicsCompressor();master.connect(bed);bed.connect(c);c.connect(ac.destination);loud=ac.createGain();loud.gain.value=muted?0:.96;loud.connect(ac.destination);for(const k in raw)decode(k);
  const n=ac.sampleRate*3;nz=ac.createBuffer(1,n,ac.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const ir=ac.createBuffer(2,ac.sampleRate*.7,ac.sampleRate);for(let k=0;k<2;k++){const b=ir.getChannelData(k);for(let i=0;i<b.length;i++)b[i]=(Math.random()*2-1)*Math.pow(1-i/b.length,4)}rev=ac.createConvolver();rev.buffer=ir;const g=ac.createGain();g.gain.value=.22;rev.connect(g);g.connect(master);
  const loop=(f,q,type,v)=>{const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),a=ac.createGain();s.buffer=nz;s.loop=true;fl.type=type;fl.frequency.value=f;fl.Q.value=q;a.gain.value=v;s.connect(fl);fl.connect(a);a.connect(master);s.start();return{fl,a}};
  wind=[loop(340,4,'bandpass',.16),loop(620,7,'bandpass',.05),loop(110,.8,'lowpass',.16)];
  hum=ac.createGain();hum.gain.value=0;hum.connect(master);for(const [f,v,t] of[[100,.05,'sawtooth'],[50,.12,'sine'],[151,.02,'sine']]){const o=ac.createOscillator(),a=ac.createGain(),l=ac.createBiquadFilter();o.type=t;o.frequency.value=f;l.type='lowpass';l.frequency.value=280;a.gain.value=v;o.connect(l);l.connect(a);a.connect(hum);o.start()}
}
const decode=k=>ac.decodeAudioData(raw[k].slice(0)).then(b=>{buf[k]=b},()=>{});
function at(x,z,y=1){const p=ac.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=2.2;p.rolloffFactor=1;if(p.positionX){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z}else p.setPosition(x,y,z);const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=Math.abs(x)>2.6||z<-2.6?2600:9000;p.connect(f);f.connect(master);f.connect(rev);setTimeout(()=>{p.disconnect();f.disconnect()},11000);return p}
function play(k,dst,v=1,rate=1,n=0){if(!ac)return;if(!buf[k]){if(raw[k]&&n<20)setTimeout(()=>{if(mode==='play')play(k,dst,v,rate,n+1)},120);return}const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[k];s.playbackRate.value=rate;g.gain.value=v;s.connect(g);g.connect(dst||master);s.start()}
function quiet(v,t=.01){if(ac){bed.gain.cancelScheduledValues(ac.currentTime);bed.gain.setTargetAtTime(v,ac.currentTime,t)}}
function slam(k){quiet(0,.004);if(ac&&buf[k]){const s=ac.createBufferSource();s.buffer=buf[k];s.connect(loud);s.start()}}
function puff(f,dur,vol,type='lowpass',to=f,dst=master,t0=0){const t=ac.currentTime+t0,s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nz;s.loop=true;fl.type=type;fl.frequency.setValueAtTime(f,t);fl.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(fl);fl.connect(g);g.connect(dst);s.start(t,Math.random()*2);s.stop(t+dur)}
function tone(f,to,dur,vol,type='sine',dst=master,t0=0,att=.012){const t=ac.currentTime+t0,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(.0008,t);g.gain.exponentialRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(dst);o.start(t);o.stop(t+dur)}
const snd={
  switch:()=>{puff(2400,.04,.45,'bandpass',1500);tone(130,70,.09,.4)},dead:()=>puff(1600,.03,.2,'bandpass'),
  bolt:()=>{for(const x of[-2.5,2.5]){const p=at(x,0);tone(95,48,.22,1.3,'sine',p);puff(2600,.07,.9,'bandpass',1400,p)}},unbolt:()=>{for(const x of[-2.5,2.5]){const p=at(x,0);puff(1700,.09,.7,'bandpass',900,p);tone(70,50,.14,.7,'sine',p)}},
  flood:k=>{if(k==='on'){tone(60,60,1.2,.12,'sawtooth',at(0,-4,3));puff(3000,.05,.5,'bandpass')}},
  trip:()=>{puff(3400,.12,1,'lowpass',500);tone(110,26,1.5,.6,'sawtooth');for(let i=0;i<5;i++)puff(4200,.03,.4,'bandpass',3000,master,.1+Math.random()*.6)},sag:()=>tone(100,46,2.4,.4,'sawtooth'),
  ring:()=>{const p=at(-1.1,-1.8);for(let r=0;r<3;r++)for(let i=0;i<9;i++)tone(i%2?1180:940,i%2?1180:940,.055,.28,'square',p,r*1.25+i*.055)},static:()=>puff(1900,.28,.22,'bandpass',2400),
  crunch:([x,z,v])=>play('x_step'+(Math.random()*3|0),at(x,z,0),2.2*Math.max(.15,v),.85+Math.random()*.2),knock:p=>play('x_knock',at(...WHERE[p]),2.4),handle:p=>play('x_handle',at(...WHERE[p]),2.1,.9+Math.random()*.2),glass:()=>play('x_glass',at(.6,-2.7,1.8),1.3,.85+Math.random()*.25),
  give:p=>{if(ac){loud.gain.value=muted?0:.96;const q=ac.createGain();q.gain.value=.5;q.connect(loud);if(buf[p==='window'?'x_glass':'x_handle']){const s=ac.createBufferSource();s.buffer=buf[p==='window'?'x_glass':'x_handle'];s.playbackRate.value=.7;s.connect(q);s.start();s.stop(ac.currentTime+.8)}}},
  creak:()=>{const p=at(-2.6,0);for(let i=0;i<6;i++)tone(200+Math.random()*160,170,.1,.3,'sawtooth',p,i*.07);puff(900,.8,.8,'lowpass',300,p)},click:()=>puff(2600,.03,.3,'bandpass'),
  crank:()=>{const p=at(-8.8,-12.4,.8);tone(90,140,.3,1.1,'sawtooth',p);puff(1200,.25,.9,'bandpass',500,p)},engine:()=>{const p=at(-8.8,-12.4,.8);for(let i=0;i<14;i++)tone(60+i*3,55,.13,1.3,'sawtooth',p,i*.11);puff(500,2,1,'lowpass',160,p)},
  win:()=>[262,330,392,523].forEach((f,i)=>tone(f,f,3.2,.1,'sine',master,i*.25,.2))
};
const hit=(k,a)=>{if(ac&&snd[k])try{snd[k](a)}catch(e){console.warn(k,e)}};
function ambience(dt){
  if(!ac)return;const L=ac.listener,fx=-Math.sin(me.yaw),fz=-Math.cos(me.yaw);if(L.positionX){L.positionX.value=0;L.positionY.value=1.35;L.positionZ.value=.35;L.forwardX.value=fx;L.forwardY.value=0;L.forwardZ.value=fz;L.upX.value=0;L.upY.value=1;L.upZ.value=0}else{L.setPosition(0,1.35,.35);L.setOrientation(fx,0,fz,0,1,0)}
  const g=.5+.5*Math.sin(time*.23)*Math.sin(time*.11+1);wind[0].fl.frequency.value=250+g*320;wind[0].a.gain.value=(.07+g*.15)*(S.walk?2.6:1);wind[1].a.gain.value=.02+g*g*.09;wind[1].fl.frequency.value=480+g*520;hum.gain.setTargetAtTime(S.on.heat&&mode==='play'?1:0,ac.currentTime,.3);
  if(mode!=='play')return;const near=WHERE[S.pos]?1:S.pos==='yard'?.45:0;if((heart-=dt)<0){heart=lerp(1.2,.42,near);if(near){tone(58,36,.15,.1+near*.5);tone(52,32,.16,.07+near*.35,'sine',master,.16)}}
}

/* ---------- picture ---------- */
let R3,scene,eye,tx={},thing,heads=[],glints=[],rt,feedCam,screen,moon,flood,ceiling,heater,glow,porch=[],coil,snow,aurora,frostM,doors={},bolts=[],leds=[],dummy,clockT,clockC,plane,lampM,printsM,floodM,radioLed,A,B;
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t};
const speck=(b,a,l,n=2600)=>cv(256,256,(g,w,h)=>{g.fillStyle=b;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){g.fillStyle=Math.random()<.5?`rgba(0,0,0,${Math.random()*a})`:`rgba(255,255,255,${Math.random()*l})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,1+Math.random()*3)}});
const hill=(x,z)=>z>-9?0:Math.max(0,(-z-9)/26)**1.6*2.2*(.7+.3*Math.sin(x*.16+1))+.12*Math.sin(x*.7)*Math.cos(z*.5);
function build(){
  R3=new THREE.WebGLRenderer({canvas:$('view'),antialias:true});R3.setPixelRatio(Math.min(devicePixelRatio||1,1.5));R3.shadowMap.enabled=true;R3.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x05080f);scene.fog=new THREE.FogExp2(0x0a121d,.018);eye=new THREE.PerspectiveCamera(70,1,.05,160);eye.rotation.order='YXZ';scene.add(eye);A=new THREE.Vector3();B=new THREE.Vector3();
  for(const k of['wall'])tx[k].wrapS=tx[k].wrapT=THREE.MirroredRepeatWrapping,tx[k].anisotropy=8;tx.metal=speck('#a7adb0',.25,.12);tx.cloth=speck('#c9c4bd',.35,.1,5000);tx.snow=speck('#dfe8f2',.08,.4,3000);for(const k of['metal','cloth','snow'])tx[k].wrapS=tx[k].wrapT=THREE.RepeatWrapping;
  const P=(c,m,s=12,sp=0x222629)=>new THREE.MeshPhongMaterial({color:c,map:m||null,shininess:s,specular:sp}),M={wall:P(0xa9b8b0,tx.wall,20),floor:P(0x4b5357,tx.metal,25),ceil:P(0x767f80,tx.metal),dark:P(0x23292d,tx.metal,35),steel:P(0x7d8a90,tx.metal,55,0x454b4e),wood:P(0x72543a,tx.cloth,10),blue:P(0x35506b,tx.cloth,4),red:P(0x9c3a26,tx.metal,30),snow:P(0xb9c8da,tx.snow,8,0x20262c),grey:P(0x59626b,tx.cloth,4),yellow:P(0xb98a2c,tx.metal,30)};
  const box=(m,w,h,d,x,y,z,p=scene,c=true)=>{const g=new THREE.BoxGeometry(w,h,d);if(m.map&&m!==M.snow){const u=g.attributes.uv,n=g.attributes.normal,q=m===M.wall?1.5:1.2;for(let i=0;i<u.count;i++){const a=Math.abs(n.getX(i))>.5?d:w,b=Math.abs(n.getY(i))>.5?d:h;u.setXY(i,u.getX(i)*a/q,u.getY(i)*b/q)}}const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=c;o.receiveShadow=true;p.add(o);return o},basic=(c,o={})=>new THREE.MeshBasicMaterial(Object.assign({color:c},o));
  const cyl=(m,r,h,x,y,z,p=scene,r2=r)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r2,h,14),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
  /* room: 5 x 5 m, window to the north, a door on either side */
  box(M.floor,5.2,.1,5.2,0,-.05,0);box(M.ceil,5.2,.1,5.2,0,2.65,0);box(M.wall,5.2,2.6,.12,0,1.3,2.56);
  box(M.wall,5.2,1.22,.12,0,.61,-2.56);box(M.wall,5.2,.25,.12,0,2.475,-2.56);for(const s of[-1,1])box(M.wall,.95,1.13,.12,s*2.1,1.785,-2.56);
  box(M.dark,3.4,.07,.2,0,1.22,-2.5);box(M.dark,3.4,.07,.2,0,2.35,-2.5);for(const x of[-1.65,-.55,.55,1.65])box(M.dark,.06,1.13,.14,x,1.785,-2.53);
  for(const [n,s] of[['west',-1],['east',1]]){
    for(const z of[-1.55,1.55])box(M.wall,.12,2.6,2.05,s*2.56,1.3,z);box(M.wall,.12,.5,1.06,s*2.56,2.35,0);for(const z of[-.55,.55])box(M.dark,.2,2.14,.07,s*2.53,1.07,z);box(M.dark,.2,.08,1.16,s*2.53,2.12,0);
    const g=new THREE.Group();g.position.set(s*2.54,0,0);scene.add(g);box(M.red,.07,1.4,1.02,0,.7,0,g);box(M.red,.07,.26,1.02,0,1.96,0,g);for(const z of[-.36,.36])box(M.red,.07,.44,.3,0,1.61,z,g);for(const z of[-.21,.21])box(M.dark,.1,.46,.03,0,1.61,z,g);for(const y of[1.39,1.83])box(M.dark,.1,.03,.44,0,y,0,g);
    const gl=new THREE.Mesh(new THREE.PlaneGeometry(.42,.44),new THREE.MeshPhongMaterial({color:0x9fc3d6,transparent:true,opacity:.14,shininess:120,side:THREE.DoubleSide,depthWrite:false}));gl.rotation.y=Math.PI/2;gl.position.y=1.61;g.add(gl);const h=box(M.steel,.05,.05,.24,-s*.08,1.02,.32,g);doors[n]={g,h};
    const l=new THREE.Mesh(new THREE.BoxGeometry(.05,.1,.22),basic(0xff3a22));l.position.set(s*2.46,2.28,0);scene.add(l);bolts.push(l);
    // the porch outside
    box(M.dark,2,.1,2,s*3.65,-.06,0);box(M.steel,2,.08,2.1,s*3.65,2.62,0);for(const z of[-.98,.98])cyl(M.steel,.04,2.6,s*4.55,1.3,z);const p=new THREE.PointLight(0xbfd6ff,.55,5,1.4);p.position.set(s*3.7,2.4,.3);scene.add(p);porch.push(p);const b=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),basic(0xdfeaff));b.position.set(s*3.7,2.52,.3);scene.add(b)}
  /* desk */
  box(M.wood,3.3,.06,.9,0,.78,-1.95);for(const x of[-1.55,1.55])box(M.dark,.08,.76,.8,x,.38,-1.95);box(M.dark,1.16,.68,.4,0,1.04,-2.1);box(M.dark,.3,.1,.3,0,.8,-2.05);
  rt=new THREE.WebGLRenderTarget(400,264);feedCam=new THREE.PerspectiveCamera(62,400/264,.1,140);
  screen=new THREE.Mesh(new THREE.PlaneGeometry(1.06,.6),new THREE.ShaderMaterial({uniforms:{m:{value:rt.texture},t:{value:0},s:{value:0},on:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 u;uniform sampler2D m;uniform float t,s,on;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    void main(){vec2 c=u-.5;vec2 q=.5+c*(1.+dot(c,c)*.16);float tear=step(.985-s*.3,h(vec2(floor(q.y*42.),floor(t*14.))))*(.02+s*.14);vec3 k=texture2D(m,q+vec2(tear*(h(vec2(t,1.))-.5),0.)).rgb;float l=dot(k,vec3(.4,.45,.35));float r=max(0.,k.r-k.b*1.05);
    l=1.-exp(-l*3.1);float n=h(floor(q*vec2(300.,200.))+floor(t*20.));vec3 o=mix(vec3(.62,.86,.76)*l+vec3(1.,.42,.12)*r*2.1,vec3(n)*.62,clamp(.09+s*.85,0.,.95));o*=.86+.14*sin(q.y*620.);o*=1.-dot(c,c)*1.3;
    vec3 off=vec3(.012,.018,.018)+vec3(n)*.012;gl_FragColor=vec4(mix(off,o*1.12,on),1.);}`}));screen.position.set(0,1.06,-1.895);screen.userData.cam=1;scene.add(screen);
  // radio, clock, papers, mug
  box(M.dark,.46,.26,.26,-1.12,.94,-2.05);radioLed=new THREE.Mesh(new THREE.BoxGeometry(.05,.05,.02),basic(0x401208));radioLed.position.set(-1.28,1,-1.91);scene.add(radioLed);for(let i=0;i<5;i++)box(M.steel,.02,.13,.01,-1.14+i*.045,.93,-1.915);cyl(M.steel,.006,.7,-1.3,1.35,-2.1);
  clockC=document.createElement('canvas');clockC.width=256;clockC.height=96;clockT=new THREE.CanvasTexture(clockC);box(M.dark,.5,.22,.14,1.12,.93,-2.05);const ck=new THREE.Mesh(new THREE.PlaneGeometry(.44,.165),basic(0xffffff,{map:clockT}));ck.position.set(1.12,.93,-1.977);scene.add(ck);cyl(M.red,.045,.1,.86,.86,-1.7);
  /* the back of the room: heater, bunk, lockers, map */
  box(M.dark,1.1,.62,.3,-1.4,.36,2.32);coil=new THREE.Group();for(let i=0;i<7;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.05,.44,.02),basic(0xff6a1f));b.position.set(-1.79+i*.13,.36,2.16);coil.add(b)}scene.add(coil);
  box(M.steel,1.8,.08,.8,1.45,.45,2.08);box(M.blue,1.74,.12,.74,1.45,.55,2.08);box(M.grey,.42,.1,.6,2.1,.65,2.08);for(const z of[.95,1.45])box(M.steel,.45,1.9,.46,-2.25,.95,z);
  const map=cv(256,192,(g,w,h)=>{g.fillStyle='#c9d3d2';g.fillRect(0,0,w,h);g.strokeStyle='#7d98a5';for(let i=0;i<9;i++){g.beginPath();for(let a=0;a<6.4;a+=.2){const r=14+i*11+6*Math.sin(a*3+i)+4*Math.sin(a*5);g.lineTo(130+Math.cos(a)*r*1.2,96+Math.sin(a)*r*.8)}g.stroke()}g.fillStyle='#b5341f';g.beginPath();g.arc(130,96,6,0,7);g.fill();g.font='700 20px sans-serif';g.fillText('9',142,102)}),mp=new THREE.Mesh(new THREE.PlaneGeometry(1.2,.9),new THREE.MeshPhongMaterial({map}));mp.position.set(.2,1.65,2.49);mp.rotation.y=Math.PI;scene.add(mp);
  // you, as the inside camera sees you
  dummy=new THREE.Group();cyl(M.dark,.26,.08,0,.5,.35,dummy);box(M.dark,.5,.62,.07,0,.95,.62,dummy);cyl(M.grey,.2,.6,0,.92,.34,dummy,.24);const hd=new THREE.Mesh(new THREE.SphereGeometry(.135,14,10),P(0x3b2a20));hd.position.set(0,1.38,.32);dummy.add(hd);for(const s of[-1,1]){const a=cyl(M.grey,.055,.6,s*.24,.98,.06,dummy);a.rotation.x=1.25}scene.add(dummy);
  /* outside */
  const g=new THREE.PlaneGeometry(130,80,90,60);g.rotateX(-Math.PI/2);g.translate(0,0,-37);const q=g.attributes.position;for(let i=0;i<q.count;i++)q.setY(i,hill(q.getX(i),q.getZ(i))-.12);g.computeVertexNormals();const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*40,u.getY(i)*26);const sn=new THREE.Mesh(g,M.snow);sn.receiveShadow=true;scene.add(sn);const s2=new THREE.Mesh(new THREE.PlaneGeometry(130,30),M.snow);s2.rotation.x=-Math.PI/2;s2.position.set(0,-.13,16);scene.add(s2);
  for(let i=0;i<3;i++){const t=cyl(i===1?M.yellow:M.red,.75,2.6,-8.5+i*2,.8,-17-i*.4);t.rotation.z=Math.PI/2;t.rotation.y=.15}
  {const v=new THREE.Group();box(M.yellow,2,1.1,3.2,0,1.15,0,v);box(M.dark,1.7,.7,1.4,0,2,-.4,v);for(const s of[-1,1])box(M.dark,.5,.6,3.8,s*1.05,.35,0,v);v.position.set(8.5,.05,-15);v.rotation.y=.7;scene.add(v)}
  cyl(M.steel,.07,11,-3.5,5.4,-26,scene,.16);lampM=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),basic(0xff2a1a,{fog:false}));lampM.position.set(-3.5,11,-26);scene.add(lampM);for(const x of[-2.2,2.2]){cyl(M.steel,.05,1.5,x,3.4,-2.8);box(M.dark,.5,.3,.25,x,4.1,-2.9)}floodM=[-2.2,2.2].map(x=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(.42,.22),basic(0x20262a,{side:THREE.DoubleSide}));m.position.set(x,4.1,-3.04);scene.add(m);return m});
  aurora=new THREE.Mesh(new THREE.PlaneGeometry(230,70),new THREE.ShaderMaterial({depthWrite:false,uniforms:{t:{value:0},d:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 u;uniform float t,d;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 c=mix(vec3(.030,.055,.095),vec3(.008,.012,.030),u.y);for(int i=0;i<3;i++){float k=float(i);float y=.34+.14*k+.10*sin(u.x*7.+t*.11+k*2.)+.06*n(vec2(u.x*9.+k*7.,t*.13));float b=smoothstep(0.,.02,u.y-y)*exp(-(u.y-y)*(7.+k*2.));float r=.35+.65*n(vec2(u.x*70.+k*30.,t*.5));c+=mix(vec3(.10,.95,.48),vec3(.45,.20,.85),clamp((u.y-y)*4.,0.,1.))*b*r*(.42-.09*k);}
    float s=step(.9975,h(floor(u*vec2(900.,280.))));c+=s*.6*u.y;c=mix(c,mix(vec3(.95,.55,.35),vec3(.25,.38,.6),u.y*1.6),d*.9);gl_FragColor=vec4(c,1.);}`}));aurora.position.set(0,26,-92);scene.add(aurora);{const b=new THREE.Mesh(aurora.geometry,aurora.material);b.position.set(0,26,80);b.rotation.y=Math.PI;b.scale.x=2;scene.add(b)}box(M.snow,6.2,.3,6.4,0,2.86,0);box(M.dark,6,.12,6.2,0,2.7,0);
  {const n=1500,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=(Math.random()-.5)*34;p[i*3+1]=Math.random()*9;p[i*3+2]=-2.9-Math.random()*26}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const d=cv(16,16,c=>{const q=c.createRadialGradient(8,8,0,8,8,8);q.addColorStop(0,'#fff');q.addColorStop(1,'#fff0');c.fillStyle=q;c.fillRect(0,0,16,16)});snow=new THREE.Points(g,new THREE.PointsMaterial({size:.075,map:d,transparent:true,depthWrite:false,color:0x9fb2c8,opacity:.75}));snow.frustumCulled=false;scene.add(snow)}
  // window glass, frost and hand prints
  const fr=cv(512,160,(g,w,h)=>{for(let i=0;i<330;i++){const e=i%4,x=e<2?Math.random()*w:e===2?0:w,y=e===0?0:e===1?h:Math.random()*h;g.strokeStyle=`rgba(225,240,250,${.15+Math.random()*.4})`;g.lineWidth=.6+Math.random();let a=Math.atan2(h/2-y,w/2-x)+(Math.random()-.5)*1.6,X=x,Y=y;g.beginPath();g.moveTo(X,Y);for(let k=0;k<14;k++){a+=(Math.random()-.5)*.5;X+=Math.cos(a)*7;Y+=Math.sin(a)*5;g.lineTo(X,Y);if(k%2){g.lineTo(X+Math.cos(a+1)*8,Y+Math.sin(a+1)*7);g.moveTo(X,Y)}}g.stroke()}const q=g.createRadialGradient(w/2,h/2,h*.3,w/2,h/2,w*.52);q.addColorStop(0,'#dcecf600');q.addColorStop(1,'#dcecf6c0');g.fillStyle=q;g.fillRect(0,0,w,h)});frostM=new THREE.Mesh(new THREE.PlaneGeometry(3.3,1.13),basic(0x8fa6b5,{map:fr,transparent:true,depthWrite:false}));frostM.position.set(0,1.785,-2.5);scene.add(frostM);
  const hp=cv(256,256,(g)=>{g.fillStyle='#e8f4fb';const b=(x,y,r,q,a=0)=>{g.beginPath();g.ellipse(x,y,r,q,a,0,7);g.fill()};b(128,170,30,38);for(let i=0;i<4;i++){const a=-.36+i*.2;for(let k=0;k<4;k++)b(128+Math.sin(a)*(56+k*25)+i*3-4,166-Math.cos(a)*(56+k*25),7.5-k,14,a)}b(86,160,8,20,-.9);b(70,138,7,15,-.8)});printsM=[[.3,1.62,.1],[.95,1.75,-.12],[-.95,1.66,.2]].map(([x,y,r])=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(.36,.36),basic(0xa8bccb,{map:hp,transparent:true,opacity:0,depthWrite:false}));m.position.set(x,y,-2.52);m.rotation.z=r;scene.add(m);return m});
  plane=new THREE.Group();const gt=tx.glow=cv(64,64,c=>{const q=c.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.25,'#fff8');q.addColorStop(1,'#0000');c.fillStyle=q;c.fillRect(0,0,64,64)});for(const [x,c,s] of[[-1.6,0xfff2d0,4],[1.6,0xfff2d0,4],[5,0x40ff60,1.6],[-5,0xff4030,1.6]]){const q=new THREE.Sprite(new THREE.SpriteMaterial({map:gt,color:c,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));q.position.x=x;q.scale.set(s,s,1);plane.add(q)}plane.visible=false;scene.add(plane);
  /* light */
  scene.add(new THREE.HemisphereLight(0x6f8fb8,0x1a2028,.22));const L=(c,i,d,x,y,z)=>{const p=new THREE.PointLight(c,i,d,1.35);p.position.set(x,y,z);scene.add(p);return p};ceiling=L(0xffe3bd,.7,7,0,2.45,.4);heater=L(0xff7a2c,0,4.6,-1.4,.6,1.7);glow=L(0x8fd8b8,.3,3.2,0,1.25,-1.3);moon=L(0x86a8dc,.55,70,-14,20,-24);
  const cb=new THREE.Mesh(new THREE.BoxGeometry(.9,.05,.2),basic(0xffecd0));cb.position.set(0,2.58,.4);scene.add(cb);ceiling.userData.bulb=cb;
  flood=new THREE.SpotLight(0xe9f3ff,0,75,.95,.45,.55);flood.position.set(0,4.4,-3.1);flood.target.position.set(0,-1,-20);flood.castShadow=true;flood.shadow.mapSize.set(1024,1024);flood.shadow.camera.near=.5;flood.shadow.camera.far=60;flood.shadow.bias=-.002;scene.add(flood,flood.target);
  yard2(box,cyl,M,basic);monster();size();addEventListener('resize',size);
}
let torch,genL,guestM={};
function yard2(box,cyl,M,basic){
  // the rope, and the generator at the end of it
  for(let i=0;i<=7;i++){const [x,z]=ropeAt(.12+i*.88/7),p=cyl(M.steel,.035,1.1,x-.45,.5,z);if(i<7){const [a,b]=ropeAt(.12+(i+1)*.88/7),l=Math.hypot(a-x,b-z),r=cyl(M.yellow,.018,l,(x+a)/2-.45,.93,(z+b)/2);r.rotation.set(Math.PI/2,0,0);r.rotation.order='YXZ';r.rotation.y=Math.atan2(a-x,b-z)}}
  box(M.red,1.5,1.1,1,-8.9,.6,-13);box(M.dark,1.55,.12,1.05,-8.9,1.2,-13);cyl(M.steel,.07,1.2,-8.4,1.7,-13.2);box(M.dark,.5,.36,.04,-9.2,.75,-12.48);cyl(M.steel,.16,.06,-8.55,.7,-12.47).rotation.x=Math.PI/2;genL=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),basic(0x40ff60,{fog:false}));genL.position.set(-9.2,1.32,-12.6);scene.add(genL);
  torch=new THREE.SpotLight(0xfff4dc,0,17,.42,.6,1);scene.add(torch,torch.target);
  // a frosted window with somebody behind it
  const t=cv(160,168,(g,w,h)=>{g.fillStyle='#8fa9b8';g.fillRect(0,0,w,h);const q=g.createRadialGradient(80,78,14,80,84,58);q.addColorStop(0,'#141a20');q.addColorStop(.7,'#1b2329f0');q.addColorStop(1,'#1b232900');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#1b2329d0';g.beginPath();g.ellipse(80,176,66,50,0,0,7);g.fill();for(let i=0;i<900;i++){g.fillStyle=`rgba(225,240,250,${Math.random()*.35})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,1+Math.random()*2)}});
  for(const [n,s] of[['west',-1],['east',1]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(.42,.44),basic(0x8f9ba3,{map:t}));m.position.set(s*2.57,1.61,0);m.rotation.y=-s*Math.PI/2;m.visible=false;scene.add(m);guestM[n]=m}
}
function monster(){
  const coat=new THREE.MeshPhongMaterial({color:0xd9591c,map:tx.cloth,shininess:6,specular:0x221008,side:THREE.DoubleSide}),fur=new THREE.MeshPhongMaterial({color:0xb9b2a4,map:tx.cloth,shininess:2}),ice=new THREE.MeshPhongMaterial({color:0x7f9db0,shininess:90,specular:0x99b8c8}),dark=new THREE.MeshPhongMaterial({color:0x12161b,shininess:4,side:THREE.DoubleSide});thing=new THREE.Group();const j=thing.j={},lathe=(p,m,w=.06)=>{const g=new THREE.LatheGeometry(p.map(([r,y])=>new THREE.Vector2(r,y)),28),q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),a=Math.atan2(z,x),k=1+w*Math.sin(a*5+y*7)+w*.6*Math.sin(a*9-y*4);q.setXYZ(i,x*k,y,z*k*.78)}g.computeVertexNormals();const o=new THREE.Mesh(g,m);o.castShadow=true;return o};
  j.body=new THREE.Group();thing.add(j.body);j.body.add(lathe([[.3,.72],[.31,.8],[.27,1.05],[.285,1.3],[.26,1.45],[.17,1.55],[.09,1.62]],coat));const band=lathe([[.315,.74],[.315,.84]],fur,.03);j.body.add(band);
  const limb=(p,l,a,b,m)=>{const g=new THREE.Group(),c=new THREE.Mesh(new THREE.CylinderGeometry(a,b,l,10),m),s=new THREE.Mesh(new THREE.SphereGeometry(a*1.05,10,8),m);c.position.y=-l/2;c.castShadow=true;g.add(c,s);p.add(g);return g};
  for(const s of[-1,1]){const l=limb(thing,.8,.095,.07,dark);l.position.set(s*.13,.8,0);const a=limb(j.body,.52,.1,.085,coat);a.position.set(s*.3,1.45,0);a.rotation.z=s*.1;const f=limb(a,.5,.085,.075,coat);f.position.y=-.5;const cf=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.07,12),fur);cf.position.y=-.5;f.add(cf);const h=limb(f,.2,.034,.03,ice);h.position.y=-.5;for(let k=0;k<4;k++){const e=limb(h,.2,.016,.011,ice);e.position.y=-.18;e.rotation.set(.1,0,(k-1.5)*.15);const e2=limb(e,.24,.011,.003,ice);e2.position.y=-.2;e2.rotation.x=-.2}j[s]={a,f}}
  j.head=new THREE.Group();scene.add(j.head);const hood=new THREE.Mesh(new THREE.SphereGeometry(.3,24,16,0,Math.PI*2,0,Math.PI*.72),coat);hood.rotation.x=-Math.PI/2;hood.scale.set(1,1,1.2);hood.position.z=-.04;j.head.add(hood);const inn=new THREE.Mesh(new THREE.SphereGeometry(.27,18,12),dark);inn.scale.set(.92,1.12,.7);inn.position.z=-.12;j.head.add(inn);j.hood=[hood,inn];
  const rim=new THREE.Group();for(let i=0;i<150;i++){const a=i/150*Math.PI*2,c=new THREE.Mesh(new THREE.ConeGeometry(.034,.09+Math.random()*.07,5),fur);c.position.set(Math.cos(a)*(.255+Math.random()*.02),Math.sin(a)*(.305+Math.random()*.02),.1);c.rotation.set(1.0+Math.random()*.5-.25,Math.random()*.6-.3,a-Math.PI/2,'ZXY');rim.add(c)}j.head.add(rim);j.hood.push(rim);
  const g=new THREE.PlaneGeometry(1,1,28,28),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),q=1-(x/.43)**2-((y-.01)/.53)**2;p.setZ(i,q>0?.24*Math.sqrt(q):-.1)}g.computeVertexNormals();for(const k of['shut','open']){const m=new THREE.Mesh(g,new THREE.MeshPhongMaterial({map:tx[k],alphaTest:.45,side:THREE.DoubleSide,shininess:30,specular:0x1c2226,emissive:0xffffff,emissiveMap:tx[k],emissiveIntensity:.12}));m.scale.setScalar(.5);j.head.add(m);heads.push(m)}
  for(let i=0;i<2;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx.glow,color:0xcfeaff,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));j.head.add(s);glints.push(s)}scene.add(thing);
}
const EYE=[.17,.13];
const SPOTS={ridge:[5,-45],far:[-6.4,-24],yard:[2.6,-13.5],west:[-3.4,0],east:[3.4,0],window:[.02,-3.12],wave:[-.95,-1.15],out:[99,99]};
function place(p,cx,cy,cz){ // stand it somewhere, face turned to whoever is looking
  const j=thing.j,[x,z]=SPOTS[p]||[1.4,1.9],y=p==='ghost'?0:hill(x,z)-.1,door=p==='west'||p==='east',stoop=door?.12:0,s=p==='ridge'?1.5:1.12;thing.scale.setScalar(s);thing.position.set(x,y,z);const a=door?(p==='west'?Math.PI/2:-Math.PI/2):Math.atan2(cx-x,cz-z);thing.rotation.y=a;
  j.body.rotation.x=stoop;for(const q of[-1,1]){j[q].a.rotation.x=-stoop+Math.sin(time*.5+q)*.03-(p==='window'?.0:0);j[q].f.rotation.x=0}
  const hy=door?1.63:p==='window'?1.86:1.93*s,f=door?.5:(p==='window'||p==='wave'?.2:.1)*s;j.head.position.set(x+Math.sin(a)*f,y+hy,z+Math.cos(a)*f);let r=Math.atan2(cx-j.head.position.x,cz-j.head.position.z)-a;r=clamp(Math.atan2(Math.sin(r),Math.cos(r)),-1.3,1.3);if(p==='wave'){j[-1].a.rotation.set(-2.75,0,-.25+Math.sin(time*2.2)*.22);j[-1].f.rotation.x=-.25}else j[-1].a.rotation.z=-.1;j.head.rotation.set(clamp(Math.atan2(j.head.position.y-cy,Math.hypot(cx-j.head.position.x,cz-j.head.position.z)),-.5,.5),a+r,door||p==='window'?.16*Math.sin(time*.45):.1,'YXZ');j.head.scale.setScalar(s);
  const d=Math.hypot(cx-x,cz-z),g=clamp(.035+d*.009,.04,.42);heads[0].material.emissiveIntensity=door||p==='window'?.3:.12;glints.forEach((e,i)=>{e.position.set((i?1:-1)*EYE[0]*.5,EYE[1]*.5,.135);e.scale.set(g,g,1);e.material.opacity=clamp(.12+d*.035,.15,.85)});
}
function show(v){thing.visible=v;thing.j.head.visible=v}
const VIEW=[[2,3.6,-15,5,3.6,-45],[9.5,4.6,-4.5,-2,.4,-19],[-6.6,2.45,2.5,-3,1.05,-.1],[6.6,2.45,2.5,3,1.05,-.1],[2.25,2.42,-2.2,-.1,.75,1.1]];
let feedT=0;
function feed(dt){
  screen.material.uniforms.t.value=time%60;const on=(S.on.cams&&S.trip<=0||mode==='menu')&&mode!=='won';screen.material.uniforms.on.value=lerp(screen.material.uniforms.on.value,on?1:0,k_(14,dt));burst=Math.max(0,burst-dt);screen.material.uniforms.s.value=clamp(burst*1.5,0,1);
  if(!on||(feedT-=dt)>0)return;feedT=tier?.3:.11;const [x,y,z,a,b,c]=VIEW[cam],p=mode==='menu'?'yard':S.pos,vis=cam===0?p==='ridge':cam===1?p==='far'||p==='yard':cam===2?p==='west':cam===3?p==='east':ghost>0;feedCam.position.set(x,y,z);feedCam.lookAt(a,b,c);
  show(vis);if(vis)place(cam===4?'ghost':p,x,y,z);dummy.visible=cam===4;screen.visible=false;const f=flood.intensity,m=moon.intensity;if(cam<2)moon.intensity=1.5;glints.forEach(g=>g.material.opacity=.9);R3.setRenderTarget(rt);R3.render(scene,feedCam);R3.setRenderTarget(null);moon.intensity=m;screen.visible=true;dummy.visible=false;
}
function size(){const w=innerWidth,h=innerHeight;R3.setSize(w,h,false);eye.aspect=w/h;eye.fov=w<h?82:68;eye.updateProjectionMatrix()}
let slow=0,frames=0,tier=0,seen=0;
function pace(raw){if(document.hidden||++seen<4||raw>5){slow=frames=0;return}slow+=raw;frames++;if(slow<1.5||frames<4)return;const a=slow/frames;slow=frames=0;if(tier===0&&a>.036||tier===1&&a>.06){tier++;R3.setPixelRatio(tier===1?.8:.45);flood.castShadow=false;size()}}
const next=()=>tier>1&&mode!=='play'&&mode!=='eat'?setTimeout(()=>requestAnimationFrame(frame),300):requestAnimationFrame(frame);
let lastClock='';
function draw(dt){
  const on=S.on,tr=S.trip>0||blackout,live=mode==='play'||mode==='eat'||mode==='pause',fl=live?on.lights&&!tr:mode==='menu'?.35:0,h=S.t/T.hour;
  flood.intensity=lerp(flood.intensity,fl?1.7*(fl===true?1:fl)*(calm?1:.97+.03*Math.sin(time*21)):0,k_(16,dt));for(const m of floodM)m.material.color.setHex(flood.intensity>.2?0xffffff:0x20262a);
  const cl=tr?.02:lerp(.6,.98,S.cap/3)*(!calm&&S.cap<3&&Math.sin(time*3.1)*Math.sin(time*7.7)>.55?.6:1);ceiling.intensity=lerp(ceiling.intensity,cl,k_(18,dt));ceiling.userData.bulb.material.color.setRGB(ceiling.intensity*1.5,ceiling.intensity*1.35,ceiling.intensity*1.15);heater.intensity=lerp(heater.intensity,on.heat&&!tr?1.1:0,k_(1.6,dt));coil.children.forEach(c=>c.material.color.setRGB(.12+heater.intensity*.85,.07+heater.intensity*.35,.06+heater.intensity*.05));glow.intensity=lerp(glow.intensity,on.cams&&!tr?.42:0,k_(12,dt));
  for(const b of bolts)b.material.color.setHex(tr?0x1c1010:on.locks?0x4dff6a:0xff3a22);radioLed.material.color.setHex(S.call&&!on.radio?(Math.sin(time*12)>0?0xffa040:0x401208):on.radio?0x4dff6a:0x401208);lampM.visible=Math.sin(time*2.4)>.2;
  aurora.material.uniforms.t.value=time;const dawn=mode==='won'?1:clamp((h-7)*.55,0,.5);aurora.material.uniforms.d.value=lerp(aurora.material.uniforms.d.value,dawn,k_(.8,dt));frostM.material.opacity=clamp((17-S.temp)/20,.18,1);printsM.forEach((m,i)=>{m.material.opacity=lerp(m.material.opacity,clamp(prints*3-i,0,1)*.42,k_(1,dt))});
  {const a=snow.geometry.attributes.position,w=5+4*Math.sin(time*.23)*Math.sin(time*.11+1);for(let i=0;i<a.count;i++){let x=a.getX(i)+w*dt*(.7+(i%7)*.09),y=a.getY(i)-dt*(1+(i%5)*.25);if(x>17)x-=34;if(y<-.1)y+=9;a.setX(i,x);a.setY(i,y)}a.needsUpdate=true}
  for(const n of['west','east']){shake[n]=Math.max(0,shake[n]-dt*.75);const s=shake[n]>0?Math.sin(time*46)*shake[n]:0;doors[n].g.position.z=s*.006;doors[n].h.rotation.x=s*.5}
  if(S.plane>=T.land||mode==='won'&&nt===1){plane.visible=true;const u=mode==='won'?1:clamp((h-7.4)/.6,0,.9);plane.position.set(lerp(-30,-4,u),lerp(26,9,u),lerp(-85,-50,u))}else plane.visible=false;
  const c=S.clock();if(c!==lastClock){lastClock=c;const g=clockC.getContext('2d');g.fillStyle='#0a0605';g.fillRect(0,0,256,96);g.fillStyle='#ff4a26';g.font='700 78px "Chakra Petch",monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(c,128,52);clockT.needsUpdate=true}
  feed(dt);
  // your eyes
  if(mode==='menu'||mode==='won'){me.yaw=lerp(me.yaw,Math.sin(time*.12)*.1+(mode==='won'?.05:0),k_(2,dt));me.pitch=lerp(me.pitch,mode==='won'?.16:.05,k_(2,dt))}else if(mode==='play'){me.yaw=lerp(me.yaw,me.ty,k_(9,dt));me.pitch=lerp(me.pitch,me.tp,k_(9,dt))}
  let x=0,y=1.47,z=.35,yw=me.yaw,pt=me.pitch,rl=0,open=false;const cold=clamp((7-S.temp)/14,0,1);if(!calm&&cold&&mode==='play'){x+=(Math.random()-.5)*.006*cold;y+=(Math.random()-.5)*.008*cold}
  const w=S.walk;scene.fog.density=lerp(scene.fog.density,w?.085:.018,k_(5,dt));torch.intensity=w?1.5:0;genL.material.color.setHex(S.broken?(Math.sin(time*8)>0?0xff3018:0x300804):0x40ff60);for(const n in guestM){guestM[n].visible=!!S.guest&&mode!=='won'&&mode!=='menu';if(guestM[n].visible&&!calm)guestM[n].position.y=1.61+Math.sin(time*1.3+(n==='west'?0:2))*.006}
  if(w&&mode!=='menu'&&mode!=='won'){[x,z]=ropeAt(w.u);const [a,b]=ropeAt(Math.min(1,w.u+.05)),f=w.u>.95?Math.atan2(-(-8.9-x),-(-13-z)):Math.atan2(-(a-x),-(b-z));if(mode!=='eat')yw+=f;else yw=Math.atan2(-(SPOTS.out[0]-x),-(SPOTS.out[1]-z));y=1.6+hill(x,z)+(S.dir&&!calm?Math.sin(time*7)*.03:0);torch.position.set(x,y-.2,z);torch.target.position.set(x-Math.sin(yw)*6,y-.5+pt*5,z-Math.cos(yw)*6);const d=lerp(12,1.6,clamp(S.hunted/T.hunt,0,1));SPOTS.out=[x+d*.75,z+d*.55]}
  if(mode==='won'){x=2.6+Math.sin(time*.1)*.2;y=1.75;z=-7.4;yw=Math.PI-.02;pt=.03}const j=thing.j,p=mode==='menu'?'yard':mode==='won'?'wave':S.walk&&S.pos==='yard'?'out':S.pos,here=mode!=='eat'&&(SPOTS[p]!==undefined);show(here);if(here)place(p,x,y,z);frostM.visible=mode!=='won';
  if(mode==='eat'){open=true;const d=lerp(.42,.27,Math.min(1,eatT/.06));pt=0;thing.visible=false;j.head.visible=true;j.head.scale.setScalar(1);j.head.position.set(x-Math.sin(yw)*d,y-.01,z-Math.cos(yw)*d);j.head.rotation.set(0,yw,.07,'YXZ');glints.forEach(e=>e.material.opacity=0);if(!calm){rl=(Math.random()-.5)*.09;x+=(Math.random()-.5)*.012;y+=(Math.random()-.5)*.03}}
  j.hood.forEach(h=>h.visible=mode!=='eat');heads[0].visible=!open;heads[1].visible=open;heads[1].material.emissiveIntensity=.62;const fv=(innerWidth<innerHeight?82:68)+(mode==='eat'?16*Math.min(1,eatT/.12):0);if(eye.fov!==fv){eye.fov=fv;eye.updateProjectionMatrix()}eye.position.set(x,y,z);eye.rotation.set(pt,yw,rl);dummy.visible=false;
  $('frost').style.opacity=mode==='play'||mode==='pause'?cold:mode==='froze'?1:0;$('fear').style.opacity=mode==='play'?(tr?.75:WHERE[S.pos]?.35:.12):0;$('black').style.opacity=mode==='eat'?(eatT>.82?1:0):mode==='dead'?1:mode==='won'?clamp(1-outT/1.6,0,1):0;R3.render(scene,eye);
}

/* ---------- screens ---------- */
function nights(){ // pick a night you have reached
  $('nights').innerHTML='';['Night 1','Night 2: the generator','Night 3: two Jonases'].forEach((n,i)=>{const b=document.createElement('button');b.type='button';b.disabled=i+1>open_;b.textContent=i+1>open_?`Night ${i+1}: locked`:n;b.className=i+1===nt?'now':'';b.onclick=()=>{nt=i+1;mode='menu';nights();start()};$('nights').append(b)})}
function menu(h,t,b,k){$('nights').hidden=mode==='pause';nights();$('head').textContent=h;$('text').textContent=t;$('play').textContent=b;$('keys').hidden=!k;$('warn').hidden=!k;$('menu').hidden=false;$('hud').hidden=true}
function ui(){
  [...$('sys').children].forEach((b,i)=>{const s=SYS[i];b.className=(S.on[s]?'on':'')+(s==='radio'&&S.call&&!S.on.radio?' ring':'');b.setAttribute('aria-pressed',S.on[s])});const u=S.used();[...$('power').querySelectorAll('i')].forEach((e,i)=>{e.className=i>=S.cap?'gone':i<u?'on':''});cams();
  const out=!!S.walk,g=S.guest&&!S.guest.done;$('sys').hidden=$('cams').hidden=out||g;$('power').hidden=out||g;$('go').hidden=!(S.broken&&!out);$('walk').hidden=!out;$('ask').hidden=!g;if(g)asks();$('say').style.bottom=$('deck').offsetHeight+6+'px';
}
function asks(){for(const s of['west','east'])FACTS.forEach((f,q)=>{const b=$(`q-${s}${q}`),d=S.guest.asked[s+q];b.disabled=!!d||S.guest.busy>0;b.className=d?'used':'';b.textContent=d&&S.guest.busy<=1.3?answers[s+q]:f[0]})}
function door(s,k){speak(k,...WHERE[s],2.5);$('say').textContent=$('say').textContent.replace('At the door',s==='west'?'West door':'East door')}
function cams(){$('cams').style.visibility=S.on.cams?'visible':'hidden';[...$('cams').children].forEach((b,i)=>{b.className=i===cam?'on':''})}
function pick(i){if(mode!=='play'||!S.on.cams)return;cam=(i+5)%5;burst=.25;feedT=0;ghost=0;hit('static');cams()}
let hudC='',hudT='';
function hud(){const c=S.clock();if(c!==hudC)$('clock').textContent=hudC=c;const t=`${Math.round(S.temp)} °C`.replace('-','−');if(t!==hudT){$('temp').textContent=hudT=t;$('temp').className=S.temp<7?'cold':''}if(S.guest&&!S.guest.done){asks();$('plane').hidden=false;$('plane').textContent=`They’ll break in: ${Math.ceil(S.guest.left)} s`;return}if(S.walk){$('plane').hidden=false;$('plane').textContent=S.broken?(S.walk.u>.96?`Starting: ${Math.floor(S.fixed/T.fix*100)}%`:`Generator: ${Math.ceil((1-S.walk.u)*14)} m`):`Door: ${Math.ceil(S.walk.u*14)} m`;$('b-e').disabled=S.walk.u<.96||!S.broken;return}const p=S.night===1&&S.t>7*T.hour+8&&S.plane<T.land;$('plane').hidden=!p;if(p)$('plane').textContent=`Lights for the plane: ${Math.floor(S.plane/T.land*100)}%`}
function start(){
  audio();if(mode!=='pause'){S=NIGHT.make(Math.random,nt);held={};answers={};knockT=9;$('head').dataset.n=nt;cam=1;later=[];told=told.keep?{keep:1,cut:1}:{};burst=ghost=eatT=outT=prints=blackout=0;ghostT=60+Math.random()*25;$('say').textContent=$('hint').textContent='';me.ty=0;me.tp=-.02;quiet(1);if(nt===1&&!told.keep)hint('You have 3 power to share. Buttons or keys 1 to 5 switch things on and off.',9)}
  mode='play';$('menu').hidden=true;$('hud').hidden=false;$('play').blur();ui();
}
function pause(){if(mode!=='play')return;mode='pause';if(ac)ac.suspend();menu('Paused','The clock has stopped. So has the knocking.','Back to work',true)}
const DAWN={
  1:()=>['06:00','The plane comes down just long enough to throw out a drum of fuel. Then the weather closes in and it has to leave without you. Two more nights, Base says. Before the pilot is gone, he asks who that is, waving in your window.','Night 2'],
  2:()=>['06:00 again','The generator is still running. You go out to look at it in the daylight. There are your footprints, there and back, three times. Beside them, all the way, there are others.','Night 3'],
  3:()=>['Going home',`You open the ${S.guest?S.guest.jonas:'west'} door, and a man with no coat falls in out of the snow. His left hand is bandaged, and he’s brought your blue mug. By six you’re both on the sled. Neither of you looks back at the station, where somebody in an orange parka is waving in the window.`,'Work it again']};
const WHY={cold:['You froze','The room got too cold. It follows the heat, but you can’t live without it. Warm the room up while it’s far away, then switch the heat off for a while.'],silence:['Nobody is coming','You missed three check-ins, so Base turned the plane around. When the radio calls, switch it on and leave it on until they finish.'],lost:['The plane flew on','It passed over at six and never saw you. In the last hour, give it fourteen seconds of floodlights. They don’t have to be all at once.']};
function over(k){
  told.keep=1;held={};if(k==='caught'){mode='eat';eatT=0;slam('x_catch');return}
  if(k==='dawn'){mode='won';outT=0;quiet(1,.3);hit('win');best++;open_=Math.max(open_,Math.min(3,nt+1));try{localStorage.setItem('outpost-nights',best);localStorage.setItem('outpost-open',open_)}catch(e){}const was=nt;nt=Math.min(3,nt+1);menu(...DAWN[was](),false);return}
  mode='dead';quiet(.25,.3);menu(...WHY[k],'Try the night again',false);
}
function dead(){mode='dead';const w=S.t/T.hour;if(S.guest)return menu(S.guest.late?'You waited too long':'That wasn’t Jonas',S.guest.late?'It got tired of knocking. Ask each of them, and choose before the time runs out.':told.lie!==undefined?`It got one thing wrong: ${FACTS[told.lie][1]} Base told you ${FACTS[told.lie][2]}.`:'You never caught it lying. Ask both of them everything, and remember what Base told you on the radio.','Try the night again',false);if(S.walk)return menu('It found you on the rope','Look at the cameras before you go out. When it’s far away, you have time to get there and back. If it comes into the yard, turn round at once. Your work on the generator isn’t lost.','Try the night again',false);menu('It got in',`You lasted until ${S.clock()}. Listen for where it is: steps in the snow, then the handle on the left or the right, or scraping on the glass. Locks stop the doors. Only light stops it at the window.${w>5?' You were close.':''}`,'Try the night again',false)}

/* ---------- controls: the pointer moves your eyes, so the buttons are always in reach ---------- */
$('sys').innerHTML=SYS.map((s,i)=>`<button id="s-${s}" type="button">${NAMES[s]}<small>${touch?'':`key ${i+1} · `}${COST[s]} power</small></button>`).join('');SYS.forEach(s=>$('s-'+s).addEventListener('click',e=>{flip(s);e.currentTarget.blur()}));
$('cams').innerHTML=CAMS.map((c,i)=>`<button id="c-${i}" type="button">${c}</button>`).join('');CAMS.forEach((c,i)=>$('c-'+i).addEventListener('click',e=>{pick(i);e.currentTarget.blur()}));
$('go').addEventListener('click',e=>{if(mode==='play'){S.goOut();drain()}e.currentTarget.blur()});for(const k of['w','s','e']){const b=$('b-'+k);b.addEventListener('pointerdown',e=>{e.preventDefault();held[k]=1});for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>{held[k]=0})}
$('ask').innerHTML=['west','east'].map(s=>`<div><b>${s==='west'?'West':'East'} door</b>${FACTS.map((f,q)=>`<button type="button" id="q-${s}${q}">${f[0]}</button>`).join('')}<button type="button" class="let" id="let-${s}">Open the ${s} door</button></div>`).join('');for(const s of['west','east']){FACTS.forEach((f,q)=>$(`q-${s}${q}`).addEventListener('click',e=>{if(mode==='play'){S.ask(q,s);drain()}e.currentTarget.blur()}));$('let-'+s).addEventListener('click',e=>{if(mode==='play'){S.letIn(s);drain()}e.currentTarget.blur()})}
const view=$('view');let dragId=null,px=0,py=0,look=0;
function aim(x,y){const a=(x/innerWidth-.5)*2,s=Math.sign(a),m=clamp((Math.abs(a)-.12)/.88,0,1);me.ty=-s*Math.pow(m,1.25)*2.5;me.tp=clamp(-(y/innerHeight-.42)*.8,-.45,.4)}
addEventListener('pointermove',e=>{if(mode!=='play')return;if(e.pointerType==='mouse'){if(!e.target.closest||!e.target.closest('#deck'))aim(e.clientX,e.clientY)}else if(e.pointerId===dragId){me.ty=clamp(me.ty+(e.clientX-px)*.006,-2.7,2.7);me.tp=clamp(me.tp+(e.clientY-py)*.004,-.5,.45);px=e.clientX;py=e.clientY}});
view.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'){dragId=e.pointerId;px=e.clientX;py=e.clientY;view.setPointerCapture(e.pointerId)}});for(const t of['pointerup','pointercancel'])view.addEventListener(t,e=>{if(e.pointerId===dragId)dragId=null});
addEventListener('keydown',e=>{
  if(e.target.id==='play'&&(e.code==='Space'||e.code==='Enter'))return;if(e.code==='KeyM'&&!e.repeat)return void $('mute').click();
  const hk={KeyW:'w',ArrowUp:'w',KeyS:'s',ArrowDown:'s',KeyE:'e'}[e.code];if(mode==='play'&&S.walk&&hk){held[hk]=1;e.preventDefault();return}
  if(mode==='play'){if(e.repeat)return;if(e.code==='KeyG'&&S.broken&&!S.walk){S.goOut();return drain()}if(S.walk||S.guest)return e.code==='Escape'||e.code==='KeyP'?pause():undefined;const n=/^(?:Digit|Numpad)([1-5])$/.exec(e.code);if(n)return flip(SYS[n[1]-1]);if(e.code==='KeyA'||e.code==='ArrowLeft')pick(cam-1);if(e.code==='KeyD'||e.code==='ArrowRight')pick(cam+1);if(e.code==='Escape'||e.code==='KeyP')pause()}
  else if(e.code==='Enter'&&mode!=='eat'&&!$('play').disabled)start();
});
addEventListener('keyup',e=>{const hk={KeyW:'w',ArrowUp:'w',KeyS:'s',ArrowDown:'s',KeyE:'e'}[e.code];if(hk)held[hk]=0});addEventListener('blur',()=>{held={};pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
$('play').addEventListener('click',start);
$('mute').addEventListener('click',()=>{muted=!muted;if(ac){master.gain.setTargetAtTime(muted?0:.85,ac.currentTime,.02);loud.gain.value=muted?0:.96}$('mute').textContent=muted?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',muted);$('mute').blur()});
$('keys').innerHTML=[['1 Heat','keeps you alive, and draws it closer'],['2 Floodlights','double power. The only thing that moves it from the window'],['3 Cameras',touch?'show where it is':'show where it is. A and D change the view'],['4 Door locks','hold both doors until it gives up'],['5 Radio','answer Base every hour'],[touch?'Drag':'Mouse','look around']].map(k=>`<dt>${k[0]}</dt><dd>${k[1]}</dd>`).join('');

/* ---------- loop ---------- */
const DT=1/60;let prev=0,acc=0;
function frame(now){
  const raw=(now-prev)/1000||0,dt=Math.min(.05,raw);prev=now;if(mode!=='pause')time+=dt;
  if(mode==='play'){acc+=Math.min(.25,raw);while(acc>=DT&&mode==='play'){step(DT);acc-=DT}if(mode==='play')hud()}
  if(mode==='won')outT+=dt;if(mode==='eat'){eatT+=dt;$('hud').hidden=true;if(eatT>2.6)dead()}
  pace(raw);ambience(dt);draw(dt);next();
}
function boot(){
  const fail=e=>{console.error(e);$('text').textContent='This game needs 3D graphics, and this browser could not start them. Try a current version of Chrome, Edge, Firefox or Safari.';$('play').textContent='Cannot start'};if(!window.THREE)return fail('three.js did not load');
  for(const k of[...Object.keys(LINES),'x_catch','x_knock','x_handle','x_glass','x_plane','x_step0','x_step1','x_step2'])fetch(k+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(b=>{raw[k]=b;if(ac&&!buf[k])decode(k)}).catch(e=>console.warn(k,e));
  const files={shut:'face-shut.webp',open:'face-open.webp',wall:'wall.jpg'},n=Object.keys(files).length;let left=n;for(const k in files)new THREE.TextureLoader().load(files[k],t=>{tx[k]=t;$('play').textContent=`Loading ${n-(--left)} of ${n}`;if(left)return;try{build();$('play').disabled=false;$('play').textContent='Start the shift';nights();requestAnimationFrame(frame)}catch(e){fail(e)}},undefined,()=>fail(files[k]+' did not load'));
}
window.nine={get nt(){return nt},set nt(v){nt=v},set open_(v){open_=v;nights()},held:()=>held,hold(o){held=o},ropeAt,FACTS,told_:()=>told,me,buf,flip,pick,start,step,get S(){return S},get mode(){return mode},set mode(v){mode=v},get cam(){return cam},set cam(v){cam=v;feedT=0;cams()},get ghost(){return ghost},set ghost(v){ghost=v},get eatT(){return eatT}};
if(window.claude?.hot?.ready)window.claude.hot.ready(boot);else boot();
}
