{
const $=i=>document.getElementById(i),{clamp,lerp}=SIM,W=WORLD,fmt=n=>n.toLocaleString('en-US'),GAME='slipline-flow';
const touch=G.lite;let S=null,mode='load',me=null,run=null,runT=0,board=null,tab='day',best=0,sens=1,goal=null,time=0;
const store=(k,v)=>{const n=(k==='me'?'nf-':'sl2-')+k;try{if(v===undefined)return localStorage.getItem(n);localStorage.setItem(n,v)}catch(e){return null}};
best=+store('best')||0;sens=clamp(+store('sens')||1,.2,3);try{me=JSON.parse(store('me')||'null')}catch(e){}
const saved=(()=>{try{const o=JSON.parse(store('found')||'{}');return{l:Array.isArray(o.l)?o.l:[],m:Array.isArray(o.m)?o.m:[],a:Array.isArray(o.a)?o.a:[]}}catch(e){return{l:[],m:[],a:[]}}})();
const keep=()=>store('found',JSON.stringify({l:[...S.letters],m:[...S.marks],a:[...S.areas]}));
/* ---------- scoreboard ---------- */
const api=async(u,o)=>{const r=await fetch(u,o?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)}:undefined);const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||r.status),{code:r.status});return j};
async function join(reroll){
  try{const o=me?{id:me.id,key:me.key}:{};if(!me||reroll){me=await api('/api/name',o);store('me',JSON.stringify(me))}}catch(e){if(e.code===403&&me){me=null;return join()}if(reroll)$('boardNote').textContent='Couldn’t get a new name. Try again in a minute.'}
  $('name').textContent=me?me.name:'offline';$('roll').hidden=!me;await refresh()}
async function refresh(){try{board=await api('/api/scores?game='+GAME+'&id='+encodeURIComponent(me?me.id:''));$('boardNote').textContent=''}catch(e){$('boardNote').textContent='The scoreboard can’t be reached right now. You can still play.'}table()}
function table(){
  const b=board&&board[tab],T=$('rows');T.textContent='';for(const k of['day','all'])$('t-'+k).setAttribute('aria-selected',tab===k);
  if(!b)return;if(!b.top.length){const li=document.createElement('li');li.className='none';li.textContent=tab==='day'?'Nobody has flown in the last 24 hours. Be first.':'No scores yet. Be first.';T.append(li);return}
  const row=r=>{const li=document.createElement('li');if(r.you)li.className='you';for(const [c,t] of[['r',r.rank],['n',r.name],['s',fmt(r.score)]]){const s=document.createElement('span');s.className=c;s.textContent=t;li.append(s)}T.append(li)};b.top.slice(0,10).forEach(row);if(b.you&&b.you.rank>10)row(b.you)}
function ticket(){run=null;if(!me)return;api('/api/run',{id:me.id,key:me.key,game:GAME}).then(r=>{run=r.run;runT=time}).catch(()=>{})}
function send(f){ // your best flow goes to the scoreboard
  if(!run||!me)return;const r=run,secs=Math.min(7200,Math.floor(time-runT));run=null;api('/api/score',{game:GAME,id:me.id,key:me.key,run:r,score:f,kills:S.letters.size,combo:Math.min(9999,Math.round(S.lastChain||0)),secs}).then(b=>{board=b;table();const a=b.all.you;if(a&&a.score===f&&b.all.players>1)$('rank').textContent=`Your best flow is number ${a.rank} of ${b.all.players} on the all-time board.`}).catch(()=>{}).finally(ticket)}
/* ---------- screens ---------- */
function begin(){
  SOUND.start();if(mode==='pause'){mode='play'}else{S=SIM.make();for(const l of saved.l)S.letters.add(l);for(const m of saved.m)S.marks.add(m);for(const a of saved.a)S.areas.add(a);S.best=best;VIEW.reset();mode='play';SOUND.say('v_go',1);tips=store('tips')?99:0;tipT=1.4;ticket();here=-1}
  $('menu').hidden=true;$('hud').hidden=false;$('stop').hidden=!touch;lock()}
function pause(){if(mode==='map')shut();if(mode!=='play')return;mode='pause';release();SOUND.pause();unlock();$('head').textContent='Paused';$('text').textContent=`You’ve found ${S.letters.size} of 80 letters and ${S.marks.size} of 10 great places. Your best flow is ${fmt(best)}.`;$('play').textContent='Keep flying';$('again').hidden=false;$('menu').hidden=false;$('hud').hidden=true;$('stop').hidden=true;refresh()}
/* ---------- the map ---------- */
const PAL=[['#d8a765','#a8713f'],['#5f8ea0','#2f5a70'],['#b5573d','#7a2f22'],['#dfe3cf','#8fae86'],['#8c5a4a','#5e3a33'],['#5f8f4a','#446b36']];let base=null;
const mx=(v,n)=>(v/64+22.5)/45*n;
function drawBase(){base=G.canvas(1400,1400,(g,n)=>{g.clearRect(0,0,n,n);const q=n/45;g.fillStyle='#e9dfc9';for(let i=-23;i<23;i++)for(let j=-23;j<23;j++)if(W.district(i,j)>=0)g.fillRect((i+22.5)*q-.5,(j+22.5)*q-.5,q+1,q+1);for(let i=-23;i<23;i++)for(let j=-23;j<23;j++){const b=W.block(i,j);if(b.d<0)continue;if(b.d===5){g.fillStyle='#7ea864';g.fillRect((i+22.5)*q-.5,(j+22.5)*q-.5,q+1,q+1);g.fillStyle='#4f7d40';for(const t of b.trees){g.beginPath();g.arc(mx(t.x,n),mx(t.z,n),t.r/64*q*.9,0,7);g.fill()}continue}for(const o of b.boxes){const k=clamp(o.y1/(b.d===1?260:70),0,1),c=PAL[b.d];g.fillStyle=c[1];g.globalAlpha=1;g.fillRect(mx(o.x0,n),mx(o.z0,n),(o.x1-o.x0)/64*q,(o.z1-o.z0)/64*q);g.globalAlpha=k*.85;g.fillStyle=c[0];g.fillRect(mx(o.x0,n),mx(o.z0,n),(o.x1-o.x0)/64*q,(o.z1-o.z0)/64*q);g.globalAlpha=1}}
  g.fillStyle='#4b93a5';g.beginPath();g.ellipse(mx(-400,n),mx(-45,n),70/64*q,50/64*q,0,0,7);g.fill()})}
const label=(g,t,x,y,s,c='#fffaf0')=>{g.font=`800 ${s}px "Bricolage Grotesque","Arial Narrow",sans-serif`;g.textAlign='center';g.lineWidth=s*.28;g.strokeStyle='#0d2c35';g.lineJoin='round';g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y)};
const arrow=(g,x,y,a,s)=>{g.save();g.translate(x,y);g.rotate(-a);g.beginPath();g.moveTo(0,-s);g.lineTo(s*.7,s*.8);g.lineTo(0,s*.4);g.lineTo(-s*.7,s*.8);g.closePath();g.fillStyle='#ffb02e';g.strokeStyle='#0d2c35';g.lineWidth=s*.3;g.stroke();g.fill();g.restore()};
const gem=(g,x,y,s,c)=>{g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillStyle='#0d2c35';g.fillRect(-s-2,-s-2,s*2+4,s*2+4);g.fillStyle=c;g.fillRect(-s,-s,s*2,s*2);g.restore()};
const CENT=[[ -2,4,'Old Town'],[9,-7,'The Spires'],[5,14,'Lantern Quarter'],[-14,-7,'Hanging Gardens'],[16,8,'Harbour'],[-7.5,-1.5,'Hollow Park']];
function drawMap(){const c=$('map'),g=c.getContext('2d'),n=1400,p=S.p;g.clearRect(0,0,n,n);g.drawImage(base,0,0);for(const [i,j,t] of CENT)label(g,t,mx(i*64,n),mx(j*64,n),40);for(const l of W.letters)if(S.letters.has(l.id)){g.fillStyle='#fffaf0';g.strokeStyle='#0d2c35';g.lineWidth=3;g.beginPath();g.arc(mx(l.x,n),mx(l.z,n),6,0,7);g.stroke();g.fill()}else if(S.areas.has(W.district(Math.floor(l.x/64),Math.floor(l.z/64)))){g.fillStyle='#ffb02e';g.strokeStyle='#0d2c35';g.lineWidth=3;g.beginPath();g.arc(mx(l.x,n),mx(l.z,n),7,0,7);g.stroke();g.fill()}
  for(const l of W.LAND){const x=mx(l.x,n),y=mx(l.z,n),got=S.marks.has(l.id);gem(g,x,y,goal===l?15:10,got?'#7ff0dc':'#ffcf6b');label(g,l.name,x,y-24,24,got?'#7ff0dc':'#ffcf6b')}arrow(g,mx(p.x,n),mx(p.z,n),p.yaw,24)
  $('mapNote').textContent=`Orange dots are lost letters in the districts you’ve been to: ${S.letters.size} of 80 found. Pick a place to be pointed there.`;const U=$('places');U.textContent='';for(const l of W.LAND){const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.textContent=l.name;const s=document.createElement('small');s.textContent=S.marks.has(l.id)?'found':'';b.append(s);b.className=(S.marks.has(l.id)?'got ':'')+(goal===l?'on':'');b.onclick=()=>pick(l);li.append(b);U.append(li)}$('mapGo').hidden=!(goal&&S.marks.has(goal.id))}
const pick=l=>{goal=goal===l?null:l;drawMap()};
function openMap(){if(mode!=='play')return;mode='map';release();unlock();$('mapBox').hidden=false;$('hud').hidden=true;$('stop').hidden=true;drawMap()}
function shut(){$('mapBox').hidden=true;$('hud').hidden=false;$('stop').hidden=!touch;mode='play';lock()}
$('map').addEventListener('click',e=>{const r=$('map').getBoundingClientRect(),s=Math.min(r.width,r.height),x=(e.clientX-r.left-(r.width-s)/2)/s*1400,y=(e.clientY-r.top-(r.height-s)/2)/s*1400;let q=null,d=60;for(const l of W.LAND){const k=Math.hypot(mx(l.x,1400)-x,mx(l.z,1400)-y);if(k<d){d=k;q=l}}if(q)pick(q)});
$('mapX').addEventListener('click',shut);$('mapT').addEventListener('click',()=>{shut();nextDay()});$('stop').addEventListener('click',()=>pause());$('mapGo').addEventListener('click',()=>{const p=S.p,l=goal;Object.assign(p,{x:l.x,z:l.z+(l.id==='wheel'?0:.01),y:l.y+3,vx:0,vy:0,vz:0,on:'air',line:null,wall:null,zip:null,base:null,perch:false});if(l.id==='twins')p.x+=11;VIEW.reset();goal=null;shut()});
let miniT=0;function mini(){const g=$('mini').getContext('2d'),n=336,p=S.p,z=2.1*1400/2880;g.save();g.clearRect(0,0,n,n);g.beginPath();g.arc(n/2,n/2,n/2,0,7);g.clip();g.fillStyle='#7fa9b5';g.fillRect(0,0,n,n);g.translate(n/2,n/2);g.rotate(p.yaw);g.scale(2.6,2.6);const X=mx(p.x,1400),Z=mx(p.z,1400);g.drawImage(base,X-92,Z-92,184,184,-92,-92,184,184);g.scale(1/2.6,1/2.6);const at=(x,z)=>[(mx(x,1400)-X)*2.6,(mx(z,1400)-Z)*2.6];for(const l of W.letters)if(!S.letters.has(l.id)){const [x,y]=at(l.x,l.z);if(x*x+y*y<25000){g.fillStyle='#ffb02e';g.strokeStyle='#0d2c35';g.lineWidth=3;g.beginPath();g.arc(x,y,8,0,7);g.stroke();g.fill()}}for(const l of W.LAND){let [x,y]=at(l.x,l.z);const d=Math.hypot(x,y);if(d>146&&l===goal){x*=146/d;y*=146/d}if(d<150||l===goal)gem(g,x,y,9,S.marks.has(l.id)?'#7ff0dc':'#ffcf6b')}g.restore();arrow(g,n/2,n/2,0,17)}
/* ---------- HUD ---------- */
let hudC={},tips=0,tipT=0,msgT=0,here=-1,moves=[];
const set=(id,v)=>{if(hudC[id]!==v){hudC[id]=v;$(id).textContent=v}},css=(id,k,v)=>{const q=id+k;if(hudC[q]!==v){hudC[q]=v;$(id).style[k]=v}},flag=(id,c,v)=>{const q=id+'.'+c;if(hudC[q]!==v){hudC[q]=v;$(id).classList.toggle(c,v)}};
function msg(t,s=2.6,sub=''){const m=$('msg');m.textContent=t;if(sub){const e=document.createElement('small');e.textContent=sub;m.append(e)}m.classList.add('show');msgT=s}
function move(v){const e=document.createElement('div');e.textContent=v.label;const b=document.createElement('b');b.textContent=fmt(v.n);e.append(b);$('moves').prepend(e);moves.unshift({e,t:0});if(moves.length>5)moves.pop().e.remove()}
const TIPS=[[touch?'Push the left side of the screen to run. Run right off the roof.':'Press W to run. Run right off the roof.',()=>S.p.on==='air'||S.dist>30],[touch?'Hold Swing.':'Hold left click to swing.',()=>S.swings>=1],[touch?'Let go while you’re rising, then hold Swing again.':'Let go while you’re rising, then hold again.',()=>S.swings>=4],[touch?'Tap Jump at the end of a swing to launch yourself.':'Press Space at the end of a swing to launch yourself.',()=>S.launches>=1],[touch?'Swing straight into a wall and keep pushing forward. You’ll run up it.':'Swing straight into a wall and keep holding W. You’ll run up it.',()=>S.wallT>1],[touch?'Look at a ledge and tap Zip. Tap Jump on the way to shoot off it.':'Look at a ledge and right click to zip there. Press Space on the way to shoot off it.',()=>S.zips>=1],[touch?'Hold Dive from somewhere high, then swing. Falling turns into speed.':'Hold Shift from somewhere high, then swing. Falling turns into speed.',()=>S.dived>.8],[touch?'Tap the round map to see the whole city.':'Press M for the map, and T to change the time of day.',()=>S.mapped]];
function mark(e,x,y,z,t){const q=VIEW.project(x,y,z);let X=q.x,Y=q.y;if(!q.on){let a=q.nx,b=q.ny;if(q.behind){a=-a;b=-b}const k=1/Math.max(Math.abs(a),Math.abs(b),.01);X=(a*k*.86*.5+.5)*innerWidth;Y=(-b*k*.58*.5+.5)*innerHeight}e.classList.add('show');e.classList.toggle('left',X>innerWidth-190);e.style.transform=`translate(${X.toFixed(0)}px,${Y.toFixed(0)}px)`;if(e.t!==t){e.t=t;e.lastChild.textContent=t}}
const at=(id,o)=>{if(o){const q=VIEW.project(o.x,o.y,o.z);if(q.on){css(id,'transform',`translate(${q.x.toFixed(0)}px,${q.y.toFixed(0)}px)`);flag(id,'show',true);return}}flag(id,'show',false)};
function hud(raw){
  const p=S.p;flag('flow','show',S.flow>=50);if(S.flow>=50){set('score',fmt(Math.round(S.flow/10)*10));const m=S.mult();set('mult',m>1.05?`x${m.toFixed(1)}`:'')}
  set('found',`${S.letters.size} of 80 letters`);if(here!==S.area){here=S.area;set('place',W.NAMES[here])}
  if((miniT+=raw)>.05){miniT=0;mini()}
  at('hookAt',p.line||p.on==='ground'||p.zip?null:S.reach());at('zipAt',p.zip?null:S.perchAt());
  if(goal){const d=Math.hypot(goal.x-p.x,goal.z-p.z);mark($('goal'),goal.x,Math.min(goal.y,p.y+140),goal.z,`${goal.name}, ${d<1000?Math.round(d/10)*10+' m':(d/1000).toFixed(1)+' km'}`);if(d<24&&p.y>goal.y-15)goal=null}else $('goal').classList.remove('show');
  if(msgT>0&&(msgT-=raw)<=0)$('msg').classList.remove('show');for(let i=moves.length;i--;){const m=moves[i];m.t+=raw;if(m.t>2)m.e.classList.add('go');if(m.t>2.6){m.e.remove();moves.splice(i,1)}}
  if(p.on==='wall'&&p.vy>3)S.wallT=(S.wallT||0)+raw;if(tips<TIPS.length){tipT-=raw;if(tipT<=0){if(TIPS[tips][1]()){tips++;tipT=.8;set('tip','');if(tips===TIPS.length)store('tips',1)}else set('tip',TIPS[tips][0])}}else set('tip','')}
function drain(){for(const [k,v] of S.out.splice(0)){
  VIEW.event(S,k,v);SOUND.event(S,k,v);S.lastChain=Math.max(S.chain,S.flow?S.lastChain||0:0);
  if(k==='style')move(v);else if(k==='zip')S.zips=(S.zips||0)+1;else if(k==='release'&&v.good&&v.kind==='jump')S.launches=(S.launches||0)+1;
  else if(k==='area'){msg(W.NAMES[v.d],2.4,v.nw?'New district':'');keep()}
  else if(k==='letter'){msg('Lost letter',1.8,`${S.letters.size} of 80`);keep()}
  else if(k==='mark'){msg(v.name,3.2,`${S.marks.size} of 10 great places`);keep()}
  else if(k==='bank'){const rec=v.f>best;if(rec){best=v.f;store('best',best);if(v.f>=1000){SOUND.say('v_best');send(v.f)}}if(v.f>=1000)msg(fmt(v.f),1.8,rec?'Your best flow':'Flow')}}}
/* ---------- controls ---------- */
const keys={};let drag=false,locked=false,px=0,py=0,mouse=false,steerT=9;const view=$('view'),pad={swing:0,dive:0},stick={id:null,x:0,y:0,dx:0,dy:0},look={id:null,x:0,y:0};
function release(){for(const k in keys)keys[k]=0;mouse=false;pad.swing=pad.dive=0;stick.id=look.id=null;stick.dx=stick.dy=0;$('stick').classList.remove('show');if(S)Object.assign(S.in,{f:0,r:0,hold:false,dive:false,jump:false})}
function lock(){if(touch)return;if(!view.requestPointerLock){drag=true;return}try{const r=view.requestPointerLock();if(r&&r.catch)r.catch(()=>{drag=true})}catch(e){drag=true}}
const unlock=()=>{if(document.pointerLockElement)document.exitPointerLock()};
document.addEventListener('pointerlockerror',()=>{drag=true});document.addEventListener('pointerlockchange',()=>{const n=document.pointerLockElement===view;if(n)drag=false;else if(locked&&mode==='play')pause();locked=n});
function turn(dx,dy){const p=S.p,k=.0021*sens;p.yaw-=dx*k;p.pitch=clamp(p.pitch-dy*k,-1.35,1.2);steerT=0}
document.addEventListener('mousemove',e=>{if(mode!=='play'||touch)return;if(locked)turn(clamp(e.movementX,-300,300),clamp(e.movementY,-300,300));else if(drag){turn((e.clientX-px)*1.6,(e.clientY-py)*1.6);px=e.clientX;py=e.clientY}});
view.addEventListener('mousedown',e=>{if(mode!=='play'||touch)return;if(!locked&&!drag)return lock();px=e.clientX;py=e.clientY;if(e.button===0)mouse=true;if(e.button===2)S.zip()});addEventListener('mouseup',e=>{if(e.button===0)mouse=false});view.addEventListener('contextmenu',e=>e.preventDefault());
view.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||mode!=='play')return;e.preventDefault();if(e.clientX<innerWidth*.45&&stick.id===null){Object.assign(stick,{id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0});const s=$('stick');s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';s.firstElementChild.style.transform='';s.classList.add('show')}else if(look.id===null)Object.assign(look,{id:e.pointerId,x:e.clientX,y:e.clientY})});
addEventListener('pointermove',e=>{if(mode!=='play')return;if(e.pointerId===stick.id){let x=(e.clientX-stick.x)/52,y=(e.clientY-stick.y)/52;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick.dx=x;stick.dy=y;$('stick').firstElementChild.style.transform=`translate(${x*46}px,${y*46}px)`}else if(e.pointerId===look.id){const k=2.7;turn((e.clientX-look.x)*k,(e.clientY-look.y)*k*.8);look.x=e.clientX;look.y=e.clientY}});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId===stick.id){stick.id=null;stick.dx=stick.dy=0;$('stick').classList.remove('show')}if(e.pointerId===look.id)look.id=null});
const press=(id,f,u)=>{const b=$(id);let lx=0,ly=0,me=null;b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(mode!=='play')return;me=e.pointerId;lx=e.clientX;ly=e.clientY;try{b.setPointerCapture(me)}catch(_){}b.classList.add('on');f()});b.addEventListener('pointermove',e=>{if(e.pointerId!==me||mode!=='play')return;turn((e.clientX-lx)*2.7,(e.clientY-ly)*2.1);lx=e.clientX;ly=e.clientY});for(const n of['pointerup','pointercancel'])b.addEventListener(n,()=>{me=null;b.classList.remove('on');if(u)u()})}; // you can keep looking around with the thumb that holds a button
press('b-swing',()=>{pad.swing=1},()=>{pad.swing=0});press('b-dive',()=>{pad.dive=1},()=>{pad.dive=0});press('b-jump',()=>S.jump());press('b-zip',()=>S.zip());
$('mini').style.pointerEvents='auto';$('mini').addEventListener('click',()=>{if(S)S.mapped=1;openMap()});
const nextDay=()=>{const n=VIEW.nextDay();if(n){msg(n,1.6);if(n==='Night')SOUND.say('v_night')}};
addEventListener('keydown',e=>{
  if(/^(BUTTON|INPUT)$/.test(e.target.tagName)&&(e.code==='Space'||e.code==='Enter'))return;
  if(mode==='map'){if(/^(KeyM|Tab|Escape)$/.test(e.code)){e.preventDefault();shut()}return}
  if(mode==='play'){if(/^(Space|Arrow|Tab)/.test(e.code)||e.ctrlKey&&/^Key[WASDEFR]$/.test(e.code))e.preventDefault();if(e.code==='Escape'||e.code==='KeyP')return pause();if(e.code==='KeyM'||e.code==='Tab'){S.mapped=1;return openMap()}keys[e.code]=1;if(e.repeat)return;if(e.code==='Space')S.jump();if(e.code==='KeyE'||e.code==='KeyQ')S.zip();if(e.code==='KeyT'){S.mapped=1;nextDay()}}
  else if(e.code==='Enter'&&(mode==='menu'||mode==='pause'))begin()});
addEventListener('keyup',e=>{keys[e.code]=0});addEventListener('blur',()=>pause());document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
$('play').addEventListener('click',begin);$('again').addEventListener('click',()=>{mode='menu';begin()});$('roll').addEventListener('click',()=>{$('roll').disabled=true;join(true).finally(()=>{$('roll').disabled=false})});for(const k of['day','all'])$('t-'+k).addEventListener('click',()=>{tab=k;table()});
let muted=store('mute')==='1';const mutes=()=>{SOUND.mute(muted);$('mute').textContent=muted?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',muted)};$('mute').addEventListener('click',()=>{muted=!muted;store('mute',muted?1:0);mutes();$('mute').blur()});mutes();
$('sens').value=sens;$('sens').addEventListener('input',e=>{sens=+e.target.value;store('sens',sens)});
/* ---------- loop ---------- */
const DT=1/120;let prev=0,acc=0,demo=null,dw=0,dh=false,route=0;const RT=[[0,64],[0,-192],[256,-192],[256,64],[128,64],[128,320],[0,320]];
function pilot(s,d){ // the courier on the title screen flies by itself
  const p=s.p,g=RT[route%RT.length];if(Math.hypot(g[0]-p.x,g[1]-p.z)<34)route++;const o=RT[(route+RT.length-1)%RT.length],ax=Math.abs(g[0]-o[0])>1,tx=ax?p.x+Math.sign(g[0]-p.x)*46:g[0],tz=ax?g[1]:p.z+Math.sign(g[1]-p.z)*46;let a=Math.atan2(-(tx-p.x),-(tz-p.z))-p.yaw;p.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,3.4*d);const l=p.line;s.in.f=1;
  if((dw-=d)<0){if(l){const q=((p.x-l.ax)*l.fx+(p.z-l.az)*l.fz)/l.L;if(q>.5&&p.vy>0){if(Math.random()<.4)s.jump();dh=false;dw=.25}else dh=true}else{dh=p.on==='wall'?p.wall.t>.6:p.on==='ground'?!p.perch:p.vy<-5;if(p.perch)s.jump();if(p.on==='air'&&p.vy>4&&p.air>.25&&Math.random()<d*.8)s.jump()}}s.in.hold=dh;s.step(d);s.out.length=0;s.flow=0}
function frame(now){
  const full=(now-prev)/1000||0,raw=Math.min(.05,full);prev=now;requestAnimationFrame(frame);
  if(mode==='play'){time+=raw;if(run&&time-runT>5400)ticket();const I=S.in,p=S.p;let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),r=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);if(touch){f=Math.abs(stick.dy)<.22&&Math.hypot(stick.dx,stick.dy)<.5?0:-stick.dy;r=Math.abs(stick.dx)<.22?0:stick.dx;if(p.on!=='ground'&&p.on!=='wall'){f=f<-.6?-1:f>.2||Math.abs(r)>.3?1:f}}
    I.hold=mouse||!!pad.swing;if(!f&&!r&&(I.hold||p.line))f=1;I.f=f;I.r=r;I.dive=!!(keys.ShiftLeft||keys.ShiftRight||pad.dive);I.jump=!!keys.Space;if(p.dive)S.dived=(S.dived||0)+raw;
    steerT+=raw;const v=Math.hypot(p.vx,p.vz);if(touch&&steerT>.5&&v>6&&p.on!=='wall'){let a=Math.atan2(-p.vx,-p.vz)-p.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)<2.4)p.yaw+=a*Math.min(1,1.5*raw);p.pitch+=(-.06-p.pitch)*Math.min(1,.9*raw)}else if(steerT>1.6&&v>14&&p.on==='air')p.pitch+=(clamp(p.pitch,-.35,.25)-p.pitch)*Math.min(1,.8*raw); // the view settles behind you when you aren't steering
    acc+=raw;while(acc>=DT){S.step(DT);acc-=DT}drain();VIEW.draw(S,raw,mode);SOUND.frame(S,mode,raw);hud(raw);VIEW.pace(full);return}
  if(mode==='menu'&&demo){acc+=raw;while(acc>=DT){pilot(demo,DT);acc-=DT}}const s=S||demo;SOUND.frame(s,mode,raw);VIEW.pace(mode==='menu'?full:9);if(mode==='menu'||skip++%6===0)VIEW.draw(s,raw,mode==='map'?'pause':mode)}
let skip=0;
async function boot(){
  const fail=e=>{console.error(e);$('text').textContent='This game needs 3D graphics, and this browser couldn’t start them. Try a current version of Chrome, Edge, Firefox or Safari.';$('play').textContent='Cannot start'};if(!window.THREE)return fail('three.js did not load');
  if(touch){document.body.classList.add('touch');$('keys').innerHTML='<dt>Left thumb</dt><dd>run, steer, climb</dd><dt>Right thumb</dt><dd>look around, and the buttons</dd><dt>Hold Swing</dt><dd>swing. Let go on the way up</dd><dt>Jump</dt><dd>at the end of a swing it launches you. In the air it’s a trick</dd><dt>Zip</dt><dd>to the ledge you’re looking at</dd>'}
  join();SOUND.load();const step=t=>{$('play').textContent=t;return new Promise(r=>setTimeout(r,30))};await step('Loading');
  try{await VIEW.init(view,step);drawBase();demo=SIM.make();for(let i=0;i<900;i++)pilot(demo,DT);mode='menu';$('play').disabled=false;$('play').textContent='Fly';requestAnimationFrame(frame)}catch(e){fail(e)}}
window.slip={get S(){return S},get demo(){return demo},get mode(){return mode},set mode(m){mode=m},begin,drain,keys,hud,VIEW,SOUND,openMap,shut,get board(){return board},get me(){return me},get goal(){return goal},set goal(g){goal=g}};
boot().then(()=>{window.ok=1});
}
