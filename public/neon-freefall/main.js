{
const $=i=>document.getElementById(i),{clamp}=SIM,fmt=n=>n.toLocaleString('en-US');
const touch=matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches;
let S=null,mode='load',SHAPES=null,me=null,run=null,board=null,tab='day',best=0,sens=1,lastName='';
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem('nf-'+k);localStorage.setItem('nf-'+k,v)}catch(e){return null}};
best=+store('best')||0;sens=clamp(+store('sens')||1,.2,3);try{me=JSON.parse(store('me')||'null')}catch(e){}
/* ---------- scoreboard ---------- */
const api=async(u,o)=>{const r=await fetch(u,o?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)}:undefined);const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||r.status),{code:r.status});return j};
async function join(reroll){
  try{const o=me?{id:me.id,key:me.key}:{};if(!me||reroll){me=await api('/api/name',o);store('me',JSON.stringify(me))}}catch(e){if(e.code===403&&me){me=null;return join()}if(reroll)$('boardNote').textContent='Couldn’t get a new name. Try again in a minute.'}
  $('name').textContent=me?me.name:'offline';$('roll').hidden=!me;await refresh()}
async function refresh(){try{board=await api('/api/scores?id='+encodeURIComponent(me?me.id:''));$('boardNote').textContent=''}catch(e){$('boardNote').textContent='The scoreboard can’t be reached right now. You can still play.'}table()}
function table(){
  const b=board&&board[tab],T=$('rows');T.textContent='';for(const k of['day','all']){$('t-'+k).setAttribute('aria-selected',tab===k)}
  if(!b)return;if(!b.top.length){const li=document.createElement('li');li.className='none';li.textContent=tab==='day'?'Nobody has flown in the last 24 hours. Be first.':'No scores yet. Be first.';T.append(li);return}
  const row=r=>{const li=document.createElement('li');if(r.you)li.className='you';for(const [c,t] of[['r',r.rank],['n',r.name],['s',fmt(r.score)]]){const s=document.createElement('span');s.className=c;s.textContent=t;li.append(s)}T.append(li)};b.top.slice(0,10).forEach(row);if(b.you&&b.you.rank>10)row(b.you)}
/* ---------- screens ---------- */
function show(h,x,b){$('head').textContent=h;$('text').innerHTML=x;$('play').textContent=b;$('menu').hidden=false;$('hud').hidden=true}
function begin(){
  SOUND.start();if(mode==='pause'){resume();return}
  S=SIM.make(SHAPES);VIEW.reset();mode='play';$('menu').hidden=true;$('hud').hidden=false;$('stats').hidden=true;$('keys').hidden=true;pops.length=0;$('pops').textContent='';hudReset();lock();SOUND.say('v_go',1);run=null;tips=store('tips')?99:0;tipT=1.2;
  if(me)api('/api/run',{id:me.id,key:me.key}).then(r=>{run=r.run}).catch(()=>{})}
function resume(){mode='play';$('menu').hidden=true;$('hud').hidden=false;lock()}
function pause(){if(mode!=='play')return;mode='pause';release();SOUND.pause();unlock();show('Paused','The convoy is waiting.','Keep flying');$('keys').hidden=false;$('stats').hidden=true}
async function over(k){
  mode='over';release();unlock();const s=S,rec=s.score>best;if(rec){best=s.score;store('best',best)}store('tips',1);SOUND.say(k==='fell'?'v_fell':'v_shot',1);if(rec&&s.score>0)setTimeout(()=>SOUND.say('v_best',1),1500);
  setTimeout(()=>{if(mode!=='over')return;show(fmt(s.score)+' points',`${k==='fell'?'You missed the next plane.':'You were shot down.'} ${rec?'That’s your best run so far.':`Your best is ${fmt(best)}.`}`,'Fly again');
    $('stats').hidden=false;$('stats').innerHTML=[['Kills',s.kills],['In mid-air',s.airKills],['Longest combo',s.maxCombo],['Planes landed on',s.planes],['Time',`${Math.floor(s.t/60)}:${String(Math.floor(s.t%60)).padStart(2,'0')}`]].map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('');$('rank').textContent='';
    if(!me||s.score<=0)return void refresh();if(!run){$('rank').textContent='This run couldn’t be added to the scoreboard.';return void refresh()}
    api('/api/score',{id:me.id,key:me.key,run,score:s.score,kills:s.kills,combo:s.maxCombo,secs:Math.floor(s.real)}).then(b=>{board=b;table();const d=b.day.you,a=b.all.you;const mine=a&&a.score===s.score;$('rank').textContent=mine?`You’re number ${a.rank} of ${b.all.players} on the all-time board.`:d&&d.score===s.score?`That puts you at number ${d.rank} today.`:'';if(mine&&a.rank===1&&b.all.players>1)setTimeout(()=>SOUND.say('v_top',1),3200)}).catch(()=>{$('rank').textContent='The scoreboard didn’t accept this run. Your own best is still saved here.'});run=null},1150)}
/* ---------- HUD ---------- */
const pops=[];let hudC={},hitT=0,headT=0,tips=0,tipT=0,msgT=0,dirs=[];
function hudReset(){hudC={};$('msg').textContent='';msgT=0;$('dirs').textContent='';dirs=[]}
const set=(id,v)=>{if(hudC[id]!==v){hudC[id]=v;$(id).textContent=v}},css=(id,k,v)=>{const q=id+k;if(hudC[q]!==v){hudC[q]=v;$(id).style[k]=v}},flag=(id,c,v)=>{const q=id+'.'+c;if(hudC[q]!==v){hudC[q]=v;$(id).classList.toggle(c,v)}};
function msg(t,s=2.4,c=''){$('msg').textContent=t;$('msg').className=c;msgT=s}
function pop(v){const e=document.createElement('div');e.className='pop'+(v.air?' air':'');const b=document.createElement('b');b.textContent='+'+fmt(v.n);e.append(b,document.createTextNode(' '+v.label));$('pops').append(e);pops.push({e,x:v.x,y:v.y,z:v.z,t:0,dx:(Math.random()-.5)*40});if(pops.length>7)pops.shift().e.remove()}
const TIPS=[['Click to shoot. Clear both soldiers off this plane.',()=>S.kills>=2],['The plane is going down. Look at another one and press E to grapple to it.',()=>S.planes>=2],['Space jumps. Press it again in the air for a jetpack boost.',()=>S.boosted],['Hold the right mouse button in mid-air to slow time.',()=>S.slowed],['Kills in mid-air are worth double. Keep moving to keep your combo.',()=>tipT<-5]];
function hud(raw){
  const p=S.p;set('score',fmt(S.score));const m=1+Math.min(16,Math.max(0,S.combo-1))*.25;set('combo',S.combo>1?`x${m.toFixed(m%1?2:0).replace(/0$/,'')}`:'');set('chain',S.combo>1?`${S.combo} combo`:'');flag('comboBox','show',S.combo>1);flag('fall','show',!p.on&&!p.mount&&!p.hook&&p.vy<-15&&p.hookCd<=0);css('comboBar','transform',`scaleX(${S.combo>1?clamp(S.comboT/7,0,1).toFixed(2):0})`);
  css('hp','transform',`scaleX(${(p.hp/100).toFixed(2)})`);flag('hpBox','low',p.hp<35);set('ammo',p.mount?p.mount.ammo:p.reload>0?'Reloading':p.ammo);flag('ammo','low',!p.mount&&p.ammo<9);css('focus','transform',`scaleX(${p.focus.toFixed(2)})`);
  flag('i-boost','on',p.boost>0);set('i-saves',S.saves+(S.saves===1?' rescue':' rescues'));flag('i-saves','on',S.saves>0);flag('i-hook','on',p.hookCd<=0);
  const g=p.hook?null:S.aimHook();if(g&&p.hookCd<=0){const h=S.top(g.v,g.v.x+g.lx,g.v.z+g.lz),q=VIEW.project(g.v.x+g.lx,h+1.1,g.v.z+g.lz);if(q.on){css('hookAt','transform',`translate(${q.x.toFixed(0)}px,${q.y.toFixed(0)}px)`);flag('hookAt','show',true);set('hookD',Math.round(g.d)+' m')}else flag('hookAt','show',false)}else flag('hookAt','show',false);
  const o=p.mount?p.last:p.on,b=o&&o.state==='burn';flag('burn','show',!!b);if(b)set('burnT',Math.ceil(o.burn)+'');set('use',S.canUse()?'F: take the gun turret':p.mount?'F: leave the turret':'');
  const boss=S.boss;flag('boss','show',!!boss);if(boss){let a=0,c=0;for(const e of S.E)if(e.k==='core'&&e.v===boss){a+=Math.max(0,e.hp)}for(const e of S.E)if(e.k==='core')c=e.max*SHAPES.airship.cores.length;css('bossBar','transform',`scaleX(${clamp(a/(c||1),0,1).toFixed(3)})`)}
  hitT-=raw;headT-=raw;flag('cross','hit',hitT>0);flag('cross','head',headT>0);const sp=p.on?Math.min(1,Math.hypot(p.vx,p.vz)/11)*5:7;css('cross','--g',(S.in.aim?3:7+sp).toFixed(0)+'px');
  if(msgT>0&&(msgT-=raw)<=0)$('msg').textContent='';
  if(tips<TIPS.length){tipT-=raw;if(tipT<=0){if(TIPS[tips][1]()){tips++;tipT=.7;set('tip','')}else set('tip',TIPS[tips][0])}}else set('tip','');
  for(let i=pops.length;i--;){const q=pops[i];q.t+=raw;const a=VIEW.project(q.x,q.y+q.t*1.3,q.z);if(q.t>1.15){q.e.remove();pops.splice(i,1);continue}q.e.style.transform=`translate(${clamp(a.behind?innerWidth/2:a.x+q.dx,90,innerWidth-150).toFixed(0)}px,${clamp(a.behind?innerHeight*.3:a.y,90,innerHeight-160).toFixed(0)}px)`;q.e.style.opacity=q.t<.8?1:(1.15-q.t)/.35}
  for(let i=dirs.length;i--;){const q=dirs[i];q.t-=raw;if(q.t<=0){q.e.remove();dirs.splice(i,1);continue}const a=Math.atan2(q.x-p.x,q.z-p.z)-p.yaw+Math.PI;q.e.style.transform=`rotate(${(-a).toFixed(2)}rad)`;q.e.style.opacity=Math.min(1,q.t*1.6)}
}
function drain(){for(const [k,v] of S.out.splice(0)){
  VIEW.event(S,k,v);SOUND.event(S,k,v);
  if(k==='hit'){hitT=.09;if(v.head)headT=.16}else if(k==='points')pop(v);else if(k==='combo')msg(`${v} combo`,1.5,'hot');else if(k==='boss')msg('Warship ahead: destroy the red cores',4,'bad');else if(k==='bossdown')msg('Warship destroyed. Get off it!',3.4,'hot');else if(k==='hurt'){if(dirs.length<5){const e=document.createElement('i');$('dirs').append(e);dirs.push({e,x:v.x,z:v.z,t:.9})}if(S.p.hp<30&&!S.lowT){S.lowT=1;SOUND.say('v_low');setTimeout(()=>{S.lowT=0},9000)}}else if(k==='boost')S.boosted=1;else if(k==='rescue')msg(v?`Caught you. ${v} rescue${v>1?'s':''} left`:'Caught you. That was the last rescue',2.6);else if(k==='dropped')msg('Combo lost',1.1);else if(k==='over')over(v)}
  if(S.slowing)S.slowed=1}
/* ---------- controls ---------- */
const keys={};let drag=false,locked=false,px=0,py=0,held=false;const view=$('view');
function release(){for(const k in keys)keys[k]=0;if(S)Object.assign(S.in,{f:0,r:0,shoot:false,aim:false})}
function lock(){if(!view.requestPointerLock){drag=true;return}try{const r=view.requestPointerLock();if(r&&r.catch)r.catch(()=>{drag=true})}catch(e){drag=true}}
const unlock=()=>{if(document.pointerLockElement)document.exitPointerLock()};
document.addEventListener('pointerlockerror',()=>{drag=true});document.addEventListener('pointerlockchange',()=>{const n=document.pointerLockElement===view;if(n)drag=false;else if(locked&&mode==='play')pause();locked=n});
function turn(dx,dy){const p=S.p,k=.0021*sens*(S.in.aim?.62:1);p.yaw-=dx*k;p.pitch=clamp(p.pitch-dy*k,-1.5,1.5)}
document.addEventListener('mousemove',e=>{if(mode!=='play')return;if(locked)turn(clamp(e.movementX,-300,300),clamp(e.movementY,-300,300));else if(drag){turn((e.clientX-px)*1.6,(e.clientY-py)*1.6);px=e.clientX;py=e.clientY}});
view.addEventListener('mousedown',e=>{if(mode!=='play')return;if(!locked&&!drag)return lock();px=e.clientX;py=e.clientY;if(e.button===0)S.in.shoot=true;if(e.button===2)S.in.aim=true;if(e.button===1){e.preventDefault();S.hook()}});
addEventListener('mouseup',e=>{if(!S)return;if(e.button===0)S.in.shoot=false;if(e.button===2)S.in.aim=false});view.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{
  if(/^(BUTTON|INPUT)$/.test(e.target.tagName)&&(e.code==='Space'||e.code==='Enter'))return;if(e.code==='KeyM'&&!e.repeat)return void $('mute').click();
  if(mode==='play'){if(/^(Space|Arrow|Tab)/.test(e.code)||e.ctrlKey&&/^Key[WASDEFR]$/.test(e.code))e.preventDefault();if(e.code==='Escape'||e.code==='KeyP')return pause();keys[e.code]=1;if(e.repeat)return;if(e.code==='Space')S.jump();if(e.code==='KeyE'||e.code==='ShiftLeft')S.hook();if(e.code==='KeyF')S.use();if(e.code==='KeyR')S.reload()}
  else if(e.code==='Enter'&&(mode==='menu'||mode==='pause'||mode==='over'&&!$('menu').hidden))begin()});
addEventListener('keyup',e=>{keys[e.code]=0});addEventListener('blur',()=>pause());document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
$('play').addEventListener('click',begin);$('roll').addEventListener('click',()=>{$('roll').disabled=true;join(true).finally(()=>{$('roll').disabled=false})});for(const k of['day','all'])$('t-'+k).addEventListener('click',()=>{tab=k;table()});
let muted=store('mute')==='1';const mutes=()=>{SOUND.mute(muted);$('mute').textContent=muted?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',muted)};$('mute').addEventListener('click',()=>{muted=!muted;store('mute',muted?1:0);mutes();$('mute').blur()});mutes();
$('sens').value=sens;$('sens').addEventListener('input',e=>{sens=+e.target.value;store('sens',sens)});
/* ---------- loop ---------- */
const DT=1/120;let prev=0,acc=0,demo=null;
function frame(now){
  const raw=Math.min(.05,(now-prev)/1000||0),full=(now-prev)/1000||0;prev=now;requestAnimationFrame(frame);
  if(mode==='play'){const I=S.in;I.f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);I.r=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);S.real=(S.real||0)+raw;acc+=raw;while(acc>=DT&&mode==='play'){S.step(DT);acc-=DT;if(S.over)break}drain();if(mode==='play')hud(raw)}
  VIEW.pace(full);const s=S||demo;SOUND.frame(s,mode,raw);VIEW.draw(s,raw,mode)}
function boot(){
  const fail=e=>{console.error(e);$('text').textContent='This game needs 3D graphics, and this browser couldn’t start them. Try a current version of Chrome, Edge, Firefox or Safari on a computer.';$('play').textContent='Cannot start'};if(!window.THREE||!THREE.GLTFLoader)return fail('three.js did not load');
  join();SOUND.load();const kinds=['cargo','fighter','bomber','airship','soldier','gun'],pics={sky:'sky.jpg',facade:'facade.jpg',ads:'ads.jpg'},tx={},glb={};let left=kinds.length+3+1;const all=left;
  const ok=()=>{$('play').textContent=`Loading ${all-(--left)} of ${all}`;if(left)return;try{VIEW.init(view,{tx,glb},SHAPES);demo=SIM.make(SHAPES);mode='menu';$('play').disabled=false;$('play').textContent='Drop in';if(touch)$('warn').hidden=false;requestAnimationFrame(frame)}catch(e){fail(e)}};
  fetch('shapes.json').then(r=>r.json()).then(j=>{SHAPES=j;ok()}).catch(fail);const gl=new THREE.GLTFLoader();for(const k of kinds)gl.load(k+'.glb',g=>{glb[k]=g.scene;ok()},undefined,fail);const tl=new THREE.TextureLoader();for(const k in pics)tl.load(pics[k],t=>{tx[k]=t;ok()},undefined,fail)}
window.freefall={get S(){return S},get mode(){return mode},set mode(m){mode=m},begin,drain,keys,hud,VIEW,SOUND,get board(){return board},get me(){return me}};
boot();
}
