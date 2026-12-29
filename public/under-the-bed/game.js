{
const $=i=>document.getElementById(i),H=HOUSE;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=u=>u*u*(3-2*u);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,touch=matchMedia('(pointer:coarse)').matches;

/* ---------- tuning ---------- */
const T={
  walk:2.5,run:4.5,sneak:1.25,wind:4.5,        // wind = seconds you can run before you are out of breath
  hear:{run:6.5,walk:2,sneak:.4,door:3.5,search:2.2},  // how far away it hears each thing, in metres
  prowl:1.35,hunt:2.1,chase:3.7,                 // its walking, searching and running speed
  sight:7,cone:.95,                            // how far and how wide (radians each side) it sees
  lose:2.6,                                    // seconds out of sight before it only knows where you were
  perItem:[.12,.1],                            // it gets this much faster for each door you try
  exitOdds:[0,0,.5,1],pry:8,                   // pry = seconds of forcing a lock, and he hears it. chance that the 1st, 2nd, 3rd, 4th door you try is the one
  unease:[11,20]                               // seconds between the things the house does to you
};
const MAPS=3; // how many of Sam's drawings are hidden in the drawers

/* ---------- state ---------- */
const me={x:10.5,z:2.9,yaw:Math.PI,pitch:0,vx:0,vz:0,eye:1.62,low:false,wind:1,puffed:0,step:0,light:true,hid:null,wait:null,search:null,look:0};
const it={x:1.2,z:1.4,hx:1,hz:0,state:'under',t:0,path:null,pi:0,tx:0,tz:0,re:0,aware:0,seen:99,lx:0,lz:0,step:0,walk:0,crawl:1,stall:0,visits:0,calmT:0,hum:4,breath:2,saw:0};
const sam={x:10.5,z:5.3,yaw:0,path:null,pi:0,gone:false,step:0,car:false};
const keys={},stick={x:0,y:0};
let mode='menu',act='ask',time=0,tried=[],exit=null,map=false,force=null,later=[],fake=null,blind=0,wface=null,nextFx=12,lastFx='',told={},eatT=0,lookT=0,seenStory=false,runT=0,sayT=0,lampsOn=1,rage=false;
try{seenStory=localStorage.getItem('underbed-seen')==='1'}catch(e){}

function say(t,s=4){$('say').textContent=t;sayT=s}
const after=(t,f)=>later.push({t,f});
// a line of dialogue: the recording, placed where the speaker is, and its subtitle
const LINES={
  s_wake:['Sam: “Hey… are you awake? There’s something under my bed.”',4],s_check:['Sam: “Can you check? Please? It was scratching.”',3.5],s_there:['Sam: “It’s under there.”',2.5],s_back:['Sam: “Did you look… all the way in the back?”',3],
  s_hand:['Sam: “Don’t let go of my hand. Please.”',2.6],s_notme:['Sam: “That wasn’t me.”',2],s_me:['Sam: “It’s me. Is it gone?”',2.4],s_stay:['Sam: “Okay. I’ll count to a hundred.”',2.6],s_home:['Sam: “I want to go home.”',2],s_close:['Sam: “I can hear it.”',1.8],s_moved:['Sam, somewhere else: “I moved. I’m in here now.”',3],s_better:['Sam: “Okay. I’m okay.”',2],b_hush:['You: “Shh. Shh. I’ve got you.”',2.4],b_stay:['You: “Stay in here. Don’t come out for anyone but me.”',2.8],b_getsam:['You: “It’s open. I have to get Sam.”',2.4],b_who:['You: “Sam is right here. So who is that?”',2.8],m_me:['“It’s me. Is it gone?”',3],
  s_run:['Sam: “RUN!”',1.8],s_car:['Sam, outside: “I got out the window! I’m by the car! Get out of the house!”',4],s_hurry:['Sam: “Come on! Hurry! Hurry!”',2.5],
  b_again:['You: “Again? Okay, buddy. Let’s go look.”',2.6],b_deal:['You: “Okay. I’ll look, and then you go back to sleep. Deal?”',3],b_see:['You: “See? There’s nothing there.”',1.9],b_cut:['You: “Sam, there’s noth—”',.8],
  b_locked:['You: “Locked. There has to be another way out.”',2.8],b_stuck:['You: “No. No, no. It won’t open.”',2.4],b_come:['You: “Come on. Come on, open!”',1.6],b_open:['You: “It’s open!”',1.6],b_sam:['You: “Sam?”',1.5],b_wait:['You: “Wait. Sam is outside.”',2.4],b_map:['You: “Sam drew this. He knew.”',2.4],b_what:['You: “What was that?”',1.8],
  m_here:['“I’m in here.”',2.8],m_check:['“Did you check?”',2.6],m_leave:['“Why did you leave me?”',3],m_dark:['“It’s dark. Come find me.”',3.4],m_see:['“I can see you.”',2.8],m_awake:['“Are you awake?”',2.6],m_play:['“I’m not in the car.”',3],m_bed:['“There’s something under my bed.”',3.4],
  w_behind:['',0],w_mine:['“This is my spot.”',2],w_found:['',0]
};
function speak(k,x,z,v=1){const l=LINES[k];if(l[0])say(l[0],l[1]);if(ac)play(k,x===undefined?null:at(x,z,1.1),v)}
function deal(){
  for(const f of H.finds){f.item=null;f.done=0;f.slide=0}
  const used=[];for(const f of H.finds.filter(f=>f.room!=='sam').sort(()=>Math.random()-.5))if(used.length<MAPS&&!used.includes(f.room)){f.item='map';used.push(f.room)}
}
function reset(story){
  deal();tried=[];exit=null;map=false;force=null;later=[];fake=null;blind=0;wface=null;nextFx=16;lastFx='';told={};rage=false;eatT=0;runT=0;quiet(1);swapPictures(false);
  for(const d of H.doors){const o=d.kind==='exit'?0:story?(d===samDoor||d===myDoor?1:0):(d===samDoor||Math.random()<.45?1:0);d.open=d.want=o;d.work=0;d.said=0;d.unl=0}
  Object.assign(me,{vx:0,vz:0,pitch:0,low:false,wind:1,puffed:0,light:true,hid:null,search:null});
  Object.assign(it,{x:1.2,z:1.4,hx:1,hz:0,state:'under',t:0,path:null,aware:0,seen:99,step:0,walk:0,crawl:1,stall:0,visits:0,calmT:0,hum:4,breath:2,saw:0,wait:0,hold:2,see:0,re:0});
  Object.assign(sam,{x:10.5,z:5.35,yaw:0,path:null,gone:!story,car:false,at:null,hand:false,fake:false,cry:0});
  if(story){act='ask';lampsOn=1;Object.assign(me,{x:10.5,z:2.5,yaw:Math.PI});after(1.1,()=>speak('s_wake',sam.x,sam.z,1.5))}
  else begin();
}
const samDoor=H.doors.find(d=>d.x===3.9),myDoor=H.doors.find(d=>d.x===10.5&&d.z===4.5);
function begin(){
  act='play';lampsOn=0;samReset();took=wrongSam=false;Object.assign(sam,{x:4.2,z:3.5});tip('');Object.assign(me,{x:3.75,z:3.2,yaw:Math.PI,pitch:0,low:false,light:true});it.state='emerge';it.t=0;it.x=1.35;it.z=1.75;
  quiet(1);after(.15,()=>speak('s_run',3,3.4,1.5));after(2.2,()=>speak('s_hand',sam.x,sam.z,1.5));after(5.2,()=>tip(touch?'Sam comes with you. “Hand” holds his hand or lets go. Look at a hiding place and tap it to hide him there.':'Sam comes with you. Q holds his hand or lets go. Look at a hiding place and press Q to hide him there.',13));
}

/* ---------- Sam: he comes with you, and he is only six ---------- */
const MOOD=[[.25,'calm'],[.5,'nervous'],[.75,'scared'],[1,'about to cry']];
let hushT=0,callT=0;
const near=(d=1.6)=>!sam.at&&Math.hypot(sam.x-me.x,sam.z-me.z)<d;
function samReset(){Object.assign(sam,{fear:.35,hand:true,at:null,cry:0,cryT:0,fake:false,alone:0,asked:false,re:0,move:0,path:null,gone:false,car:false,said:0});hushT=0}
function samStep(dt){
  const d=Math.hypot(sam.x-me.x,sam.z-me.z),m=Math.hypot((sam.at?sam.at.x:sam.x)-it.x,(sam.at?sam.at.z:sam.z)-it.z),chase=it.state==='chase';
  const hush=(keys.KeyR||keys.Hush)&&(near(1.8)||me.hid&&sam.at===me.hid)&&!force&&!me.search;hushT=hush?hushT+dt:0;
  // what scares him, and what helps
  let k=sam.at&&!me.hid?.008:.013;if(!me.light&&!me.hid)k+=.02;if(m<6)k+=.035*(1-m/6)+.01;if(chase)k+=.05;if(sam.hand&&!sam.at)k-=m<3.5?.03:.055;if(hush)k-=.24;if(rage)k=-.1;
  sam.fear=clamp(sam.fear+k*dt,0,1);
  if(sam.fear>=1&&!sam.cry&&!sam.fake){sam.cry=1;sam.cryT=0;if(!told.cry){told.cry=1;tip(touch?'Sam is crying, and it can hear him. Hold “Hush” to calm him down.':'Sam is crying, and it can hear him. Hold R to calm him down.',9)}}
  if(sam.cry){if(sam.fear<.55){sam.cry=0;if(sayT<=0)speak('s_better',sam.x,sam.z,1.4)}else if(!hush&&(sam.cryT-=dt)<0){sam.cryT=4;play('x_cry',ac?at(sam.x,sam.z,.9):null,2.2);noise(16,sam.x,sam.z)}}
  if(hush&&hushT>.05&&hushT-dt<=.05&&sayT<=0&&sam.fear>.5)speak('b_hush');
  // it gets to him, or finds you both by the crying
  if(sam.cry&&!hush&&m<1.7&&it.state!=='emerge'){if(sam.at&&!me.hid||me.hid){took=!me.hid;return caught()}}
  if(sam.at){
    if(!me.hid){sam.alone+=dt;
      if(!sam.fake&&!sam.moved&&sam.alone>22&&d>4&&!told.swap&&it.state==='prowl'&&Math.random()<dt*.05){ // he moved. something else is in there now
        const o=H.spots.filter(s=>s!==sam.at&&s.room!==sam.at.room&&Math.hypot(s.x-me.x,s.z-me.z)>3).sort((a,b)=>Math.hypot(a.x-sam.at.x,a.z-sam.at.z)-Math.hypot(b.x-sam.at.x,b.z-sam.at.z));if(o.length){told.swap=1;sam.fake=true;sam.old=sam.at;sam.real=o[0]}}
      if((callT-=dt)<0){callT=16+Math.random()*8;if(sam.fake&&told.met&&!me.search)speak('s_moved',sam.real.x,sam.real.z,2.6);else if(!sam.fake&&sam.alone>10&&d<6)speak('s_close',sam.x,sam.z,1.5)}}
    return;
  }
  // walk with him
  const fx=-Math.sin(me.yaw),fz=-Math.cos(me.yaw);let tx=me.x-fx*.7,tz=me.z-fz*.7;if(sam.hand){const x=me.x-fz*.46+fx*.72,z=me.z+fx*.46+fz*.72;if(H.clear(me.x,me.z,x,z)){tx=x;tz=z}else{tx=me.x-fx*.45;tz=me.z-fz*.45}}
  const q=Math.hypot(tx-sam.x,tz-sam.z),sp=rage?5.4:sam.hand?4.6:2.3+(chase?.9:0);sam.move=0;
  if(q>(sam.hand?.08:.45)&&!(me.hid)){const ox=sam.x,oz=sam.z;if(H.clear(sam.x,sam.z,tx,tz)&&q<5){const s=Math.min(q,sp*dt);sam.x+=(tx-sam.x)/q*s;sam.z+=(tz-sam.z)/q*s;sam.path=null}else{if((sam.re-=dt)<0||!sam.path){sam.re=.45;go(sam,tx,tz)}if(sam.path)walkTo(sam,sp,dt)}
    const mv=Math.hypot(sam.x-ox,sam.z-oz);if(mv>1e-4){sam.move=1;sam.step+=mv;const a=Math.atan2(sam.x-ox,sam.z-oz);let e=a-sam.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));sam.yaw+=e*Math.min(1,dt*9)}
    for(const o of H.doors)if(o.kind!=='exit'&&!o.want&&Math.hypot(o.x-sam.x,o.z-sam.z)<.6)o.want=1}
  if(sam.hand&&d>2.6){sam.hand=false;hit('cloth')}
  if(it.state!=='emerge'&&m<.75&&!me.hid&&chase){took=true;return caught()}
  if(!told.home&&sam.fear>.72&&sayT<=0){told.home=1;speak('s_home',sam.x,sam.z,1.5)}
}
let took=false;
function hand(){ // take his hand, let go, or tell him to hide
  if(mode!=='play'||act!=='play'||rage||me.hid)return;const g=target();
  if(g&&(g.t==='hide')&&near(2.6)&&!force){sam.at=g.h;sam.x=g.h.x;sam.z=g.h.z;sam.hand=false;sam.alone=0;sam.moved=0;callT=14;hit('cloth');speak('b_stay');after(2.9,()=>{if(sam.at&&!sam.fake)speak('s_stay',sam.x,sam.z,1.4)});return}
  if(g&&g.t==='sam'){ // ask first
    if(sam.fake&&g.h===sam.old){told.met=1;callT=5;speak('m_me',g.h.x,g.h.z,2)}else speak('s_me',g.h.x,g.h.z,1.6);return}
  if(near(1.9)){sam.hand=!sam.hand;hit('cloth');if(sam.hand)force=null}
}
function fetch_(h){
  if(sam.fake&&h===sam.old){me.yaw=Math.atan2(-(h.x-me.x),-(h.z-me.z));took=false;wrongSam=true;return caught()}
  Object.assign(sam,{at:null,x:h.ex,z:h.ez,hand:true,alone:0,cry:0,fake:false,moved:1});if(H.clear(me.x,me.z,h.ex,h.ez)&&Math.hypot(me.x-h.ex,me.z-h.ez)<.4){sam.x=me.x+.3;sam.z=me.z}sam.fear=Math.min(sam.fear,.6);hit('cloth');
}
let wrongSam=false,tipT=0;function tip(s,t=9){$('tip').textContent=s;$('tip').hidden=!s;tipT=t}
const samHere=h=>sam.at===h&&!(sam.fake&&h!==sam.old)||sam.fake&&h===sam.real;

/* ---------- movement ---------- */
function collide(o,r){
  for(let k=0;k<2;k++){
    for(const s of H.solids)out(o,r,s.x0,s.x1,s.z0,s.z1);
    for(const d of H.doors)if(d.open<.6)d.ax==='h'?out(o,r,d.x-.5,d.x+.5,d.z-.05,d.z+.05):out(o,r,d.x-.05,d.x+.05,d.z-.5,d.z+.5);
  }
  o.x=clamp(o.x,-4.5,22.5);o.z=clamp(o.z,.3,H.YARD-1);
}
function out(o,r,x0,x1,z0,z1){
  const px=clamp(o.x,x0,x1),pz=clamp(o.z,z0,z1),dx=o.x-px,dz=o.z-pz,d=dx*dx+dz*dz;
  if(d>=r*r)return;
  if(d>1e-8){const q=Math.sqrt(d);o.x=px+dx/q*r;o.z=pz+dz/q*r}
  else{const a=o.x-x0,b=x1-o.x,c=o.z-z0,e=z1-o.z,m=Math.min(a,b,c,e);if(m===a)o.x=x0-r;else if(m===b)o.x=x1+r;else if(m===c)o.z=z0-r;else o.z=z1+r}
}
function walkTo(o,sp,dt){ // follow o.path, cutting corners where the floor is clear. returns true on arrival
  if(!o.path||o.pi>=o.path.length)return true;
  while(o.pi<o.path.length-1){const n=o.path[Math.min(o.pi+1,o.path.length-1)];if(H.clear(o.x,o.z,n[0],n[1])||Math.hypot(o.path[o.pi][0]-o.x,o.path[o.pi][1]-o.z)<.12)o.pi++;else break}
  const n=o.path[o.pi],dx=n[0]-o.x,dz=n[1]-o.z,d=Math.hypot(dx,dz),s=sp*dt;
  if(d<=Math.max(s,.05)){o.x=n[0];o.z=n[1];return ++o.pi>=o.path.length}
  o.x+=dx/d*s;o.z+=dz/d*s;o.dx=dx/d;o.dz=dz/d;return false;
}
const go=(o,x,z)=>{o.path=H.path(o.x,o.z,x,z);o.pi=0;return o.path};
function noise(r,x=me.x,z=me.z){
  if(act!=='play'||runT<14||it.state==='emerge'||it.state==='chase'||it.state==='drag')return;
  const d=Math.hypot(x-it.x,z-it.z);if(d>r)return;
  const j=clamp(d*.18,0,1.4),a=Math.random()*6.3;
  if(it.state!=='hunt')hit('notice');
  it.state='hunt';it.t=0;it.visits=2;go(it,x+Math.cos(a)*j,z+Math.sin(a)*j);
}

/* ---------- the thing ---------- */
function brain(dt){
  if(act!=='play'){return}
  const P=it,dist=Math.hypot(me.x-P.x,me.z-P.z),up=tried.length;
  P.t+=dt;P.calmT+=dt;P.seen+=dt;
  if(P.state==='emerge'){
    const u=clamp(P.t/5.2,0,1);P.x=lerp(1.35,2.5,ease(clamp(u*1.6,0,1)));P.z=lerp(1.75,2.95,ease(clamp(u*1.4,0,1)));P.hx=.8;P.hz=.6;P.walk+=dt*(u<.7?.9:.1);P.crawl=1-ease(clamp((u-.62)/.38,0,1));
    if(u>=1){P.state='prowl';P.path=null;P.crawl=0;P.calmT=0;P.wait=-6}
    return;
  }
  // senses
  let see=0;
  if(!me.hid){
    const dx=me.x-P.x,dz=me.z-P.z,a=Math.abs(Math.atan2(P.hx*dz-P.hz*dx,P.hx*dx+P.hz*dz)),reach=(rage?20:T.sight)*(me.light?1:.6)*(me.low?.75:1);
    if((dist<reach&&(a<T.cone||P.state==='chase'&&a<2)||dist<1.3)&&H.sees(P.x,P.z,me.x,me.z,me.low))see=1;
    if(see){P.aware+=dt*(dist<2.5?4:lerp(2,.5,dist/reach))*(me.low?.6:1);P.lx=me.x;P.lz=me.z;if(P.state==='chase')P.seen=0}
  }
  if(!see)P.aware=Math.max(0,P.aware-dt*.45);
  P.see=see;
  if((P.aware>=1||rage)&&P.state!=='chase'&&P.state!=='drag'&&!me.hid){P.state='chase';P.seen=0;P.re=0;P.stall=rage?.8:1.15;hit('spot');}
  let sp=0;
  if(P.stall>0){P.stall-=dt;if(P.state==='chase'){turn(me.x-P.x,me.z-P.z,dt*8)}moveNone();return}
  if(P.state==='chase'){
    sp=T.chase+up*T.perItem[1]+(rage?.25:0);P.aware=1;
    P.re-=dt;
    if(P.re<=0){P.re=.22;if(P.seen<T.lose||rage){P.lx=me.x;P.lz=me.z}if(!me.hid||P.saw)go(P,me.hid?me.hid.ex:P.lx,me.hid?me.hid.ez:P.lz)}
    if(me.hid&&P.saw){if(Math.hypot(P.x-me.hid.ex,P.z-me.hid.ez)<.5)return caught()}
    else if((P.seen>=T.lose||me.hid)&&(walkable(P)||P.seen>T.lose+5)){P.state='hunt';P.visits=3;P.t=0;P.aware=.3;P.calmT=0;P.path=null;hit('lost')}
  }else if(P.state==='hunt'){
    sp=T.hunt+up*T.perItem[0];
    if(walkable(P)){P.wait=(P.wait||0)+dt;sp=0;look(dt);
      if(P.wait>1.5){P.wait=0;if(P.visits-->0){const near=H.spots.concat(H.finds.map(f=>({ex:f.x+f.nx*.5,ez:f.z+f.nz*.5}))).filter(s=>Math.hypot(s.ex-P.x,s.ez-P.z)<5).sort(()=>Math.random()-.5)[0];if(near)go(P,near.ex,near.ez)}else{P.state='prowl';P.path=null}}}
  }else{
    sp=T.prowl+up*T.perItem[0];
    if(walkable(P)){sp=0;look(dt);P.wait=(P.wait||0)+dt;if(P.wait>(P.hold||2)){P.wait=0;P.hold=1+Math.random()*2.6;prowlTo()}}
  }
  // doors in the way
  if(sp>0){
    for(const d of H.doors)if(d.want<1&&d.kind!=='exit'&&Math.hypot(d.x-P.x,d.z-P.z)<.85&&P.path&&P.path.slice(P.pi,P.pi+8).some(n=>Math.hypot(n[0]-d.x,n[1]-d.z)<.4)){d.want=1;P.stall=P.state==='chase'?.75:1.1;hit(P.state==='chase'?'bash':'creak',d);return moveNone()}
    const ox=P.x,oz=P.z;walkTo(P,sp,dt);const m=Math.hypot(P.x-ox,P.z-oz);if(m>1e-5)turn((P.x-ox)/m,(P.z-oz)/m,dt*(P.state==='chase'?11:5));
    P.walk+=m;P.step+=m;const L=P.state==='chase'?1.15:.78;if(P.step>L){P.step=0;hit('stomp',P.state==='chase'?1.5:1)}
  }
  P.crawl=lerp(P.crawl,0,1-Math.exp(-4*dt));
  if(!me.hid&&dist<.82&&(see||P.state==='chase'))caught();
}
const moveNone=()=>{};
const walkable=o=>!o.path||o.pi>=o.path.length;
function turn(x,z,k){const n=Math.hypot(x,z)||1,a=Math.atan2(it.hx,it.hz);let d=Math.atan2(x/n,z/n)-a;d=Math.atan2(Math.sin(d),Math.cos(d));const b=a+d*Math.min(1,k);it.hx=Math.sin(b);it.hz=Math.cos(b)}
function look(dt){const a=Math.sin(time*1.1)*1.3*dt,s=Math.sin(a),c=Math.cos(a),x=it.hx;it.hx=x*c+it.hz*s;it.hz=it.hz*c-x*s}
function prowlTo(name){
  let k=name;const early=runT<40,mine=H.roomAt(me.x,me.z),here=H.roomAt(it.x,it.z),all=Object.keys(H.rooms).filter(r=>r!==here);
  if(!k){const c=r=>{const q=H.rooms[r].r;return[(q[0]+q[2])/2,(q[1]+q[3])/2]};
    if(Math.random()<.34&&it.calmT>20){all.sort((a,b)=>Math.hypot(c(a)[0]-me.x,c(a)[1]-me.z)-Math.hypot(c(b)[0]-me.x,c(b)[1]-me.z));k=all[(it.calmT>40?0:1)+(Math.random()*2|0)]||all[0]}
    else{const o=all.filter(r=>r!==mine);if(early)o.sort((a,b)=>Math.hypot(c(b)[0]-me.x,c(b)[1]-me.z)-Math.hypot(c(a)[0]-me.x,c(a)[1]-me.z)).splice(4);k=o[Math.random()*o.length|0]||all[0]}}
  const r=H.rooms[k].r;for(let i=0;i<12;i++){const x=lerp(r[0]+.6,r[2]-.6,Math.random()),z=lerp(r[1]+.6,r[3]-.6,Math.random());if(H.clear(x,z,x+.01,z)){if(go(it,x,z))return}}
}
function caught(){if(mode!=='play')return;tip('');mode='eat';eatT=0;me.hid=null;force=null;slam('x_catch')}

/* ---------- things you can use ---------- */
function target(){
  if(me.hid)return{t:'exit',s:'Climb out'};
  if(me.search||force)return null;
  const fx=-Math.sin(me.yaw)*Math.cos(me.pitch),fy=Math.sin(me.pitch),fz=-Math.cos(me.yaw)*Math.cos(me.pitch),room=H.roomAt(me.x,me.z);let best=null,bs=.8;
  const test=(x,y,z,far,make,ease=0)=>{const dx=x-me.x,dy=y-me.eye,dz=z-me.z,h=Math.hypot(dx,dz);if(h>far)return;const d=Math.hypot(dx,dy,dz)||1,k=(dx*fx+dy*fy+dz*fz)/d+ease+(h<.6?.15:0);if(k>bs){bs=k;best=make()}};
  if(act==='ask')test(sam.x,1,sam.z,3.4,()=>({t:'talk',s:'Talk to Sam'}),.1);
  if(act==='bed'||act==='follow'){test(1.6,.4,1.6,2,()=>({t:'look',s:'Look under the bed'}),.12)}
  if(act==='play')for(const f of H.finds)if(!f.done&&f.room===room)test(f.x,f.y,f.z,1.35,()=>({t:'find',f,s:'Search the '+f.name}),.06);
  if(act==='play')for(const s of H.spots)if(s.room===room)test(s.x,s.type==='bed'?.35:1.2,s.z,1.6,()=>samHere(s)?({t:'sam',h:s,s:'Take Sam’s hand'}):({t:'hide',h:s,s:'Hide '+s.name}));
  for(const d of H.doors)test(d.x,1.1,d.z,1.5,()=>({t:'door',d,s:d.kind==='exit'?(d.want||tried.includes(d)||rage?'':d.unl?(near(4)?'Run for the car':'Get Sam first'):(d.work>.3?`Keep forcing the ${d.name}`:`Force the ${d.name}`)):d.want?'Close the door':'Open the door'}),-.03);
  return best&&best.s?best:null;
}
function use(){
  if(mode!=='play'||act==='look')return;const g=target();if(!g)return;
  if(g.t==='talk'){act='follow';speak('b_again');after(2.4,()=>speak('s_check',sam.x,sam.z,1.5));go(sam,4.35,3.7)}
  else if(g.t==='look'){act='look';lookT=0;me.light=true;later=[];cues={}}
  else if(g.t==='door'){const d=g.d;
    if(d.kind==='exit'){if(act!=='play')return say('It’s the middle of the night, and Sam is waiting.',3);if(d.unl){if(near(4))flee(d);return}sam.hand=false;force={d,t:0,x:me.x,z:me.z};return}
    if(d.want&&Math.hypot(d.x-me.x,d.z-me.z)<.42)return;
    d.want=d.want?0:1;hit('creak',d);noise(me.low?1.5:T.hear.door,d.x,d.z)}
  else if(g.t==='find'){me.search={f:g.f,t:0,x:me.x,z:me.z};hit('drawer')}
  else if(g.t==='sam')fetch_(g.h);
  else if(g.t==='hide'){const s=g.h;it.saw=it.state==='chase'&&it.seen<1.1&&Math.hypot(it.x-me.x,it.z-me.z)<7;me.hid=s;me.x=s.x;me.z=s.z;me.yaw=s.yaw;me.pitch=0;me.vx=me.vz=0;me.light=false;hit('cloth');if(near(3.4)){sam.at=s;sam.x=s.x;sam.z=s.z;sam.hand=false;sam.with=1}else sam.with=0}
  else if(g.t==='exit'){const s=me.hid;me.hid=null;me.x=s.ex;me.z=s.ez;hit('cloth');noise(1.6);if(sam.at===s&&sam.with&&!sam.fake)Object.assign(sam,{at:null,x:s.ex,z:s.ez,hand:true,with:0})}
}
function flee(d){exit=d;d.want=1;rage=true;me.wind=1;me.puffed=0;fake=null;wface=null;blind=0;later=[];sam.hand=true;hit('unlock');speak('b_open');after(1.5,()=>speak('s_hurry',sam.x,sam.z,2.4))}

/* ---------- one fixed step ---------- */
function step(dt){
  time+=dt;runT+=dt;
  for(const d of H.doors)d.open=d.want>d.open?Math.min(1,d.open+dt*(d.kind==='exit'?4:2.4)):Math.max(0,d.open-dt*2.4);
  for(const f of H.finds)f.slide=lerp(f.slide,f.done||(me.search&&me.search.f===f)?1:0,1-Math.exp(-7*dt));
  if(act==='look'){lookT+=dt;if(lookT>FACE+1.9){try{localStorage.setItem('underbed-seen','1')}catch(e){}seenStory=true;begin()}return}
  // player
  let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-stick.y,r=(keys.KeyD?1:0)-(keys.KeyA?1:0)+stick.x;const n=Math.max(1,Math.hypot(f,r));f/=n;r/=n;
  if(act==='play'&&hushT>.05){f*=.25;r*=.25}const moving=Math.hypot(f,r)>.15;let run=(keys.ShiftLeft||keys.ShiftRight)&&moving&&!me.low&&!me.puffed;
  me.low=!!(keys.KeyC||keys.ControlLeft);if(me.low)run=false;
  me.wind=clamp(me.wind+(run?-dt/T.wind:dt/(moving?9:6)),0,1);if(me.wind<=0&&!me.puffed){me.puffed=1;hit('pant')}if(me.puffed&&me.wind>.4)me.puffed=0;
  me.eye=lerp(me.eye,me.hid?me.hid.y:me.low?.85:1.62,1-Math.exp(-10*dt));
  if(!me.hid){
    const sp=(run?T.run:me.low?T.sneak:T.walk)*(act==='play'&&sam.hand&&!rage?.93:1),s=Math.sin(me.yaw),c=Math.cos(me.yaw),k=1-Math.exp(-12*dt),ox=me.x,oz=me.z;
    me.vx=lerp(me.vx,(-s*f+c*r)*sp,k);me.vz=lerp(me.vz,(-c*f-s*r)*sp,k);me.x+=me.vx*dt;me.z+=me.vz*dt;collide(me,.24);
    const m=Math.hypot(me.x-ox,me.z-oz);me.step+=m;
    if(me.step>(run?1.5:me.low?.8:1.15)){me.step=0;hit('step',run?1:me.low?.18:.5);noise(run?T.hear.run:me.low?T.hear.sneak:T.hear.walk)}
  }
  // forcing a lock is slow and loud, but the work you have done on it is not lost if you have to run
  if(force){const q=force,d=q.d;q.t+=dt;d.work=(d.work||0)+dt;
    if(Math.hypot(me.x-q.x,me.z-q.z)>.45||me.hid)force=null;
    else if(d.work>=T.pry){force=null;const ok=exit?exit===d:Math.random()<T.exitOdds[tried.length];
      if(ok){exit=d;if(near(4))flee(d);else{d.unl=1;hit('unlock');speak('b_getsam');noise(14,d.x,d.z)}}
      else{tried.push(d);hit('rattle',d);noise(14,d.x,d.z);speak(tried.length===1?'b_locked':'b_stuck');nextFx=Math.max(nextFx,5)}}
    else if((q.n=(q.n||0)-dt)<0){q.n=1.15;hit('rattle',d);if(q.t>1)noise(9,d.x,d.z);if(d.work>5&&!d.said){d.said=1;speak('b_come')}}}
  if(me.search){const q=me.search;q.t+=dt;if(Math.hypot(me.x-q.x,me.z-q.z)>.45)me.search=null;
    else if(q.t>1.25){me.search=null;q.f.done=1;noise(T.hear.search);
      if(q.f.item&&!rage){map=true;const left=H.exits.filter(d=>!tried.includes(d));exit=exit||left[Math.random()*left.length|0];for(const f of H.finds)f.item=null;hit('found');speak('b_map');after(2.6,()=>say(`It shows a stick man by the ${exit.name}, and a yellow sun outside.`,5))}else{hit('empty');say('Nothing.',1.4)}}}
  if(tipT>0&&(tipT-=dt)<=0)tip('');
  // Sam
  if(act==='play')samStep(dt);
  else if(!sam.gone){
    if(act==='follow'){const ox=sam.x,oz=sam.z,far=Math.hypot(me.x-sam.x,me.z-sam.z)>4.5&&sam.pi>12;if(!far&&walkTo(sam,2.1,dt)){act='bed';later=[];speak('s_there',sam.x,sam.z,1.5)}const dx=sam.x-ox,dz=sam.z-oz;if(Math.hypot(dx,dz)>1e-4){sam.yaw=Math.atan2(dx,dz);sam.step+=Math.hypot(dx,dz)}else sam.yaw=Math.atan2(me.x-sam.x,me.z-sam.z)}
    else sam.yaw=Math.atan2(me.x-sam.x,me.z-sam.z);
    if(!sam.car&&Math.hypot(me.x-sam.x,me.z-sam.z)<.5){out(me,.24,sam.x-.12,sam.x+.12,sam.z-.12,sam.z+.12)}
  }
  brain(dt);
  mind(dt);
  for(let i=later.length;i--;){const q=later[i];if((q.t-=dt)<=0){later.splice(i,1);q.f()}}
  if(rage&&Math.hypot(me.x-clamp(me.x,14.5,16.5),me.z-clamp(me.z,23.4,27.6))<.9)win();
  if(sayT>0&&(sayT-=dt)<=0)$('say').textContent='';
}

/* ---------- the house gets into your head ---------- */
const inView=(x,z,w=.62)=>{const dx=x-me.x,dz=z-me.z,d=Math.hypot(dx,dz)||1;return(-dx*Math.sin(me.yaw)-dz*Math.cos(me.yaw))/d>w};
function mind(dt){
  if(act!=='play')return;
  if(blind>0){blind-=dt;if(blind<=0&&ac)puff(3200,.03,.2,'bandpass')}
  // a figure that stands where you are about to look, and is not there once you have
  if(fake){const d=Math.hypot(fake.x-me.x,fake.z-me.z);fake.t+=dt;if(inView(fake.x,fake.z,.9)&&H.sees(me.x,me.z,fake.x,fake.z,false)&&me.light)fake.s+=dt;if(fake.s>.55||d<3.6||fake.t>14||me.hid||it.state==='chase'){if(fake.s>.2){blind=.28;hit('thud');if(!told.what){told.what=1;after(1,()=>speak('b_what'))}}fake=null}}
  if(wface){const w=wface.w;wface.t+=dt;if(inView(w[0],w[1],.9)&&Math.hypot(w[0]-me.x,w[1]-me.z)<6)wface.s+=dt;if(wface.s>.6||wface.t>12||it.state==='chase'){if(wface.s>.2)hit('thud');wface=null}}
  if(me.hid){me.hidT=(me.hidT||0)+dt;if(me.hid.type==='bed'&&me.hidT>5&&!told.mine&&Math.hypot(it.x-me.x,it.z-me.z)>4){told.mine=1;speak('w_mine',me.hid.x+.35,me.hid.z-.3,1.4)}}else me.hidT=0;
  if(rage||it.state==='emerge'||it.state==='chase'||it.see||force)return;
  if((nextFx-=dt)>0)return;
  nextFx=lerp(T.unease[0],T.unease[1],Math.random());const d=Math.hypot(it.x-me.x,it.z-me.z),bag=[];
  if(d>3.2)bag.push('voice','voice');if(!told.voice)bag.length=0,d>3.2&&bag.push('voice');
  if(told.voice){if(!me.hid){bag.push('door','figure','figure','window');if(d>4.5)bag.push('light')}if(!told.frames&&runT>45)bag.push('frames','frames')}
  const k=bag.filter(b=>b!==lastFx)[Math.random()*bag.filter(b=>b!==lastFx).length|0]||bag[0];if(!k)return;lastFx=k;
  if(k==='voice'){ // it learned Sam's voice. it comes from wherever it really is
    const all=['m_check','m_leave','m_dark','m_see','m_awake','m_bed'].filter(l=>!told[l]),l=told.voice?all[Math.random()*all.length|0]||'m_here':'m_here';told[l]=1;speak(l,it.x,it.z,3);it.hum=Math.max(it.hum,8);
    if(!told.voice){told.voice=1;after(3.1,()=>{if(it.state!=='chase')speak(near(4)?'s_notme':'b_sam',near(4)?sam.x:undefined,sam.z,1.5)})}else if(!told.wait){told.wait=1;after(3.6,()=>{if(it.state!=='chase'&&near(5))speak('b_who')})}
  }else if(k==='door'){
    const c=H.doors.filter(q=>q.kind!=='exit'&&!inView(q.x,q.z,.2)&&Math.hypot(q.x-me.x,q.z-me.z)>1&&Math.hypot(q.x-me.x,q.z-me.z)<8&&Math.hypot(q.x-it.x,q.z-it.z)>1)[0];if(c){c.want=c.want?0:1;hit('creak',c)}else nextFx=2;
  }else if(k==='light'){blind=2.4;hit('click');after(1.25,()=>speak('w_behind',me.x+Math.sin(me.yaw)*.5+Math.cos(me.yaw)*.35,me.z+Math.cos(me.yaw)*.5-Math.sin(me.yaw)*.35,1.6))}
  else if(k==='figure'){
    for(let i=0;i<60&&!fake;i++){const a=me.yaw+Math.PI+(Math.random()-.5)*(i<30?1.6:6),q=5+Math.random()*4,x=me.x+Math.sin(a)*q,z=me.z+Math.cos(a)*q;if(H.outside(x,z)||!H.clear(x,z,x+.01,z)||!H.sees(me.x,me.z,x,z,false)||Math.hypot(x-it.x,z-it.z)<3||H.sees(me.x,me.z,it.x,it.z,false))continue;if(inView(x,z,.86)&&me.light)continue;fake={x,z,t:0,s:0}}
    if(!fake)nextFx=3;
  }else if(k==='window'){const room=H.rooms[H.roomAt(me.x,me.z)]?.r,w=room&&H.windows.find(w=>w[0]>=room[0]&&w[0]<=room[2]&&w[1]>=room[1]&&w[1]<=room[3]&&!inView(w[0],w[1],.7));if(w)wface={w,t:0,s:0};else nextFx=3}
  else if(k==='frames'){if(H.pictures.some(p=>inView(p[0],p[1],.5)&&Math.hypot(p[0]-me.x,p[1]-me.z)<6))nextFx=2;else{told.frames=1;swapPictures(true)}}
}

/* ---------- sound: recordings and generated noise, placed in 3D ---------- */
const raw={},buf={};
let ac=null,loud,bed,master,rev,nz,curve,heart=0,tick=1,muted=false,pulse=0;
function audio(){
  if(ac){ac.resume();return}
  try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  master=ac.createGain();master.gain.value=muted?0:.85;bed=ac.createGain();const c=ac.createDynamicsCompressor();master.connect(bed);bed.connect(c);c.connect(ac.destination);loud=ac.createGain();loud.gain.value=muted?0:.96;loud.connect(ac.destination);
  for(const k in raw)ac.decodeAudioData(raw[k].slice(0)).then(b=>{buf[k]=b},()=>{});
  const n=ac.sampleRate*2;nz=ac.createBuffer(1,n,ac.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const ir=ac.createBuffer(2,ac.sampleRate*1.1,ac.sampleRate);for(let k=0;k<2;k++){const b=ir.getChannelData(k);for(let i=0;i<b.length;i++)b[i]=(Math.random()*2-1)*Math.pow(1-i/b.length,4)}
  rev=ac.createConvolver();rev.buffer=ir;const g=ac.createGain();g.gain.value=.28;rev.connect(g);g.connect(master);
  curve=new Float32Array(1024);for(let i=0;i<1024;i++)curve[i]=Math.tanh((i/512-1)*5);
  const loop=(f,q,type,v)=>{const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),a=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();s.buffer=nz;s.loop=true;fl.type=type;fl.frequency.value=f;fl.Q.value=q;a.gain.value=v;l.frequency.value=.07;lg.gain.value=v*.6;l.connect(lg);lg.connect(a.gain);l.start();s.connect(fl);fl.connect(a);a.connect(master);s.start()};
  loop(320,.5,'bandpass',.04);loop(90,.7,'lowpass',.12);
  for(const [f,v] of[[38,.05],[40.7,.05],[57.4,.018]]){const o=ac.createOscillator(),a=ac.createGain();o.frequency.value=f;a.gain.value=v;o.connect(a);a.connect(master);o.start()}
}
function play(k,dst,v=1,rate=1,n=0){if(!ac)return;if(!buf[k]){if(raw[k]&&n<20)setTimeout(()=>{if(mode==='play')play(k,dst,v,rate,n+1)},120);return}const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[k];s.playbackRate.value=rate;g.gain.value=v;s.connect(g);g.connect(dst||master);if(k[0]==='m')g.connect(rev);s.start()}
// everything else in the world stops
function quiet(v,t=.01){if(ac){bed.gain.cancelScheduledValues(ac.currentTime);bed.gain.setTargetAtTime(v,ac.currentTime,t)}}
function slam(k){quiet(0,.004);if(ac&&buf[k]){const s=ac.createBufferSource();s.buffer=buf[k];s.connect(loud);s.start()}}
// a place in the house: sound comes from there, and walls muffle it
function at(x,z,y=1){
  const p=ac.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=1.6;p.rolloffFactor=1.05;
  for(const [a,v] of[['positionX',x],['positionY',y],['positionZ',z]])if(p[a])p[a].value=v;if(!p.positionX)p.setPosition(x,y,z);
  const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=H.sees(x,z,me.x,me.z,false)?9000:620;p.connect(f);f.connect(master);f.connect(rev);setTimeout(()=>{p.disconnect();f.disconnect()},9000);return p;
}
function puff(f,dur,vol,type='lowpass',to=f,dst=master,t0=0){const t=ac.currentTime+t0,s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nz;s.loop=true;fl.type=type;fl.frequency.setValueAtTime(f,t);fl.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(fl);fl.connect(g);g.connect(dst);s.start(t,Math.random());s.stop(t+dur)}
function tone(f,to,dur,vol,type='sine',dst=master,t0=0,att=.012){const t=ac.currentTime+t0,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(.0008,t);g.gain.exponentialRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(dst);o.start(t);o.stop(t+dur)}
function voice(f,to,dur,vol,form,dst=master,t0=0,grit=9,wob=27){
  const t=ac.currentTime+t0,g=ac.createGain(),ws=ac.createWaveShaper();ws.curve=curve;g.gain.setValueAtTime(.0008,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.5,dur*.12));g.gain.setValueAtTime(vol,t+dur*.6);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  const l=ac.createOscillator(),lg=ac.createGain();l.type='sawtooth';l.frequency.value=wob;lg.gain.value=f*.02*grit;l.connect(lg);l.start(t);l.stop(t+dur);
  for(const k of[1,1.013,.5]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f*k,t);o.frequency.exponentialRampToValueAtTime(to*k,t+dur);lg.connect(o.frequency);o.connect(ws);o.start(t);o.stop(t+dur)}
  for(const F of form){const b=ac.createBiquadFilter();b.type='bandpass';b.Q.value=5;b.frequency.setValueAtTime(F,t);b.frequency.linearRampToValueAtTime(F*.72,t+dur);ws.connect(b);b.connect(g)}g.connect(dst);
}
const scream=(t0,dur,dst=master,v=1)=>{voice(620,340,dur,.75*v,[900,1500,2800],dst,t0,15,57);voice(671,300,dur,.6*v,[1200,2300],dst,t0,18,43);voice(104,46,dur,1*v,[260,620,1300],dst,t0,16,31)};
const mon=()=>at(it.x,it.z,1.6);
const snd={
  step:v=>{puff(480,.09,.22*v);if(Math.random()<.16*v)tone(210+Math.random()*120,170,.22,.03*v,'sawtooth')},
  stomp:v=>{const p=at(it.x,it.z,.1);tone(72,34,.2,1.1*v,'sine',p);puff(260,.16,.9*v,'lowpass',120,p);if(Math.random()<.3)tone(160+Math.random()*90,120,.5,.12,'sawtooth',p,.05)},
  creak:d=>{const p=at(d.x,d.z);for(let i=0;i<7;i++)tone(240+Math.random()*190,200+Math.random()*160,.09,.16,'sawtooth',p,i*.075+Math.random()*.03);puff(500,.12,.5,'lowpass',200,p,.55)},
  bash:d=>{const p=at(d.x,d.z);tone(90,40,.3,1.4,'sine',p);puff(1400,.35,1.2,'lowpass',200,p)},
  drawer:()=>{puff(700,1,.14,'bandpass',1100);puff(2200,.05,.14,'bandpass',1800,master,.5)},
  empty:()=>puff(500,.12,.2),
  found:()=>{for(let i=0;i<5;i++)tone(2300+Math.random()*1600,2100,.1,.07,'triangle',master,i*.06);tone(330,330,.9,.08,'sine',master,.1);tone(494,494,1.1,.07,'sine',master,.22)},
  cloth:()=>puff(1200,.35,.2,'bandpass',500),
  rattle:d=>{const p=at(d.x,d.z);for(let i=0;i<8;i++){puff(1900+Math.random()*1500,.05,1,'bandpass',1500,p,i*.075);tone(120,60,.06,.8,'sine',p,i*.075)}},
  thud:()=>{tone(44,28,.9,.5);puff(140,.5,.4)},
  click:()=>puff(3000,.03,.3,'bandpass'),
  unlock:()=>{puff(3000,.1,.7,'bandpass',1500);tone(900,300,.12,.3,'square',master,.02);tone(80,40,.4,.6,'sine',master,.3)},
  pant:()=>{for(let i=0;i<4;i++)puff(900,.4,.12,'bandpass',600,master,i*.6)},
  notice:()=>voice(70,95,1.1,.55,[340,900],mon(),0,11,22),
  lost:()=>voice(92,54,2,.5,[300,700],mon(),0,12,17),
  // no shriek when it sees you. the whole house goes silent, and it smiles
  spot:()=>{quiet(.0,.03);setTimeout(()=>{if(mode==='play'){quiet(1,.02);play('w_found',at(it.x,it.z,1.6),2.5)}},rage?300:1000)},
  scratch:()=>{const p=at(1.2,1.4,.2);for(let i=0;i<5;i++)puff(2600+i*150,.14,.5,'bandpass',1500,p,i*.17)},
  win:()=>[262,330,392,523].forEach((f,i)=>tone(f,f,3.2,.1,'sine',master,i*.25,.2))
};
const hit=(k,a)=>{if(ac&&snd[k])try{snd[k](a)}catch(e){console.warn(k,e)}};
let scr=3,cues={};
function ambience(dt){
  if(!ac)return;const L=ac.listener,t=ac.currentTime,fx=-Math.sin(me.yaw),fz=-Math.cos(me.yaw);
  if(L.positionX){L.positionX.value=me.x;L.positionY.value=me.eye;L.positionZ.value=me.z;L.forwardX.value=fx;L.forwardY.value=0;L.forwardZ.value=fz;L.upX.value=0;L.upY.value=1;L.upZ.value=0}else{L.setPosition(me.x,me.eye,me.z);L.setOrientation(fx,0,fz,0,1,0)}
  if(mode!=='play')return;
  if((tick-=dt)<0){tick=1;tone(1500,1100,.03,.16,'square',at(17.5,5.4,1.7))}
  if((act==='ask'||act==='follow'||act==='bed')&&(scr-=dt)<0){scr=5+Math.random()*5;hit('scratch')}
  if(act!=='play')return;
  const d=Math.hypot(it.x-me.x,it.z-me.z),near=clamp(1-d/7,0,1),fear=it.state==='chase'?1:near;
  if((heart-=dt)<0){heart=lerp(1.2,.34,fear);if(fear>.12){tone(58,36,.15,.1+fear*.65);tone(52,32,.16,.08+fear*.4,'sine',master,.16)}}
  // it hums to itself while it walks around. that is how you find it.
  if(it.state==='prowl'&&(it.hum-=dt)<0){it.hum=17+Math.random()*12;const p=mon(),k=[0,3,2,-2,0,-5][Symbol.iterator]();let q=0;for(const s of k){const f=147*Math.pow(2,s/12);tone(f,f*.985,.85,.34,'triangle',p,q,.14);tone(f*1.007,f*.98,.85,.18,'sine',p,q,.14);q+=.62}}
  if(it.state!=='emerge'&&(it.breath-=dt)<0){it.breath=3.5;if(d<8)play('x_breath',mon(),2.6)}
  if(it.state==='emerge'&&(it.breath-=dt)<0){it.breath=.9;const p=mon();for(let i=0;i<4;i++)tone(900-i*120,500,.04,.35,'square',p,i*.05+Math.random()*.05);voice(80,60,.7,.4,[400,1000],p)}
  if(it.state==='chase'&&it.stall<=0&&(pulse-=dt)<0){pulse=.26;tone(49,44,.22,.34,'sawtooth')}
}

/* ---------- picture ---------- */
let winHead,R3,scene,cam,torch,lamps=[],moon=[],bulbs=[],doorM=[],drawM=[],thing,kid,head=[],glint=[],tx={},hemi,A,B2;
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return new THREE.CanvasTexture(c)};
function grain(base,amp,streak){return cv(256,256,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle=Math.random()<.5?`rgba(0,0,0,${Math.random()*amp})`:`rgba(255,240,220,${Math.random()*amp*.5})`;const x=Math.random()*w,y=Math.random()*h;streak?g.fillRect(x,y,1+Math.random()*2,30+Math.random()*90):g.fillRect(x,y,1+Math.random()*3,1+Math.random()*3)}})}
function forest(){return cv(256,320,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#1c2a44');s.addColorStop(.6,'#2e4159');s.addColorStop(1,'#141c28');g.fillStyle=s;g.fillRect(0,0,w,h);
  for(let l=0;l<3;l++){g.fillStyle=['#1a2636','#101925','#070b12'][l];for(let i=0;i<14;i++){const x=Math.random()*w,b=h*(.72+l*.12),t=b-(70+Math.random()*90+l*40),r=12+l*7;for(let k=0;k<4;k++){const y=t+(b-t)*k/4.4;g.beginPath();g.moveTo(x,y);g.lineTo(x-r*(.5+k*.3),y+(b-t)*.36);g.lineTo(x+r*(.5+k*.3),y+(b-t)*.36);g.fill()}}g.fillRect(0,h*(.72+l*.1),w,h)}
  g.fillStyle='#0a0a0c';g.fillRect(w/2-5,0,10,h);g.fillRect(0,h*.45,w,8);g.lineWidth=16;g.strokeStyle='#0a0a0c';g.strokeRect(0,0,w,h)})}
function build(){
  R3=new THREE.WebGLRenderer({canvas:$('view'),antialias:true});R3.setPixelRatio(Math.min(devicePixelRatio||1,1.4));R3.shadowMap.enabled=true;R3.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x05070d);scene.fog=new THREE.FogExp2(0x05070d,.055);cam=new THREE.PerspectiveCamera(72,1,.04,60);cam.rotation.order='YXZ';scene.add(cam);A=new THREE.Vector3();B2=new THREE.Vector3();
  hemi=new THREE.HemisphereLight(0x8fa6d6,0x2a2030,.2);scene.add(hemi);
  torch=new THREE.SpotLight(0xfff0d2,1.9,15,.5,.55,1.1);torch.castShadow=true;torch.shadow.mapSize.set(1024,1024);torch.shadow.camera.near=.12;torch.shadow.camera.far=15;torch.shadow.bias=-.0025;scene.add(torch,torch.target);
  for(const [x,y,z] of[[2.6,2.3,2.4],[9,2.4,5.4],[10.4,2.3,2.5]]){const l=new THREE.PointLight(0xffb96b,0,9,1.3);l.position.set(x,y,z);scene.add(l);lamps.push(l);const b=new THREE.Mesh(new THREE.SphereGeometry(.13,14,10),new THREE.MeshBasicMaterial({color:0xffe2b0}));b.position.set(x,2.52,z);scene.add(b);bulbs.push(b)}
  for(const [x,y,z,i] of[[1,1.7,9.8,.5],[17,1.7,8,.35],[15.5,3.2,20,.7]]){const l=new THREE.PointLight(0x7f9fe0,i,x>15?16:8,1.4);l.position.set(x,y,z);scene.add(l);moon.push(l)}
  for(const k of['floor','wall']){const t=tx[k];t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;t.anisotropy=8}
  const wood=grain('#6b4a30',.25,true),plain=grain('#cfcfcf',.12),roughT=grain('#b9b4ab',.35);for(const t of[wood,plain,roughT])t.wrapS=t.wrapT=THREE.RepeatWrapping;
  // material: [colour, texture, metres per repeat, shininess]
  const def={floor:[0xffffff,tx.floor,2.4,14],wall:[0x9d9482,tx.wall,1.5,4],ceil:[0x8f877c,roughT,2,2],trim:[0x5a4030,wood,1,18],wood:[0xffffff,wood,.8,16],dark:[0x6a5248,wood,.8,20],sheet:[0xcfc6b8,plain,.6,3],blue:[0x40598c,plain,.5,3],red:[0x8c3430,plain,.5,3],green:[0x4d6b4c,plain,.5,3],white:[0xc9ccc8,plain,1,45],stone:[0x7d7a78,roughT,.7,8],brass:[0xb58a3c,null,1,80],black:[0x111114,null,1,90],glass:[0x8fa4a8,null,1,120],clad:[0x4d3a2c,wood,.9,6],roof:[0x2a2624,roughT,1,4],book0:[0x7a2f2a,null,1,8],book1:[0x2f4a6a,null,1,8],book2:[0x55603a,null,1,8],book3:[0x9a7a45,null,1,8]};
  const mats={},bag={};for(const k in def){const [c,m,s,h]=def[k];mats[k]=new THREE.MeshPhongMaterial({color:c,map:m,shininess:h,specular:h>60?0x24262a:h>40?0x555555:0x1c1814});bag[k]={p:[],n:[],u:[],s}}
  for(const [k,x0,y0,z0,x1,y1,z1] of H.boxes){const b=bag[k],s=b.s;
    const q=(a,c,d,e,n,uv)=>{for(const i of[0,1,2,0,2,3]){b.p.push(...[a,c,d,e][i]);b.n.push(...n);b.u.push(uv[i][0]/s,uv[i][1]/s)}},r=(a,c,d,e)=>[[a,d],[c,d],[c,e],[a,e]];
    q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],r(x0,x1,y0,y1));q([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],r(x1,x0,y0,y1));
    q([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],r(z1,z0,y0,y1));q([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],r(z0,z1,y0,y1));
    q([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],[[x0,z1],[x1,z1],[x1,z0],[x0,z0]]);q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0],[[x0,z0],[x1,z0],[x1,z1],[x0,z1]])}
  for(const k in bag){const b=bag[k];if(!b.p.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));const m=new THREE.Mesh(g,mats[k]);m.receiveShadow=true;m.castShadow=k!=='floor'&&k!=='ceil';scene.add(m)}
  const box=(w,h,d,m,x,y,z,p=scene)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
  for(const d of H.doors){const g=new THREE.Group(),f=d.kind==='exit',w=f?.98:.98,t=f?.07:.045;box(w,2.06,t,f?mats.red:mats.dark,w/2,1.04,0,g);for(const y of[.55,1.5])for(const s of[-1,1])box(w*.7,.7,.012,f?mats.dark:mats.wood,w/2,y,s*(t/2+.004),g);for(const s of[-1,1]){const k=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),mats.brass);k.position.set(w-.08,1.02,s*(t/2+.045));g.add(k)}
    if(f)for(const y of[.72,1.36])box(.2,.05,.05,mats.black,w-.12,y,d.nx+d.nz>0&&d.ax==='h'?-.06:d.nx>0?-.06:d.nx<0?.06:-.06,g);
    if(d.ax==='h')g.position.set(d.x-.49,0,d.z);else{g.position.set(d.x,0,d.z+.49)}scene.add(g);doorM.push([d,g])}
  for(const f of H.finds){const g=new THREE.Group();box(f.w,f.h,.3,mats.wood,0,0,-.14,g);box(.09,.022,.03,mats.brass,0,0,.022,g);g.rotation.y=Math.atan2(f.nx,f.nz);scene.add(g);drawM.push([f,g])}
  const ft=forest();for(const [x,z,nx,nz,w,h,y] of H.windows){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:ft}));m.position.set(x,y,z);m.rotation.y=Math.atan2(nx,nz);scene.add(m)}
  H.pictures.forEach(([x,z,nx,nz,w,h],i)=>{const g=new THREE.Group();box(w,h,.03,mats.dark,0,0,0,g);const art=i===4||i===5?kidArt(i):cv(128,128,(c,W,Q)=>{const s=c.createLinearGradient(0,0,0,Q);s.addColorStop(0,['#8a94a0','#a08a6a','#6a7a70'][i%3]);s.addColorStop(1,['#3a4440','#4a3a2a','#2a3a34'][i%3]);c.fillStyle=s;c.fillRect(0,0,W,Q);c.fillStyle='#1e221f';for(let k=0;k<5;k++){c.beginPath();const X=Math.random()*W;c.moveTo(X,30+Math.random()*30);c.lineTo(X-18,110);c.lineTo(X+18,110);c.fill()}});const p=new THREE.Mesh(new THREE.PlaneGeometry(w*.84,h*.84),new THREE.MeshPhongMaterial({map:art,shininess:30}));if(i!==4&&i!==5)pics.push({m:p.material,a:art});p.position.z=.017;g.add(p);g.position.set(x,1.6,z);g.rotation.y=Math.atan2(nx,nz);scene.add(g)});
  yard(box,mats);thingRig(roughT);winHead=new THREE.Mesh(new THREE.PlaneGeometry(.8,.8),new THREE.MeshPhongMaterial({map:tx.shut,transparent:true,alphaTest:.3,color:0x8fa0b8,emissive:0xffffff,emissiveMap:tx.shut,emissiveIntensity:.07}));winHead.visible=false;scene.add(winHead);kidRig(mats);size();addEventListener('resize',size);
}
// Sam's drawings: he has been trying to tell you
function kidArt(i){return cv(128,128,(c,w,h)=>{c.fillStyle='#e9e2cf';c.fillRect(0,0,w,h);c.lineWidth=3;c.lineCap='round';c.strokeStyle='#3b5fa8';c.strokeRect(20,62,70,18);c.beginPath();c.moveTo(24,80);c.lineTo(24,100);c.moveTo(86,80);c.lineTo(86,100);c.stroke();c.strokeStyle='#111';for(let k=0;k<26;k++){c.beginPath();c.moveTo(36+Math.random()*40,84+Math.random()*16);c.lineTo(36+Math.random()*40,84+Math.random()*16);c.stroke()}c.fillStyle='#e9e2cf';for(const x of[48,64]){c.beginPath();c.arc(x,92,4,0,7);c.fill()}if(i===5){c.strokeStyle='#c33';c.beginPath();c.moveTo(20,20);c.lineTo(60,50);c.moveTo(60,20);c.lineTo(20,50);c.stroke()}})}
function yard(box,mats){
  const g=new THREE.Mesh(new THREE.PlaneGeometry(100,90),new THREE.MeshPhongMaterial({color:0x1d261c,shininess:2}));g.rotation.x=-Math.PI/2;g.position.set(9,-.12,20);g.receiveShadow=true;scene.add(g);
  const p=new THREE.Mesh(new THREE.PlaneGeometry(2,13),new THREE.MeshPhongMaterial({color:0x4a4238,shininess:2}));p.rotation.x=-Math.PI/2;p.position.set(15.5,-.09,21);p.receiveShadow=true;scene.add(p);
  const n=230,tr=new THREE.InstancedMesh(new THREE.CylinderGeometry(.13,.24,7,7),new THREE.MeshPhongMaterial({color:0x2c241d}),n),cn=new THREE.InstancedMesh(new THREE.ConeGeometry(1.5,5.5,8),new THREE.MeshPhongMaterial({color:0x15231a}),n*2),m=new THREE.Matrix4();let i=0;
  while(i<n){const x=-20+Math.random()*58,z=-8+Math.random()*52;if(x>-6&&x<24&&z>-3&&z<30)continue;const s=.8+Math.random()*.7;m.makeScale(s,s,s).setPosition(x,3.4*s,z);tr.setMatrixAt(i,m);m.makeScale(s,s,s).setPosition(x,5*s,z);cn.setMatrixAt(i*2,m);m.makeScale(s*.7,s*.8,s*.7).setPosition(x,7.4*s,z);cn.setMatrixAt(i*2+1,m);i++}
  tr.frustumCulled=cn.frustumCulled=false;scene.add(tr,cn);
  const car=new THREE.Group(),paint=new THREE.MeshPhongMaterial({color:0x31566b,shininess:40,specular:0x1a1f22});box(1.8,.55,4,paint,0,.62,0,car);box(1.55,.55,2.1,mats.black,0,1.12,.25,car);box(1.6,.06,1.7,paint,0,1.42,.25,car);for(const s of[-1,1])for(const e of[-1.25,1.25]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.22,16),mats.black);w.rotation.z=Math.PI/2;w.position.set(s*.86,.36,e);car.add(w)}
  for(const s of[-1,1]){const l=new THREE.Mesh(new THREE.SphereGeometry(.13,12,8),new THREE.MeshBasicMaterial({color:0xfff3cf}));l.position.set(s*.62,.68,-2);car.add(l)}car.position.set(15.5,0,25.5);scene.add(car);
  const hl=new THREE.PointLight(0xffe9bd,.6,11,1.3);hl.position.set(15.5,1,21.2);scene.add(hl);
}
const limb=(p,len,r0,r1,m)=>{const g=new THREE.Group(),c=new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,len,9),m),j=new THREE.Mesh(new THREE.SphereGeometry(r0*1.12,9,7),m);c.position.y=-len/2;c.castShadow=j.castShadow=true;g.add(c,j);p.add(g);return g};
function thingRig(rough){
  const m=new THREE.MeshPhongMaterial({color:0x8d8583,map:rough,shininess:14,specular:0x221f1e});thing=new THREE.Group();const j=thing.j={};
  j.hips=new THREE.Group();thing.add(j.hips);const pel=new THREE.Mesh(new THREE.SphereGeometry(.17,12,9),m);pel.scale.set(1.1,.8,.75);j.hips.add(pel);
  j.spine=new THREE.Group();j.hips.add(j.spine);
  const ch=new THREE.Mesh(new THREE.CylinderGeometry(.2,.09,.5,12),m);ch.position.y=.52;ch.scale.z=.62;const be=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,.34,10),m);be.position.y=.16;const sh=new THREE.Mesh(new THREE.SphereGeometry(.2,14,10),m);sh.position.y=.77;sh.scale.set(1.45,.6,.78);j.spine.add(ch,be,sh);
  const cloth=new THREE.MeshPhongMaterial({color:0x55504a,map:rough,shininess:3,side:THREE.DoubleSide});
  const rag=(r0,r1,h,n,tear)=>{const g=new THREE.CylinderGeometry(r0,r1,h,26,n,true),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i)),u=.5-y/h,f=1+.09*Math.sin(a*7+u*2)*u+.05*Math.sin(a*3);p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f*.72);if(u>.98)p.setY(i,y+tear*(.5+.5*Math.sin(a*11)*Math.cos(a*4)))}g.computeVertexNormals();const o=new THREE.Mesh(g,cloth);o.castShadow=true;return o};
  const top=rag(.17,.21,.76,5,0);top.position.y=.37;j.spine.add(top);j.skirt=rag(.2,.3,.62,5,.26);j.skirt.position.y=-.22;j.hips.add(j.skirt);
  for(let i=0;i<8;i++){const v=new THREE.Mesh(new THREE.ConeGeometry(.022,.07,5),m);v.position.set(0,.12+i*.09,-.155);v.rotation.x=-1.5;j.spine.add(v)}
  const nk=new THREE.Mesh(new THREE.CylinderGeometry(.05,.075,.34,9),m);nk.position.set(0,.93,.07);nk.rotation.x=.5;j.spine.add(nk);
  for(const s of['L','R']){const q=s==='L'?-1:1,a=limb(j.spine,.66,.055,.042,m);a.position.set(q*.27,.79,0);const f=limb(a,.72,.046,.03,m);f.position.y=-.66;const h=new THREE.Group();h.position.y=-.72;f.add(h);
    for(let k=0;k<5;k++){const b=limb(h,.17,.016,.012,m);b.rotation.set(.15,0,(k-2)*.2);const e=limb(b,.19,.013,.004,m);e.position.y=-.17;e.rotation.x=-.45}
    const t=limb(j.hips,.6,.082,.055,m);t.position.x=q*.12;const n=limb(t,.6,.056,.036,m);n.position.y=-.6;const ft=new THREE.Mesh(new THREE.BoxGeometry(.07,.04,.3),m);ft.position.set(0,-.6,.09);ft.castShadow=true;n.add(ft);j[s]={a,f,h,t,n}}
  scene.add(thing);
  const FS=1,g=new THREE.PlaneGeometry(FS,FS,30,30),a=g.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),q=1-(x/.31)**2-((y-.01)/.5)**2;a.setZ(i,q>0?.27*Math.sqrt(q):-.1)}g.computeVertexNormals();
  j.head=new THREE.Group();scene.add(j.head);
  for(const k of['shut','open']){const f=new THREE.Mesh(g,new THREE.MeshPhongMaterial({map:tx[k],alphaTest:.45,side:THREE.DoubleSide,shininess:35,specular:0x222222,emissive:0xffffff,emissiveMap:tx[k],emissiveIntensity:.05}));j.head.add(f);head.push(f)}
  const back=new THREE.Mesh(new THREE.SphereGeometry(.2,16,12),m);back.scale.set(1.36,1.95,1.25);back.position.set(0,.04,-.07);j.head.add(back);back.castShadow=true;j.back=back;
  const gt=cv(32,32,c=>{const q=c.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(.35,'#cfd8e8a0');q.addColorStop(1,'#0000');c.fillStyle=q;c.fillRect(0,0,32,32)});
  for(let i=0;i<2;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:gt,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));s.scale.set(.07,.07,1);j.head.add(s);glint.push(s)}
}
function kidRig(mats){
  kid=new THREE.Group();const pj=new THREE.MeshPhongMaterial({color:0x5b7fb5,shininess:4}),sk=new THREE.MeshPhongMaterial({color:0xe0b394,shininess:12}),hr=new THREE.MeshPhongMaterial({color:0x4a2f1c}),bk=new THREE.MeshBasicMaterial({color:0x17100c}),br=new THREE.MeshPhongMaterial({color:0x8a5c34});
  const add=(g,m,x,y,z,s,p=kid)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);if(s)o.scale.set(...s);o.castShadow=true;p.add(o);return o},S=new THREE.SphereGeometry(1,16,12);
  add(new THREE.CylinderGeometry(.12,.17,.42,14),pj,0,.66,0);add(S,sk,0,1.05,0,[.155,.17,.155]);add(S,hr,0,1.1,-.025,[.166,.155,.16]);for(const s of[-1,1]){add(S,bk,s*.055,1.045,.145,[.017,.023,.012]);add(S,sk,s*.155,1.03,0,[.025,.035,.02])}add(S,sk,0,1.01,.155,[.018,.016,.018]);add(new THREE.BoxGeometry(.05,.008,.01),bk,0,.965,.138);
  kid.legs=[-1,1].map(s=>{const g=limb(kid,.42,.065,.055,pj);g.position.set(s*.075,.47,0);add(S,sk,0,-.44,.03,[.05,.035,.085],g);return g});kid.arms=[-1,1].map(s=>{const g=limb(kid,.34,.045,.038,pj);g.position.set(s*.155,.83,0);add(S,sk,0,-.37,0,[.04,.045,.04],g);return g});kid.arms[1].rotation.x=-1.15;
  const t=new THREE.Group();kid.add(t);t.position.set(.08,.66,.24);add(S,br,0,0,0,[.075,.09,.065],t);add(S,br,0,.125,0,[.062,.06,.058],t);for(const s of[-1,1]){add(S,br,s*.045,.175,0,[.022,.022,.012],t);add(S,bk,s*.02,.135,.055,[.007,.008,.005],t);add(S,br,s*.075,.02,.02,[.025,.05,.025],t);add(S,br,s*.045,-.09,.03,[.03,.045,.03],t)}
  scene.add(kid);
}
function size(){const w=innerWidth,h=innerHeight;R3.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?84:72;cam.updateProjectionMatrix()}
function pose(dt){ // the thing's body
  const j=thing.j,c=it.crawl,ch=it.state==='chase'&&mode==='play'?1:0,ph=it.walk*(ch?4.1:4.6),s=Math.sin(ph),k=lerp(.34,.72,ch)*(1-c*.4);
  const inDoor=H.doors.some(d=>Math.hypot(d.x-it.x,d.z-it.z)<.7)||(ch&&Math.hypot(me.x-it.x,me.z-it.z)<3)?1:0;it.duck=lerp(it.duck||0,inDoor,1-Math.exp(-6*dt));
  thing.position.set(it.x,0,it.z);thing.rotation.y=Math.atan2(it.hx,it.hz);
  const lean=lerp(.3+ch*.32+it.duck*.3,1.42,c);j.hips.position.set(0,lerp(1.17-ch*.08-Math.abs(s)*.03,.62,c),lerp(-.1-ch*.1,-.35,c));j.hips.rotation.set(0,s*.09,Math.sin(ph)*.05);j.spine.rotation.set(lean,Math.sin(ph)*-.12,Math.sin(time*.9)*.03);
  for(const [n,q] of[['L',1],['R',-1]]){const b=j[n],w=s*q,t2=w*k;b.t.rotation.x=lerp(-t2,-1+w*.35,c);b.n.rotation.x=lerp(.18+Math.max(0,-Math.cos(ph)*q)*k*1.3,1.5,c);
    b.a.rotation.set(lerp(-lean+w*k*.8-(ch?.95:.08),-1.6+w*.45,c),0,(n==='L'?-1:1)*lerp(.1,.3,c));b.f.rotation.x=lerp(-.2-(ch?.55:0),-.15,c);b.h.rotation.x=lerp(.1,-1.2,c)}
  // head: always a little too steady
  const len=.98,fy=j.hips.position.y+Math.cos(lean)*len,fz=j.hips.position.z+Math.sin(lean)*len+.13;A.set(0,fy+lerp(.1,.13,c),fz).applyAxisAngle(B2.set(0,1,0),thing.rotation.y).add(thing.position);
  j.head.position.copy(A);const d=Math.hypot(me.x-it.x,me.z-it.z);let ty=thing.rotation.y,tpx=0;if(it.see||it.state==='chase'||it.state==='emerge'){ty=Math.atan2(cam.position.x-A.x,cam.position.z-A.z);tpx=Math.atan2(A.y-cam.position.y,Math.max(.6,d))}else ty+=Math.sin(time*.8)*.5;
  let e=ty-(it.hy||0);e=Math.atan2(Math.sin(e),Math.cos(e));it.hy=(it.hy||0)+e*(1-Math.exp(-7*dt));let rel=it.hy-thing.rotation.y;rel=clamp(Math.atan2(Math.sin(rel),Math.cos(rel)),-1.5,1.5);
  j.head.rotation.set(clamp(tpx,-.5,.7),thing.rotation.y+rel,Math.sin(time*.7)*.1+(ch?0:.14),'YXZ');j.head.scale.setScalar(.62);
}
let slow=0,frames=0,low=false,exposure=1,fov=72;
const lerpFov=()=>{const b=innerWidth<innerHeight?84:72;return mode==='eat'?b+16*Math.min(1,eatT/.12):act==='look'&&mode==='play'&&lookT>FACE?b+16:b};
const FACE=9.98; // the moment under the bed
const pics=[];function swapPictures(on){for(const p of pics)p.m.map=on?tx.shut:p.a,p.m.color.setHex(on?0x9a9a9a:0xffffff),p.m.needsUpdate=true}
function draw(dt){
  let x=me.x,y=me.eye,z=me.z,yw=me.yaw,pt=me.pitch,rl=0;const spd=Math.hypot(me.vx,me.vz);
  if(!calm&&!me.hid&&mode==='play')y+=Math.sin(me.step*4.2)*.018*clamp(spd/2.5,0,1.6);
  thing.visible=act==='play';const hd=thing.j.head;hd.visible=act==='play'||act==='look';let open=it.state==='chase';thing.j.back.visible=true;
  if(mode==='menu'){x=4.15+Math.sin(time*.13)*.15;y=1.35;z=3.9;yw=.86+Math.sin(time*.11)*.05;pt=-.13}
  if(act==='look'&&mode!=='menu'){
    const t=lookT,u=ease(clamp((t-1.3)/1.4,0,1)),v=ease(clamp((t-7.7)/1.5,0,1)),cue=(k,q,f)=>{if(t>q&&!cues[k]){cues[k]=1;f()}};
    x=lerp(me.x,2.85,u)-v*.72;z=lerp(me.z,1.45,u);y=lerp(1.62,.25,u);let e=Math.PI/2-me.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));yw=me.yaw+e*u;pt=lerp(me.pitch,0,u);
    yw+=Math.sin((t-2.6)*1.7)*.26*clamp(t-2.6,0,1)*clamp((6.4-t)*1.2,0,1)+Math.sin((t-8.3)*2.6)*.13*clamp(t-8.3,0,1);if(!calm)y+=Math.sin(t*2.1)*.004;
    cue('a',.05,()=>speak('b_deal'));cue('b',3.7,()=>speak('b_see'));cue('c',5.7,()=>speak('s_back',sam.x,sam.z,1.6));cue('q',8.3,()=>quiet(.25,.5));cue('d',9.28,()=>speak('b_cut',undefined,undefined,2.2));
    // nothing leads up to it: one frame it is not there, the next it is
    const on=t>=FACE;hd.visible=on;cue('f',FACE,()=>{slam('x_under');say('',0);lampsOn=0;lamps.forEach(l=>l.intensity=0)});
    if(on){const k=t-FACE,d=lerp(.44,.33,Math.min(1,k/.07));open=true;hd.position.set(x-d,y+.01,z);hd.rotation.set(0,Math.PI/2,1.05,'YXZ');hd.scale.setScalar(.62);yw=Math.PI/2;pt=0;thing.j.back.visible=false;if(!calm){const q=.03*(1-k*.6);x+=(Math.random()-.5)*q*.5;y+=(Math.random()-.5)*q;z+=(Math.random()-.5)*q}}
  }else cues={};
  if(act==='play'&&mode!=='eat'){
    const real=H.sees(me.x,me.z,it.x,it.z,false);
    if(fake&&!real){ // borrow the body for something that is not really there
      const k=['x','z','hx','hz','walk','state','see','crawl'],o=k.map(q=>it[q]),d=Math.hypot(me.x-fake.x,me.z-fake.z);Object.assign(it,{x:fake.x,z:fake.z,hx:(me.x-fake.x)/d,hz:(me.z-fake.z)/d,walk:0,state:'still',see:1,crawl:0});it.hy=Math.atan2(it.hx,it.hz);pose(dt);hd.rotation.z=.42;k.forEach((q,i)=>it[q]=o[i]);
    }else pose(dt);
    winHead.visible=!!wface;if(wface){const [a,b,nx,nz,,,h]=wface.w;winHead.position.set(a+nx*.03,h-.1,b+nz*.03);winHead.rotation.y=Math.atan2(nx,nz)}
  }else winHead.visible=false;
  if(mode==='eat'){
    // instant: it fills everything on the first frame, then the picture cuts out
    const d=lerp(.48,.35,Math.min(1,eatT/.06));pt=0;y=1.62;x=me.x;z=me.z;me.pitch=0;open=true;hd.visible=true;hd.position.set(x-Math.sin(yw)*d,y-.01,z-Math.cos(yw)*d);hd.rotation.set(0,yw,.1,'YXZ');hd.scale.setScalar(.62);thing.visible=false;
    if(!calm){const q=.035;rl=(Math.random()-.5)*.09;x+=(Math.random()-.5)*q*.4;y+=(Math.random()-.5)*q}
  }
  if(cam.fov!==(fov=lerpFov()))cam.fov=fov,cam.updateProjectionMatrix();
  cam.position.set(x,y,z);cam.rotation.set(pt,yw,rl);
  head[0].visible=!open;head[1].visible=open;head[1].material.emissiveIntensity=mode==='eat'||act==='look'?.62:.05;
  const dark=torchOn();const gx=EYE[0],gy=EYE[1];glint.forEach((g,i)=>{g.position.set((i?1:-1)*gx,gy,.27);g.material.opacity=act==='look'?0:mode==='eat'?0:torchOn()?.12:.5});
  // light
  const px=-Math.sin(yw)*Math.cos(pt),py=Math.sin(pt),pz=-Math.cos(yw)*Math.cos(pt);torch.position.set(x+Math.cos(yw)*.14,y-.12,z-Math.sin(yw)*.14);
  B2.set(x+px*6,y+py*6-.1,z+pz*6);if(torch.target.position.distanceTo(B2)>6)torch.target.position.copy(B2);else torch.target.position.lerp(B2,1-Math.exp(-14*dt));
  const near=act==='play'?clamp(1-Math.hypot(it.x-me.x,it.z-me.z)/5,0,1):0,flick=!calm&&near>.2?1-.3*near*(Math.sin(time*7)*Math.sin(time*4.3)>.35?1:0):1;
  const hz=hd.visible?hd.position.distanceTo(cam.position):9,glare=lerp(1,.3,clamp(1-(hz-.4)/2.6,0,1));exposure=mode==='eat'||act==='look'&&lookT>=FACE?.8:lerp(exposure,mode==='eat'?.8:act==='look'?(lookT>=FACE?.8:.75):glare,1-Math.exp(-9*dt));
  torch.intensity=dark?1.9*flick*exposure:0;torch.castShadow=!low;
  lamps.forEach((l,i)=>{l.intensity=lerp(l.intensity,lampsOn*(i===0?.95:.75),1-Math.exp(-(lampsOn?4:12)*dt));bulbs[i].material.color.setRGB(.12+l.intensity,.1+l.intensity*.82,.09+l.intensity*.55)});hemi.intensity=lerp(hemi.intensity,lampsOn?.26:me.hid?.5:H.outside(me.x,me.z)?.5:torch.intensity?.15:blind>0?.05:.22,.05);
  for(const [d,g] of doorM){const a=ease(d.open)*1.62*(d.kind==='front'?1:1);g.rotation.y=(d.ax==='h'?a:Math.PI/2+a)}
  for(const [f,g] of drawM)g.position.set(f.x+f.nx*(.006+f.slide*.2),f.y,f.z+f.nz*(.006+f.slide*.2));
  kid.visible=!sam.gone&&!sam.at&&(act!=='look'||lookT<FACE);kid.position.set(sam.x,0,sam.z);kid.rotation.y=sam.yaw;const w=act==='follow'||act==='play'&&sam.move?Math.sin(sam.step*7)*.5:0;kid.position.y=act==='play'&&sam.cry?Math.abs(Math.sin(time*9))*.012:0;kid.legs[0].rotation.x=w;kid.legs[1].rotation.x=-w;kid.arms[0].rotation.x=act==='play'&&sam.hand?-1.9:-w*.7;
  $('fear').style.opacity=mode==='eat'?0:mode==='play'&&act==='play'?(it.state==='chase'?.6:near*.3):0;
  $('black').style.opacity=mode==='eat'?(eatT>.82?1:0):mode==='dead'?1:act==='look'&&lookT>FACE+.95&&mode==='play'?1:0;$('slit').className=me.hid&&mode==='play'?me.hid.type:'';
  R3.render(scene,cam);
}
const EYE=[.137,.047];
const torchOn=()=>me.light&&!me.hid&&blind<=0||mode==='eat'||mode==='menu'&&false;

/* ---------- screens ---------- */
const clock=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
function menu(h,t,b,k,again){$('head').textContent=h;$('text').textContent=t;$('play').textContent=b;$('keys').hidden=!k;$('again').hidden=!again;$('menu').hidden=false;$('hud').hidden=true;$('touch').hidden=true}
function release(){for(const k in keys)keys[k]=0;stick.x=stick.y=0;$('nub').style.transform='';for(const b of['tRun','tSneak'])$(b).className=''}
let fresh=true;
function start(story){
  audio();if(mode!=='pause')reset(fresh||story);fresh=false;mode='play';release();$('menu').hidden=true;$('hud').hidden=false;$('touch').hidden=!touch;goal='';lock();
}
function pause(){if(mode!=='play')return;mode='pause';if(ac)ac.suspend();release();menu('Paused','It can wait.','Keep going',true,false)}
const unlock=()=>{if(document.pointerLockElement)document.exitPointerLock()};
function dead(){mode='dead';release();unlock();if(wrongSam)return menu('That wasn’t Sam','Sam doesn’t stay where you leave him if he gets too scared. Before you open a hiding place, ask who’s in there. Sam’s own voice is thin and quick. The other one is slow.','Try again',false,true);if(took)return menu('It has Sam','It hears him cry. Hold his hand while you walk, keep the flashlight on, and hush him before he starts. If you have to make noise, hide him first.','Try again',false,true);menu('It found you',`${tried.length?`You tried ${tried.length===1?'one door':tried.length+' doors'}. `:''}It hears running, doors and drawers. When it comes for the noise, leave the lock and hide: your work on it isn’t lost. If it sounds like Sam and he’s next to you, don’t follow it.`,'Try again',false,true)}
function win(){if(mode!=='play')return;mode='won';release();unlock();quiet(1,.3);hit('win');menu('You both got out',`It took you ${clock(runT)}. Sam doesn’t say a word until the house is out of sight. Then he asks, very quietly, whose hand you were holding before you took his.`,'Escape again',false,true)}
let goal='',useT='',samT='';
function hud(){
  let g;if(act==='ask')g='Talk to Sam';else if(act==='follow')g='Go with Sam to his room';else if(act==='bed')g='Check under the bed';else if(act==='look')g='';else if(rage)g='Get to the car!';else if(exit&&exit.unl)g=`Bring Sam to the ${exit.name}`;else g=(map?`Get out by the ${exit.name}`:'Find a way out')+tried.map(d=>`<br><s>${d.name.charAt(0).toUpperCase()+d.name.slice(1)}</s>`).join('');
  if(g!==goal)$('goal').innerHTML=goal=g;
  const t=act==='look'?null:target(),u=t?(touch?t.s:'E: '+t.s.charAt(0).toLowerCase()+t.s.slice(1)+(t.t==='sam'?'   Q: ask who’s in there':t.t==='hide'&&near(2.6)&&!rage?(sam.at?'':'   Q: hide Sam here'):'')):'';if(u!==useT)$('use').textContent=useT=u;
  $('bar').hidden=!me.search&&!force;$('bar').firstElementChild.style.width=(force?force.d.work/T.pry:me.search?me.search.t/1.25:0)*100+'%';
  {const v=act==='play'&&!rage&&!sam.fake||act==='play'&&sam.fake;$('sam').hidden=!v;if(v){const n=sam.fake?'hidden':sam.cry?'crying':MOOD.find(q=>sam.fear<=q[0])[1],s=`Sam: ${sam.at?(me.hid===sam.at?'with you, ':'hiding, ')+(sam.fake?'quiet':n):n+(sam.hand?', holding your hand':'')}`;if(s!==samT)$('samT').textContent=samT=s;$('samB').style.width=(sam.fake?20:sam.fear*100)+'%';$('sam').className=sam.cry?'bad':sam.fear>.7?'warn':''}}
  $('wind').style.opacity=me.wind<.99?1:0;$('wind').firstElementChild.style.width=me.wind*100+'%';$('dot').hidden=!!me.hid||act==='look';
}

/* ---------- controls ---------- */
let drag=touch,locked=false,dragId=null,px=0,py=0,stickId=null;const view=$('view');
function lock(){if(touch||!view.requestPointerLock)return;try{const r=view.requestPointerLock();if(r&&r.catch)r.catch(()=>{drag=true})}catch(e){drag=true}}
document.addEventListener('pointerlockerror',()=>{drag=true});
document.addEventListener('pointerlockchange',()=>{const n=document.pointerLockElement===view;if(n)drag=false;else if(locked)pause();locked=n});
function turnView(dx,dy,k){if(act==='look'||mode!=='play')return;me.yaw-=dx*k;me.pitch=clamp(me.pitch-dy*k,-1.4,1.4);if(me.hid){let d=me.yaw-me.hid.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));me.yaw=me.hid.yaw+clamp(d,-.75,.75);me.pitch=clamp(me.pitch,-.35,.35)}}
document.addEventListener('mousemove',e=>{if(locked)turnView(clamp(e.movementX,-200,200),clamp(e.movementY,-200,200),.0021)});
const flip=()=>{if(me.hid||blind>0||act!=='play')return;me.light=!me.light;if(ac)puff(3200,.03,.2,'bandpass')};
addEventListener('keydown',e=>{
  if(['play','again','mute'].includes(e.target.id)&&(e.code==='Space'||e.code==='Enter'))return;
  if(e.code==='KeyM'&&!e.repeat)return void $('mute').click();
  if(mode==='play'){
    if(/^(Space|Arrow)/.test(e.code)||(e.ctrlKey&&/^Key[WASDEFC]$/.test(e.code)))e.preventDefault();
    if(e.code==='Escape'||e.code==='KeyP')return pause();
    if(e.code==='KeyE'&&!e.repeat)use();if(e.code==='KeyF'&&!e.repeat)flip();if(e.code==='KeyQ'&&!e.repeat)hand();keys[e.code]=1;
  }else if(e.code==='Enter'&&mode!=='eat'&&!$('play').disabled)start(false);
});
addEventListener('keyup',e=>{keys[e.code]=0});addEventListener('blur',()=>pause());document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
view.addEventListener('pointerdown',e=>{
  if(mode!=='play')return;
  if(e.pointerType==='mouse'){if(locked)use();else{lock();if(drag){dragId=e.pointerId;px=e.clientX;py=e.clientY;view.setPointerCapture(e.pointerId)}}return}
  $('touch').hidden=false;view.setPointerCapture(e.pointerId);
  if(e.clientX<innerWidth*.42&&stickId===null){stickId=e.pointerId;moveStick(e)}else if(dragId===null){dragId=e.pointerId;px=e.clientX;py=e.clientY}
});
function moveStick(e){const b=$('stick').getBoundingClientRect(),x=(e.clientX-b.left-b.width/2)/50,y=(e.clientY-b.top-b.height/2)/50,n=Math.max(1,Math.hypot(x,y));stick.x=x/n;stick.y=y/n;$('nub').style.transform=`translate(${stick.x*36}px,${stick.y*36}px)`}
view.addEventListener('pointermove',e=>{if(e.pointerId===stickId)moveStick(e);else if(e.pointerId===dragId&&!locked){turnView(e.clientX-px,e.clientY-py,.0052);px=e.clientX;py=e.clientY}});
for(const t of['pointerup','pointercancel'])view.addEventListener(t,e=>{if(e.pointerId===stickId){stickId=null;stick.x=stick.y=0;$('nub').style.transform=''}if(e.pointerId===dragId)dragId=null});
const tap=(id,f)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();if(mode==='play')f($(id))});
tap('tUse',use);tap('tHand',hand);tap('tHush',b=>{keys.Hush=1;b.className='on'});for(const n of['pointerup','pointercancel','pointerleave'])$('tHush').addEventListener(n,()=>{keys.Hush=0;$('tHush').className=''});tap('tLight',flip);tap('tRun',b=>{keys.ShiftLeft=keys.ShiftLeft?0:1;keys.KeyC=0;$('tSneak').className='';b.className=keys.ShiftLeft?'on':''});tap('tSneak',b=>{keys.KeyC=keys.KeyC?0:1;keys.ShiftLeft=0;$('tRun').className='';b.className=keys.KeyC?'on':''});
$('play').addEventListener('click',()=>start(false));$('again').addEventListener('click',()=>start(true));
$('mute').addEventListener('click',()=>{muted=!muted;if(ac){master.gain.setTargetAtTime(muted?0:.85,ac.currentTime,.02);loud.gain.value=muted?0:.96}$('mute').textContent=muted?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',muted);$('mute').blur()});
$('keys').innerHTML=(touch?[['Left thumb','move'],['Right thumb','look'],['Use','doors, drawers, hiding places'],['Sneak','quiet, and hidden behind low furniture'],['Hand','hold Sam’s hand, hide him, or ask who’s there'],['Hush','hold to calm him']]:[['W A S D','move'],['Mouse','look (left and right arrows also turn)'],['E or click','doors, drawers, hiding places'],['Shift','run, which is loud'],['C','sneak'],['F','flashlight'],['Q','hold Sam’s hand, hide him, or ask who’s there'],['R','hold to hush him'],['Esc','pause']]).map(k=>`<dt>${k[0]}</dt><dd>${k[1]}</dd>`).join('');

/* ---------- loop ---------- */
// drop detail in steps on slow machines, on the start screen too, and leave time for clicks
let tier=0,seen=0;
function pace(raw){
  if(document.hidden||++seen<4||raw>5){slow=frames=0;return}
  slow+=raw;frames++;if(slow<1.5||frames<4)return;
  const avg=slow/frames;slow=frames=0;
  if(tier===0&&avg>.036||tier===1&&avg>.06){tier++;low=true;R3.setPixelRatio(tier===1?.8:.45);size()}
}
const next=()=>tier>1&&mode!=='play'&&mode!=='eat'?setTimeout(()=>requestAnimationFrame(frame),300):requestAnimationFrame(frame);
const DT=1/60;let prev=0,acc=0;
function frame(now){
  const raw=(now-prev)/1000||0,dt=Math.min(.05,raw);prev=now;
  if(mode==='play'){
    turnView((keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),0,2.2*dt);acc+=dt;while(acc>=DT&&mode==='play'){step(DT);acc-=DT}if(mode==='play')hud();
  }else if(mode!=='pause')time+=dt;
  if(mode==='eat'){eatT+=dt;$('hud').hidden=true;if(eatT>2.6)dead()}
  pace(raw);ambience(dt);draw(dt);next();
}
function boot(){
  const fail=e=>{console.error(e);$('text').textContent='This game needs 3D graphics, and this browser could not start them. Try a current version of Chrome, Edge, Firefox or Safari.';$('play').textContent='Cannot start'};
  if(!window.THREE)return fail('three.js did not load');
  for(const k of[...Object.keys(LINES),'x_under','x_catch','x_breath','x_cry'])fetch(k+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(b=>{raw[k]=b;if(ac&&!buf[k])ac.decodeAudioData(b.slice(0)).then(q=>{buf[k]=q})}).catch(e=>console.warn(k,e));
  const files={shut:'face-shut.webp',open:'face-open.webp',floor:'floor.jpg',wall:'wall.jpg'},n=Object.keys(files).length;let left=n;
  for(const k in files)new THREE.TextureLoader().load(files[k],t=>{tx[k]=t;$('play').textContent=`Loading ${n-(--left)} of ${n}`;if(left)return;
    try{build();for(const d of[samDoor,myDoor])d.open=d.want=1;sam.x=3.05;sam.z=3.35;sam.yaw=-2.2;$('play').disabled=false;$('play').textContent='Start';requestAnimationFrame(frame)}catch(e){fail(e)}},undefined,()=>fail(files[k]+' did not load'));
}
window.bed={hand,samReset,near,get took(){return took},get wrongSam(){return wrongSam},me,it,sam,keys,T,H,step,use,reset,target,start,noise,EYE,get mode(){return mode},set mode(v){mode=v},get act(){return act},set act(v){act=v},get tried(){return tried},get exit(){return exit},set exit(v){exit=v},get fake(){return fake},set fake(v){fake=v},get told(){return told},get buf(){return buf},get blind(){return blind},get force(){return force},get wface(){return wface},set wface(v){wface=v},FACE,swapPictures,get lookT(){return lookT},get eatT(){return eatT},get rage(){return rage},go,walkTo};
if(window.claude?.hot?.ready)window.claude.hot.ready(boot);else boot();
}
