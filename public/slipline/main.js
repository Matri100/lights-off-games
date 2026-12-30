{
const $=i=>document.getElementById(i),{clamp}=SIM,fmt=n=>n.toLocaleString('en-US');
const touch=matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches;
let S=null,mode='load',me=null,run=null,board=null,tab='day',best=0,sens=1,lastName='';
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem((k==='me'?'nf-':'sl-')+k);localStorage.setItem((k==='me'?'nf-':'sl-')+k,v)}catch(e){return null}};
best=+store('best')||0;sens=clamp(+store('sens')||1,.2,3);try{me=JSON.parse(store('me')||'null')}catch(e){}
/* ---------- scoreboard ---------- */
const api=async(u,o)=>{const r=await fetch(u,o?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)}:undefined);const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||r.status),{code:r.status});return j};
async function join(reroll){
  try{const o=me?{id:me.id,key:me.key}:{};if(!me||reroll){me=await api('/api/name',o);store('me',JSON.stringify(me))}}catch(e){if(e.code===403&&me){me=null;return join()}if(reroll)$('boardNote').textContent='Couldn’t get a new name. Try again in a minute.'}
  $('name').textContent=me?me.name:'offline';$('roll').hidden=!me;await refresh()}
async function refresh(){try{board=await api('/api/scores?game=slipline&id='+encodeURIComponent(me?me.id:''));$('boardNote').textContent=''}catch(e){$('boardNote').textContent='The scoreboard can’t be reached right now. You can still play.'}table()}
function table(){
  const b=board&&board[tab],T=$('rows');T.textContent='';for(const k of['day','all']){$('t-'+k).setAttribute('aria-selected',tab===k)}
  if(!b)return;if(!b.top.length){const li=document.createElement('li');li.className='none';li.textContent=tab==='day'?'Nobody has flown in the last 24 hours. Be first.':'No scores yet. Be first.';T.append(li);return}
  const row=r=>{const li=document.createElement('li');if(r.you)li.className='you';for(const [c,t] of[['r',r.rank],['n',r.name],['s',fmt(r.score)]]){const s=document.createElement('span');s.className=c;s.textContent=t;li.append(s)}T.append(li)};b.top.slice(0,10).forEach(row);if(b.you&&b.you.rank>10)row(b.you)}
/* ---------- screens ---------- */
function show(h,x,b){$('head').textContent=h;$('text').innerHTML=x;$('play').textContent=b;$('menu').hidden=false;$('hud').hidden=true}
function begin(){
  SOUND.start();if(mode==='pause'){resume();return}
  S=SIM.make();VIEW.reset();mode='play';$('menu').hidden=true;$('hud').hidden=false;$('stats').hidden=true;$('keys').hidden=true;pops.length=0;$('pops').textContent='';hudReset();lock();SOUND.say('v_go',1);run=null;tips=store('tips')?99:0;tipT=1.2;
  if(me)api('/api/run',{id:me.id,key:me.key,game:'slipline'}).then(r=>{run=r.run}).catch(()=>{})}
function resume(){mode='play';$('menu').hidden=true;$('hud').hidden=false;lock()}
function pause(){if(mode!=='play')return;mode='pause';release();SOUND.pause();unlock();show('Paused','The storm is waiting too.','Keep flying');$('keys').hidden=false;$('stats').hidden=true}
async function over(k){
  mode='over';release();unlock();const s=S,rec=Math.round(s.score)>best;if(rec){best=Math.round(s.score);store('best',best)}store('tips',1);SOUND.say(k==='fell'?'v_fell':'v_caught',1);if(rec&&s.score>0)setTimeout(()=>SOUND.say('v_best',1),3000);
  setTimeout(()=>{if(mode!=='over')return;show(fmt(Math.round(s.score))+' points',`${k==='fell'?'You fell into the clouds.':'The storm caught you.'} ${rec?'That’s your best run so far.':`Your best is ${fmt(best)}.`}`,'Fly again');
    $('stats').hidden=false;$('stats').innerHTML=[['Distance',(s.dist/1000).toFixed(1)+' km'],['Deliveries',s.drops],['Longest combo',s.maxCombo],['Close calls',s.close],['Top speed',Math.round(s.top*3.6)+' km/h'],['Time',`${Math.floor(s.t/60)}:${String(Math.floor(s.t%60)).padStart(2,'0')}`]].map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('');$('rank').textContent='';
    if(!me||s.score<=0)return void refresh();if(!run){$('rank').textContent='This run couldn’t be added to the scoreboard.';return void refresh()}
    api('/api/score',{game:'slipline',id:me.id,key:me.key,run,score:Math.round(s.score),kills:s.drops,combo:s.maxCombo,secs:Math.floor(s.real)}).then(b=>{board=b;table();const d=b.day.you,a=b.all.you;const mine=a&&a.score===Math.round(s.score);$('rank').textContent=mine?`You’re number ${a.rank} of ${b.all.players} on the all-time board.`:d&&d.score===Math.round(s.score)?`That puts you at number ${d.rank} today.`:'';if(mine&&a.rank===1&&b.all.players>1)setTimeout(()=>SOUND.say('v_top',1),4200)}).catch(()=>{$('rank').textContent='The scoreboard didn’t accept this run. Your own best is still saved here.'});run=null},1300)}
/* ---------- HUD ---------- */
const pops=[];let hudC={},hitT=0,headT=0,tips=0,tipT=0,msgT=0,auto=0;
function hudReset(){hudC={};$('msg').textContent='';msgT=0;auto=0}
const set=(id,v)=>{if(hudC[id]!==v){hudC[id]=v;$(id).textContent=v}},css=(id,k,v)=>{const q=id+k;if(hudC[q]!==v){hudC[q]=v;$(id).style[k]=v}},flag=(id,c,v)=>{const q=id+'.'+c;if(hudC[q]!==v){hudC[q]=v;$(id).classList.toggle(c,v)}};
function msg(t,s=2.4,c=''){$('msg').textContent=t;$('msg').className=c;msgT=s}
function pop(v){const e=document.createElement('div');e.className='pop'+(v.air?' air':'');const b=document.createElement('b');b.textContent='+'+fmt(v.n);e.append(b,document.createTextNode(' '+v.label));$('pops').append(e);pops.push({e,x:v.x,y:v.y,z:v.z,t:0,dx:(Math.random()-.5)*40});if(pops.length>7)pops.shift().e.remove()}
const T0=touch?'Press and hold':'Hold left click';
const TIPS=[[touch?'Run off the edge, then press and hold anywhere to swing.':'Run off the edge, then hold left click to swing.',()=>S.lined>=1],['Let go while you’re rising. That throws you forward.',()=>S.clean>=2],[touch?'Slide your finger to steer.':'Move the mouse to steer.',()=>S.dist>420],['Fly through the golden ring to deliver.',()=>S.drops>=1||S.dist>1250],[touch?'Hold Dive, then swing: falling turns into speed.':'Hold Shift to dive, then swing: falling turns into speed.',()=>S.dived>.8],[touch?'Tap Flip in the air for points. Pass close to walls for more.':'Press Space in the air to flip. Pass close to walls for more.',()=>S.flips>=2],[touch?'In trouble? Tap Zip to shoot forward.':'In trouble? Right click to zip forward.',()=>S.zips>=1]];
// a marker sits on the thing, or on the edge of the screen in its direction
function mark(m,x,y,z,t,edge){const q=VIEW.project(x,y,z);let X=q.x,Y=q.y,off=!q.on;if(off&&!edge){m.e.classList.remove('show');return}if(off){let a=q.nx,b=q.ny;if(q.behind){a=-a;b=-b}const k=1/Math.max(Math.abs(a),Math.abs(b),.01);X=(a*k*.88*.5+.5)*innerWidth;Y=(-b*k*.58*.5+.5)*innerHeight}m.e.classList.add('show');m.e.classList.toggle('left',X>innerWidth-120);m.e.style.transform=`translate(${X.toFixed(0)}px,${Y.toFixed(0)}px)`;if(m.t!==t){m.t=t;m.s.textContent=t}}
let hoopM=null;
function hud(raw){
  const p=S.p;set('score',fmt(Math.round(S.score/10)*10));const m=S.mult();set('combo',S.combo>1?`x${m.toFixed(1).replace(/\.0$/,'')}`:'');set('chain',S.combo>1?`${S.combo} combo`:'');flag('comboBox','show',S.combo>1);css('comboBar','transform',`scaleX(${S.combo>1?clamp(S.comboT/SIM.T.combo,0,1).toFixed(2):0})`);
  const gap=Math.max(0,S.stretch());set('state',`Storm ${Math.round(gap)} m`);css('gapBar','transform',`scaleX(${clamp(gap/SIM.T.gap,0,1).toFixed(3)})`);flag('lb','warn',gap<70);
  set('km',`${(S.dist/1000).toFixed(1)} km`);set('saves',S.saves?`${S.saves} reserve line${S.saves>1?'s':''}`:'No reserve lines');flag('r-zip','on',p.zip>0);flag('r-hop','on',p.hop>0);
  const g=p.line||p.on==='roof'?null:S.reach();if(g){const q=VIEW.project(g.x,g.y,g.z);if(q.on){css('hookAt','transform',`translate(${q.x.toFixed(0)}px,${q.y.toFixed(0)}px)`);flag('hookAt','show',true)}else flag('hookAt','show',false)}else flag('hookAt','show',false);
  hoopM=hoopM||{e:$('hoopAt'),s:$('hoopD'),t:null};const h=S.hoops.find(o=>!o.done&&o.z<p.z-3);if(h&&p.z-h.z<420)mark(hoopM,h.x,h.y+h.r+3,h.z,`${Math.round((p.z-h.z)/5)*5} m`,true);else hoopM.e.classList.remove('show');

  if(msgT>0&&(msgT-=raw)<=0)$('msg').textContent='';
  if(tips<TIPS.length){tipT-=raw;if(tipT<=0){if(TIPS[tips][1]()){tips++;tipT=.7;set('tip','')}else set('tip',TIPS[tips][0])}}else set('tip','');
  for(let i=pops.length;i--;){const q=pops[i];q.t+=raw;const a=VIEW.project(q.x,q.y+q.t*1.3,q.z);if(q.t>1.15){q.e.remove();pops.splice(i,1);continue}q.e.style.transform=`translate(${clamp(a.behind?innerWidth/2:a.x+q.dx,90,innerWidth-150).toFixed(0)}px,${clamp(a.behind?innerHeight*.3:a.y,90,innerHeight-160).toFixed(0)}px)`;q.e.style.opacity=q.t<.8?1:(1.15-q.t)/.35}
}
function drain(){for(const [k,v] of S.out.splice(0)){
  VIEW.event(S,k,v);SOUND.event(S,k,v);
  if(k==='points'){if(v.label)pop(v)}else if(k==='line')S.lined=(S.lined||0)+1;else if(k==='zip')S.zips=(S.zips||0)+1;else if(k==='combo'){if(v%10===0)msg(`${v} combo!`,1.2,'hot')}else if(k==='drop')msg('Delivered',1.5,'hot');else if(k==='rescue')msg(v?'Reserve line!':'Last reserve line!',1.8,v?'cool':'bad');else if(k==='gust')msg(v>0?'Wind from the left':'Wind from the right',1.8,'cool');else if(k==='crack')msg('It won’t hold!',1.1,'bad');else if(k==='dropped'&&v>2)msg('Combo lost',.9);else if(k==='over')over(v)}
}
/* ---------- controls: a mouse and keys, or fingers ---------- */
const keys={};let drag=false,locked=false,px=0,py=0,mouse=false;const view=$('view'),fingers=new Map();
function release(){for(const k in keys)keys[k]=0;mouse=false;fingers.clear();pad.dive=0;if(S)Object.assign(S.in,{r:0,hold:false,dive:false})}
function lock(){if(touch)return;if(!view.requestPointerLock){drag=true;return}try{const r=view.requestPointerLock();if(r&&r.catch)r.catch(()=>{drag=true})}catch(e){drag=true}}
const unlock=()=>{if(document.pointerLockElement)document.exitPointerLock()},pad={dive:0};
document.addEventListener('pointerlockerror',()=>{drag=true});document.addEventListener('pointerlockchange',()=>{const n=document.pointerLockElement===view;if(n)drag=false;else if(locked&&mode==='play')pause();locked=n});
function turn(dx,dy){const p=S.p,k=.0021*sens;p.yaw-=dx*k;p.pitch=clamp(p.pitch-dy*k,-1.2,1.0)}
document.addEventListener('mousemove',e=>{if(mode!=='play'||touch)return;if(locked)turn(clamp(e.movementX,-300,300),clamp(e.movementY,-300,300));else if(drag){turn((e.clientX-px)*1.6,(e.clientY-py)*1.6);px=e.clientX;py=e.clientY}});
view.addEventListener('mousedown',e=>{if(mode!=='play'||touch)return;if(!locked&&!drag)return lock();px=e.clientX;py=e.clientY;if(e.button===0)mouse=true;if(e.button===2)S.zip()});addEventListener('mouseup',e=>{if(e.button===0)mouse=false});
view.addEventListener('contextmenu',e=>e.preventDefault());
view.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||mode!=='play')return;e.preventDefault();fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})});
addEventListener('pointermove',e=>{const f=fingers.get(e.pointerId);if(!f||mode!=='play')return;const k=2.3*Math.min(1.5,900/innerWidth);turn((e.clientX-f.x)*k,(e.clientY-f.y)*.35);if(Math.abs(e.clientX-f.x)>1)auto=-.35;f.x=e.clientX;f.y=e.clientY});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>fingers.delete(e.pointerId));
const press=(id,f,u)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(mode==='play'){b.classList.add('on');f()}});for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>{b.classList.remove('on');if(u)u()})};press('b-dive',()=>{pad.dive=1},()=>{pad.dive=0});press('b-flip',()=>S.jump());press('b-zip',()=>S.zip());
addEventListener('keydown',e=>{
  if(/^(BUTTON|INPUT)$/.test(e.target.tagName)&&(e.code==='Space'||e.code==='Enter'))return;if(e.code==='KeyM'&&!e.repeat)return void $('mute').click();
  if(mode==='play'){if(/^(Space|Arrow|Tab)/.test(e.code)||e.ctrlKey&&/^Key[WASDEFR]$/.test(e.code))e.preventDefault();if(e.code==='Escape'||e.code==='KeyP')return pause();keys[e.code]=1;if(e.repeat)return;if(e.code==='Space')S.jump();if(e.code==='KeyE')S.zip()}
  else if(e.code==='Enter'&&(mode==='menu'||mode==='pause'||mode==='over'&&!$('menu').hidden))begin()});
addEventListener('keyup',e=>{keys[e.code]=0});addEventListener('blur',()=>pause());document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
$('play').addEventListener('click',begin);$('roll').addEventListener('click',()=>{$('roll').disabled=true;join(true).finally(()=>{$('roll').disabled=false})});for(const k of['day','all'])$('t-'+k).addEventListener('click',()=>{tab=k;table()});
let muted=store('mute')==='1';const mutes=()=>{SOUND.mute(muted);$('mute').textContent=muted?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',muted)};$('mute').addEventListener('click',()=>{muted=!muted;store('mute',muted?1:0);mutes();$('mute').blur()});mutes();
$('sens').value=sens;$('sens').addEventListener('input',e=>{sens=+e.target.value;store('sens',sens)});
/* ---------- loop ---------- */
const DT=1/120;let prev=0,acc=0,demo=null,dw=0,dh=false;
function pilot(s,d){ // the courier on the title screen flies by itself
  const p=s.p,z=p.z-70;let a=Math.atan2(-(s.avenue(p.x,z)-p.x),70)-p.yaw;p.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,3*d);const l=p.line;if((dw-=d)<0){if(l){const q=((p.x-l.ax)*l.fx+(p.z-l.az)*l.fz)/l.L;if(q>.48&&p.vy>0){dh=false;dw=.25}else dh=true}else{dh=!!p.on&&p.on==='wall'||!p.on&&p.vy<-5&&p.y<92;if(!p.on&&p.vy>4&&p.air>.25&&Math.random()<d*.7)s.jump()}}s.in.hold=dh;s.god=1;s.storm=p.z+500;s.saves=2;s.dist=Math.min(s.dist,900);s.step(d);s.out.length=0;if(s.over){s.over=null}}
function frame(now){
  const raw=Math.min(.05,(now-prev)/1000||0),full=(now-prev)/1000||0;prev=now;requestAnimationFrame(frame);
  if(mode==='play'){const I=S.in,p=S.p;I.f=keys.KeyS||keys.ArrowDown?-1:1;I.r=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);I.hold=mouse||fingers.size>0;I.dive=!!(keys.ShiftLeft||keys.ShiftRight||pad.dive);if(p.dive)S.dived=(S.dived||0)+raw;
    if(touch&&(auto+=raw)>0){const h=S.hoops.find(o=>!o.done&&o.z<p.z-14&&p.z-o.z<170),z=h?h.z:p.z-75,x=h?h.x:S.avenue(p.x,z);let a=Math.atan2(-(x-p.x),-(z-p.z))-p.yaw;p.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,1.5*raw);p.pitch*=Math.exp(-1.5*raw)} // on a phone the view eases back to the avenue when you're not steering
    S.real=(S.real||0)+raw;acc+=raw;while(acc>=DT&&mode==='play'){S.step(DT);acc-=DT;if(S.over)break}drain();if(mode==='play')hud(raw)}
  VIEW.pace(full);if(mode==='menu'&&demo){acc+=raw;while(acc>=DT){pilot(demo,DT);acc-=DT}}const s=mode==='menu'?demo:S||demo;SOUND.frame(s,mode,raw);VIEW.draw(s,raw,mode)}
function boot(){
  const fail=e=>{console.error(e);$('text').textContent='This game needs 3D graphics, and this browser couldn’t start them. Try a current version of Chrome, Edge, Firefox or Safari.';$('play').textContent='Cannot start'};if(!window.THREE)return fail('three.js did not load');
  if(touch){document.body.classList.add('touch');$('keys').innerHTML='<dt>Press and hold</dt><dd>throw a line and swing. Let go on the way up</dd><dt>Slide</dt><dd>steer</dd><dt>Buttons</dt><dd>dive, flip and zip</dd>'}
  join();SOUND.load();setTimeout(()=>{try{VIEW.init(view);demo=SIM.make();for(let i=0;i<240;i++)pilot(demo,DT);mode='menu';$('play').disabled=false;$('play').textContent='Fly';requestAnimationFrame(frame)}catch(e){fail(e)}},30)}
window.slip={get S(){return S},get mode(){return mode},set mode(m){mode=m},begin,drain,keys,hud,VIEW,SOUND,get board(){return board},get me(){return me}};
boot();
}
