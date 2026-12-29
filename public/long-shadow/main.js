{
const $=i=>document.getElementById(i),{clamp}=SIM,fmt=n=>n.toLocaleString('en-US');
const touch=matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches;
let S=null,mode='load',me=null,run=null,board=null,tab='day',best=0,sens=1,lastName='';
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem((k==='me'?'nf-':'ls-')+k);localStorage.setItem((k==='me'?'nf-':'ls-')+k,v)}catch(e){return null}};
best=+store('best')||0;sens=clamp(+store('sens')||1,.2,3);try{me=JSON.parse(store('me')||'null')}catch(e){}
/* ---------- scoreboard ---------- */
const api=async(u,o)=>{const r=await fetch(u,o?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)}:undefined);const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||r.status),{code:r.status});return j};
async function join(reroll){
  try{const o=me?{id:me.id,key:me.key}:{};if(!me||reroll){me=await api('/api/name',o);store('me',JSON.stringify(me))}}catch(e){if(e.code===403&&me){me=null;return join()}if(reroll)$('boardNote').textContent='Couldn’t get a new name. Try again in a minute.'}
  $('name').textContent=me?me.name:'offline';$('roll').hidden=!me;await refresh()}
async function refresh(){try{board=await api('/api/scores?game=long-shadow&id='+encodeURIComponent(me?me.id:''));$('boardNote').textContent=''}catch(e){$('boardNote').textContent='The scoreboard can’t be reached right now. You can still play.'}table()}
function table(){
  const b=board&&board[tab],T=$('rows');T.textContent='';for(const k of['day','all']){$('t-'+k).setAttribute('aria-selected',tab===k)}
  if(!b)return;if(!b.top.length){const li=document.createElement('li');li.className='none';li.textContent=tab==='day'?'Nobody has ridden in the last 24 hours. Be first.':'No scores yet. Be first.';T.append(li);return}
  const row=r=>{const li=document.createElement('li');if(r.you)li.className='you';for(const [c,t] of[['r',r.rank],['n',r.name],['s',fmt(r.score)]]){const s=document.createElement('span');s.className=c;s.textContent=t;li.append(s)}T.append(li)};b.top.slice(0,10).forEach(row);if(b.you&&b.you.rank>10)row(b.you)}
/* ---------- screens ---------- */
function show(h,x,b){$('head').textContent=h;$('text').innerHTML=x;$('play').textContent=b;$('menu').hidden=false;$('hud').hidden=true}
function begin(){
  SOUND.start();if(mode==='pause'){resume();return}
  S=SIM.make();VIEW.reset();mode='play';$('menu').hidden=true;$('hud').hidden=false;$('stats').hidden=true;$('keys').hidden=true;pops.length=0;$('pops').textContent='';hudReset();lock();SOUND.say('v_go',1);run=null;tips=store('tips')?99:0;tipT=1.2;
  if(me)api('/api/run',{id:me.id,key:me.key,game:'long-shadow'}).then(r=>{run=r.run}).catch(()=>{})}
function resume(){mode='play';$('menu').hidden=true;$('hud').hidden=false;lock()}
function pause(){if(mode!=='play')return;mode='pause';release();SOUND.pause();unlock();show('Paused','The sun is waiting.','Keep riding');$('keys').hidden=false;$('stats').hidden=true}
async function over(k){
  mode='over';release();unlock();const s=S,rec=Math.round(s.score)>best;if(rec){best=Math.round(s.score);store('best',best)}store('tips',1);SOUND.say(k==='sun'?'v_burnt':'v_shot',1);if(rec&&s.score>0)setTimeout(()=>SOUND.say('v_best',1),3000);
  setTimeout(()=>{if(mode!=='over')return;show(fmt(Math.round(s.score))+' points',`${k==='sun'?'The sun got you.':'The raiders got you.'} ${rec?'That’s your best run so far.':`Your best is ${fmt(best)}.`}`,'Ride again');
    $('stats').hidden=false;$('stats').innerHTML=[['Giants down',s.giants],['Kills',s.kills],['Longest combo',s.maxCombo],['Distance',(s.dist/1000).toFixed(1)+' km'],['Reached',`day ${s.day}`],['Time',`${Math.floor(s.t/60)}:${String(Math.floor(s.t%60)).padStart(2,'0')}`]].map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('');$('rank').textContent='';
    if(!me||s.score<=0)return void refresh();if(!run){$('rank').textContent='This run couldn’t be added to the scoreboard.';return void refresh()}
    api('/api/score',{game:'long-shadow',id:me.id,key:me.key,run,score:Math.round(s.score),kills:s.kills,combo:s.maxCombo,secs:Math.floor(s.real)}).then(b=>{board=b;table();const d=b.day.you,a=b.all.you;const mine=a&&a.score===Math.round(s.score);$('rank').textContent=mine?`You’re number ${a.rank} of ${b.all.players} on the all-time board.`:d&&d.score===Math.round(s.score)?`That puts you at number ${d.rank} today.`:'';if(mine&&a.rank===1&&b.all.players>1)setTimeout(()=>SOUND.say('v_top',1),5600)}).catch(()=>{$('rank').textContent='The scoreboard didn’t accept this run. Your own best is still saved here.'});run=null},k==='sun'?1500:1150)}
/* ---------- HUD ---------- */
const pops=[];let hudC={},hitT=0,headT=0,tips=0,tipT=0,msgT=0,dirs=[];
function hudReset(){hudC={};$('msg').textContent='';msgT=0;$('dirs').textContent='';dirs=[]}
const set=(id,v)=>{if(hudC[id]!==v){hudC[id]=v;$(id).textContent=v}},css=(id,k,v)=>{const q=id+k;if(hudC[q]!==v){hudC[q]=v;$(id).style[k]=v}},flag=(id,c,v)=>{const q=id+'.'+c;if(hudC[q]!==v){hudC[q]=v;$(id).classList.toggle(c,v)}};
function msg(t,s=2.4,c=''){$('msg').textContent=t;$('msg').className=c;msgT=s}
function pop(v){const e=document.createElement('div');e.className='pop'+(v.air?' air':'');const b=document.createElement('b');b.textContent='+'+fmt(v.n);e.append(b,document.createTextNode(' '+v.label));$('pops').append(e);pops.push({e,x:v.x,y:v.y,z:v.z,t:0,dx:(Math.random()-.5)*40});if(pops.length>7)pops.shift().e.remove()}
const TIPS=[['You’re safe in the giant’s shadow. Hold W to surf along with it.',()=>S.t>7],['Look at a glowing power cell and click to hook it.',()=>S.cells>=1],['Break every cell and the giant falls. Its shade goes with it.',()=>S.giants>=1],['Now cross the sun to the next shadow. The marker shows the way.',()=>S.p.shade&&tipT<-3],['Launch off a crest and hold Space to glide. Clean landings build your combo.',()=>S.cleaned>=2],['Click on raiders to hook them out of the sky. It cools you down too.',()=>S.kills>S.cells]];
const mk=[];for(let i=0;i<8;i++){const e=document.createElement('div');e.className='mk';e.innerHTML='<i></i><span></span>';$('marks').append(e);mk.push({e,s:e.lastChild,on:null,t:null})}
// a marker sits on the thing, or on the edge of the screen in its direction
function mark(m,x,y,z,t,edge){const q=VIEW.project(x,y,z);let X=q.x,Y=q.y,off=!q.on;if(off&&!edge){m.e.classList.remove('show');return}if(off){let a=q.nx,b=q.ny;if(q.behind){a=-a;b=-b}const k=1/Math.max(Math.abs(a),Math.abs(b),.01);X=(a*k*.90*.5+.5)*innerWidth;Y=(-b*k*.62*.5+.5)*innerHeight}m.e.classList.add('show');m.e.classList.toggle('left',X>innerWidth-150);m.e.style.transform=`translate(${X.toFixed(0)}px,${Y.toFixed(0)}px)`;if(m.t!==t){m.t=t;m.s.textContent=t}}
let shadeM=null,sunT=0;
function hud(raw){
  const p=S.p;set('score',fmt(Math.round(S.score/10)*10));const m=S.mult();set('combo',S.combo>1?`x${m.toFixed(m%1?2:0).replace(/0$/,'')}`:'');set('chain',S.combo>1?`${S.combo} combo`:'');flag('comboBox','show',S.combo>1);css('comboBar','transform',`scaleX(${S.combo>1?clamp(S.comboT/SIM.T.combo,0,1).toFixed(2):0})`);
  css('heat','transform',`scaleX(${p.heat.toFixed(3)})`);css('glide','transform',`scaleX(${clamp(p.glide/SIM.T.glide,0,1).toFixed(2)})`);const cold=p.imm>0;flag('heatBox','ice',cold);flag('heatBox','hot',!cold&&!p.shade&&p.heat>.7);
  set('state',cold?`Coolant: safe for ${Math.ceil(p.imm)}`:p.shade?(S.night>0?'Night: no sun':S.storm>.6?'Storm: no sun':p.where?'In the shade':''):'In the sun');flag('state','sun',!p.shade&&!cold);flag('state','shade',p.shade||cold);
  set('day',`Day ${S.day}`);set('clock',S.night>0?`Sunrise in ${Math.ceil(S.night)}`:S.stormT>0?'Sandstorm':`Nightfall in ${Math.ceil((1-S.u)*SIM.T.day)}`);
  const g=p.hook?null:S.aim();if(g){const q=VIEW.project(g.x,g.y,g.z);if(q.on){css('hookAt','transform',`translate(${q.x.toFixed(0)}px,${q.y.toFixed(0)}px)`);flag('hookAt','show',true);set('hookD',g.e?{cell:'Power cell',skim:'Raider',kite:'Kite',gun:'Gun'}[g.e.k]:g.g?'Swing up':'Hook')}else flag('hookAt','show',false)}else flag('hookAt','show',false);
  // cells of the giant you're at, and the way to shade
  const c=S.E.filter(e=>e.k==='cell'&&e.hp>0&&Math.hypot(e.x-p.x,e.z-p.z)<115).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));mk.forEach((m,i)=>{const e=c[i];if(!e||g&&g.e===e)m.e.classList.remove('show');else mark(m,e.x,e.y,e.z,Math.round(Math.hypot(e.x-p.x,e.y-p.y,e.z-p.z))+' m',i<3)});
  shadeM=shadeM||{e:$('shadeAt'),s:$('shadeD'),t:null};const h=!p.shade&&S.sunK>.05?S.shelter():null;if(h&&h.d>12)mark(shadeM,h.x,h.y+1.5,h.z,`Shade ${Math.round(h.d)} m`,true);else shadeM.e.classList.remove('show');
  if(!p.shade&&!cold){sunT+=raw;if(p.heat>.72&&!S.warned){S.warned=1;SOUND.say('v_hot');setTimeout(()=>{S.warned=0},14000)}}else sunT=0;
  hitT-=raw;headT-=raw;flag('cross','hit',hitT>0);flag('cross','head',headT>0);const sp=p.on?Math.min(1,Math.hypot(p.vx,p.vz)/11)*5:7;css('cross','--g',(p.hook?4:8)+'px');
  if(msgT>0&&(msgT-=raw)<=0)$('msg').textContent='';
  if(tips<TIPS.length){tipT-=raw;if(tipT<=0){if(TIPS[tips][1]()){tips++;tipT=.7;set('tip','')}else set('tip',TIPS[tips][0])}}else set('tip','');
  for(let i=pops.length;i--;){const q=pops[i];q.t+=raw;const a=VIEW.project(q.x,q.y+q.t*1.3,q.z);if(q.t>1.15){q.e.remove();pops.splice(i,1);continue}q.e.style.transform=`translate(${clamp(a.behind?innerWidth/2:a.x+q.dx,90,innerWidth-150).toFixed(0)}px,${clamp(a.behind?innerHeight*.3:a.y,90,innerHeight-160).toFixed(0)}px)`;q.e.style.opacity=q.t<.8?1:(1.15-q.t)/.35}
  for(let i=dirs.length;i--;){const q=dirs[i];q.t-=raw;if(q.t<=0){q.e.remove();dirs.splice(i,1);continue}const a=Math.atan2(q.x-p.x,q.z-p.z)-p.yaw+Math.PI;q.e.style.transform=`rotate(${(-a).toFixed(2)}rad)`;q.e.style.opacity=Math.min(1,q.t*1.6)}
}
function drain(){for(const [k,v] of S.out.splice(0)){
  VIEW.event(S,k,v);SOUND.event(S,k,v);
  if(k==='kill'||k==='cell'){hitT=.16;if(k==='cell'){headT=.2;const n=v.g.cells.filter(c=>c.hp>0).length;if(n)msg(`${n} cell${n>1?'s':''} left`,1.6,'cool')}}else if(k==='points')pop(v);else if(k==='combo')msg(`${v} combo`,1.4,'hot');else if(k==='giant')msg('Giant down. Find the next shadow!',3,'hot');else if(k==='storm')msg('Sandstorm. No sun, more raiders',3.4,'bad');else if(k==='stormEnd')msg('The storm is passing. Find shade!',2.8,'bad');else if(k==='night')msg('Night. The raiders come out',3.2,'cool');else if(k==='day')msg(`Day ${v}. The sun burns hotter`,3.4,'bad');else if(k==='hurt'){if(v.why==='crushed')msg('Mind the feet!',1.4,'bad');if(dirs.length<5){const e=document.createElement('i');$('dirs').append(e);dirs.push({e,x:v.x,z:v.z,t:.9})}}else if(k==='clean')S.cleaned=(S.cleaned||0)+1;else if(k==='dropped')msg('Combo lost',1);else if(k==='over')over(v)}
}
/* ---------- controls ---------- */
const keys={};let drag=false,locked=false,px=0,py=0,held=false;const view=$('view');
function release(){for(const k in keys)keys[k]=0;if(S)Object.assign(S.in,{f:0,r:0,glide:false})}
function lock(){if(!view.requestPointerLock){drag=true;return}try{const r=view.requestPointerLock();if(r&&r.catch)r.catch(()=>{drag=true})}catch(e){drag=true}}
const unlock=()=>{if(document.pointerLockElement)document.exitPointerLock()};
document.addEventListener('pointerlockerror',()=>{drag=true});document.addEventListener('pointerlockchange',()=>{const n=document.pointerLockElement===view;if(n)drag=false;else if(locked&&mode==='play')pause();locked=n});
function turn(dx,dy){const p=S.p,k=.0021*sens;p.yaw-=dx*k;p.pitch=clamp(p.pitch-dy*k,-1.5,1.5)}
document.addEventListener('mousemove',e=>{if(mode!=='play')return;if(locked)turn(clamp(e.movementX,-300,300),clamp(e.movementY,-300,300));else if(drag){turn((e.clientX-px)*1.6,(e.clientY-py)*1.6);px=e.clientX;py=e.clientY}});
view.addEventListener('mousedown',e=>{if(mode!=='play')return;if(!locked&&!drag)return lock();px=e.clientX;py=e.clientY;if(e.button===0||e.button===2)S.fire()});
view.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{
  if(/^(BUTTON|INPUT)$/.test(e.target.tagName)&&(e.code==='Space'||e.code==='Enter'))return;if(e.code==='KeyM'&&!e.repeat)return void $('mute').click();
  if(mode==='play'){if(/^(Space|Arrow|Tab)/.test(e.code)||e.ctrlKey&&/^Key[WASDEFR]$/.test(e.code))e.preventDefault();if(e.code==='Escape'||e.code==='KeyP')return pause();keys[e.code]=1;if(e.repeat)return;if(e.code==='Space')S.jump();if(e.code==='KeyE'||e.code==='ShiftLeft')S.fire()}
  else if(e.code==='Enter'&&(mode==='menu'||mode==='pause'||mode==='over'&&!$('menu').hidden))begin()});
addEventListener('keyup',e=>{keys[e.code]=0});addEventListener('blur',()=>pause());document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
$('play').addEventListener('click',begin);$('roll').addEventListener('click',()=>{$('roll').disabled=true;join(true).finally(()=>{$('roll').disabled=false})});for(const k of['day','all'])$('t-'+k).addEventListener('click',()=>{tab=k;table()});
let muted=store('mute')==='1';const mutes=()=>{SOUND.mute(muted);$('mute').textContent=muted?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',muted)};$('mute').addEventListener('click',()=>{muted=!muted;store('mute',muted?1:0);mutes();$('mute').blur()});mutes();
$('sens').value=sens;$('sens').addEventListener('input',e=>{sens=+e.target.value;store('sens',sens)});
/* ---------- loop ---------- */
const DT=1/120;let prev=0,acc=0,demo=null;
function frame(now){
  const raw=Math.min(.05,(now-prev)/1000||0),full=(now-prev)/1000||0;prev=now;requestAnimationFrame(frame);
  if(mode==='play'){const I=S.in;I.f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);I.r=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);I.glide=!!keys.Space;S.real=(S.real||0)+raw;acc+=raw;while(acc>=DT&&mode==='play'){S.step(DT);acc-=DT;if(S.over)break}drain();if(mode==='play')hud(raw)}
  VIEW.pace(full);if(mode==='menu'&&demo)demo.step(Math.min(raw,1/60));const s=mode==='menu'?demo:S||demo;SOUND.frame(s,mode,raw);VIEW.draw(s,raw,mode)}
function boot(){
  const fail=e=>{console.error(e);$('text').textContent='This game needs 3D graphics, and this browser couldn’t start them. Try a current version of Chrome, Edge, Firefox or Safari on a computer.';$('play').textContent='Cannot start'};if(!window.THREE||!THREE.GLTFLoader)return fail('three.js did not load');
  join();SOUND.load();const kinds=['rider','skiff'],pics={plate:'plate.jpg',metal:'metal.jpg'},tx={},glb={};let left=kinds.length+2;const all=left;
  const ok=()=>{$('play').textContent=`Loading ${all-(--left)} of ${all}`;if(left)return;try{VIEW.init(view,{tx,glb});demo=SIM.make();demo.demo=1;demo.out.length=0;mode='menu';$('play').disabled=false;$('play').textContent='Ride';if(touch)$('warn').hidden=false;requestAnimationFrame(frame)}catch(e){fail(e)}};
  const gl=new THREE.GLTFLoader();for(const k of kinds)gl.load(k+'.glb',g=>{glb[k]=g.scene;ok()},undefined,fail);const tl=new THREE.TextureLoader();for(const k in pics)tl.load(pics[k],t=>{tx[k]=t;ok()},undefined,fail)}
window.shadow={get S(){return S},get mode(){return mode},set mode(m){mode=m},begin,drain,keys,hud,VIEW,SOUND,get board(){return board},get me(){return me}};
boot();
}
