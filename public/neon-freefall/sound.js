/* Neon Freefall: every sound except the announcer is made here. */
const SOUND=(()=>{
let ac=null,out,fx,mus,filt,nz,rev,windG,windF,hookO,hookG,muted=false,step16=0,next=0,energy=0,on=false,duck;const raw={},buf={};
const VO=['v_go','v_c5','v_c10','v_c15','v_c20','v_boss','v_bossdown','v_burn','v_low','v_fell','v_shot','v_best','v_top'];
const dec=k=>ac.decodeAudioData(raw[k].slice(0)).then(b=>{buf[k]=b},()=>{});
function load(){for(const k of VO)fetch(k+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(b=>{raw[k]=b;if(ac)dec(k)}).catch(e=>console.warn(k,e))}
function start(){
  if(ac){ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;out=ac.createGain();out.gain.value=muted?0:.8;out.connect(c);c.connect(ac.destination);fx=ac.createGain();fx.connect(out);mus=ac.createGain();mus.gain.value=.5;duck=ac.createGain();filt=ac.createBiquadFilter();filt.type='lowpass';filt.frequency.value=16000;mus.connect(duck);duck.connect(filt);filt.connect(out);
  const n=ac.sampleRate*2;nz=ac.createBuffer(1,n,ac.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;const ir=ac.createBuffer(2,ac.sampleRate*1.6,ac.sampleRate);for(let k=0;k<2;k++){const b=ir.getChannelData(k);for(let i=0;i<b.length;i++)b[i]=(Math.random()*2-1)*(1-i/b.length)**3}rev=ac.createConvolver();rev.buffer=ir;const rg=ac.createGain();rg.gain.value=.3;rev.connect(rg);rg.connect(out);
  const w=ac.createBufferSource();w.buffer=nz;w.loop=true;windF=ac.createBiquadFilter();windF.type='bandpass';windF.frequency.value=500;windF.Q.value=.6;windG=ac.createGain();windG.gain.value=0;w.connect(windF);windF.connect(windG);windG.connect(out);w.start();
  hookO=ac.createOscillator();hookO.type='sawtooth';hookO.frequency.value=180;hookG=ac.createGain();hookG.gain.value=0;const hf=ac.createBiquadFilter();hf.type='lowpass';hf.frequency.value=1100;hookO.connect(hf);hf.connect(hookG);hookG.connect(out);hookO.start();for(const k in raw)dec(k);next=ac.currentTime+.1}
function puff(f,dur,vol,type='lowpass',to=f,dst=fx,t0=0){const t=ac.currentTime+t0,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nz;s.loop=true;b.type=type;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(b);b.connect(g);g.connect(dst);s.start(t,Math.random());s.stop(t+dur)}
function tone(f,to,dur,vol,type='sine',dst=fx,t0=0,att=.004){const t=ac.currentTime+t0,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(1,to),t+dur);g.gain.setValueAtTime(.0008,t);g.gain.exponentialRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(dst);o.start(t);o.stop(t+dur)}
const pan=(x,y,z,S)=>{const p=S.p,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)||1,r=(dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))/d,s=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();if(s.pan)s.pan.value=r*.8;const g=ac.createGain();g.gain.value=Math.min(1,14/(8+d));s.connect(g);g.connect(fx);g.connect(rev);setTimeout(()=>{s.disconnect();g.disconnect()},3500);return s};
let voT=0;function say(k,force){if(!ac||!buf[k])return;const t=ac.currentTime;if(!force&&t<voT)return;voT=t+buf[k].duration+.4;const s=ac.createBufferSource(),g=ac.createGain();g.gain.value=.95;s.buffer=buf[k];s.connect(g);g.connect(out);s.start();duck.gain.setTargetAtTime(.45,t,.04);duck.gain.setTargetAtTime(1,t+buf[k].duration*.8,.25)}
const H={
  shot:(v)=>{if(v.big){tone(190,38,.32,.75,'square');puff(2600,.28,.6,'lowpass',180)}else{const q=.94+Math.random()*.12;tone(980*q,130,.085,.24,'sawtooth');tone(240*q,58,.07,.34,'square');puff(6200,.05,.2,'highpass',3000)}},
  hit:v=>{tone(v.head?2300:1500,v.head?2700:1300,.05,.16,'triangle');if(v.head)tone(3100,3100,.12,.10,'sine',fx,.04)},
  kill:(v)=>{tone(660,1320,.09,.17,'square');tone(990,1980,.13,.11,'square',fx,.06);puff(900,.2,.32,'lowpass',160);if(v.air)tone(1760,2640,.2,.08,'triangle',fx,.1)},
  jump:()=>{puff(700,.1,.16,'bandpass',1200)},boost:()=>{puff(1500,.38,.65,'bandpass',420);tone(150,420,.24,.24,'sawtooth')},
  land:v=>{const k=Math.min(1,v.hard/20);puff(420,.16,.34+k*.5,'lowpass',90);tone(120,46,.14,.35+k*.5)},step:()=>puff(900+Math.random()*300,.045,.09,'bandpass',600),mantle:()=>puff(500,.14,.3),
  hook:()=>{tone(320,1500,.11,.24,'sawtooth');puff(4200,.07,.22,'highpass',2400)},unhook:()=>tone(900,260,.09,.13,'sawtooth'),no:()=>tone(170,130,.09,.14,'square'),
  reload:()=>{puff(2400,.05,.3,'bandpass',1600);puff(1500,.06,.34,'bandpass',900,fx,.42);tone(320,640,.1,.09,'square',fx,.84)},loaded:()=>puff(2800,.05,.28,'bandpass',1800),
  hurt:v=>{tone(170,58,.2,.5,'sawtooth');puff(1100,.14,.45,'lowpass',240)},combo:()=>{[523,659,784,1047].forEach((f,i)=>tone(f,f,.16,.11,'square',rev,i*.055))},dropped:()=>tone(330,110,.4,.13,'triangle'),
  burn:()=>{for(let i=0;i<4;i++)tone(i%2?620:820,i%2?620:820,.12,.15,'square',fx,i*.14)},
  mount:()=>{tone(90,190,.25,.28,'sawtooth')},dismount:()=>tone(190,90,.16,.2,'sawtooth')
};
function event(S,k,v){if(!ac)return;try{
  if(k==='bolt'){const p=pan(v.x,v.y,v.z,S);tone(620,210,.11,.4,'sawtooth',p);return}
  if(k==='boom'||k==='pop'||k==='blast'){const p=pan(v.x,v.y,v.z,S),b=k==='boom'?1:.55;puff(1700,1.5*b,2*b,'lowpass',60,p);tone(92,24,.9*b,1.8*b,'sine',p);return}
  if(H[k])H[k](v);
  if(k==='combo')say({5:'v_c5',10:'v_c10',15:'v_c15'}[v]||(v%10===0?'v_c20':'v_c15'));if(k==='boss')say('v_boss',1);if(k==='bossdown')say('v_bossdown',1);if(k==='burn'&&S.p.on===v&&v.kind!=='fighter')say('v_burn')}catch(e){console.warn(k,e)}}
/* synthwave, 16 steps to the bar. it opens up as the combo grows */
const CH=[[57,60,64],[53,57,60],[60,64,67],[55,59,62],[57,60,64],[53,57,60],[50,53,57],[52,56,59]],hz=m=>440*2**((m-69)/12);
const LEAD=[76,0,0,79,0,0,81,0,79,0,76,0,74,0,72,0, 74,0,0,76,0,0,72,0,69,0,0,0,71,0,72,0, 76,0,0,79,0,0,84,0,83,0,79,0,76,0,79,0, 81,0,79,0,76,0,74,0,72,0,74,0,71,0,68,0];
function beat(t){
  const s=step16%16,bar=(step16>>4)%8,c=CH[bar],e=energy,q=(f,d,v,ty,dst=mus,cut=0)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=ty;o.frequency.value=f;g.gain.setValueAtTime(.0008,t);g.gain.exponentialRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+d);let n=o;if(cut){const b=ac.createBiquadFilter();b.type='lowpass';b.Q.value=6;b.frequency.setValueAtTime(cut,t);b.frequency.exponentialRampToValueAtTime(cut*.3,t+d);o.connect(b);n=b}n.connect(g);g.connect(dst);o.start(t);o.stop(t+d+.02)};
  const root=c[0]-24;q(hz(root+(s%4===2?12:0)),.17,.40,'sawtooth',mus,420+e*1500);
  if(s%4===0){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+.13);g.gain.setValueAtTime(.95,t);g.gain.exponentialRampToValueAtTime(.001,t+.24);o.connect(g);g.connect(filt);o.start(t);o.stop(t+.25)}
  const ns=(f,d,v,ty)=>{const o=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();o.buffer=nz;b.type=ty;b.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(b);b.connect(g);g.connect(mus);if(ty==='bandpass')g.connect(rev);o.start(t,Math.random());o.stop(t+d)};
  if(s===4||s===12)ns(1900,.2,.85,'bandpass');if(s%2===0||e>.55)ns(8200,.04,s%4===2?.34:.16,'highpass');
  if(s===0)for(const m of c)for(const d of[-.06,.06]){const o=ac.createOscillator(),g=ac.createGain(),b=ac.createBiquadFilter();o.type='sawtooth';o.frequency.value=hz(m+d);b.type='lowpass';b.frequency.value=700+e*1500;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.055,t+.35);g.gain.linearRampToValueAtTime(.001,t+2.1);o.connect(b);b.connect(g);g.connect(mus);g.connect(rev);o.start(t);o.stop(t+2.15)}
  if(e>.2)q(hz(c[(s*2+(s>>2))%3]+12+(s%8>5?12:0)),.13,.05+e*.09,'square',mus,900+e*2600);
  if(e>.5){const m=LEAD[step16%64];if(m){q(hz(m),.34,.12*e,'sawtooth',mus,3600);q(hz(m+.08),.34,.09*e,'sawtooth',rev,3200)}}
  step16++}
function frame(S,mode,raw){
  if(!ac)return;const t=ac.currentTime,p=S.p,play=mode==='play';const want=play?Math.min(1,.18+S.combo*.06+(S.boss?.3:0)):mode==='menu'?.12:.08;energy+=(want-energy)*Math.min(1,raw*1.2);
  filt.frequency.setTargetAtTime(mode==='pause'?300:play&&S.slowing?520:mode==='over'?700:16000,t,.07);windG.gain.setTargetAtTime(play?Math.min(.34,.05+Math.hypot(p.vx,p.vy,p.vz)*(p.on?.002:.011)):.05,t,.12);windF.frequency.setTargetAtTime(380+Math.hypot(p.vx,p.vy,p.vz)*42,t,.12);hookG.gain.setTargetAtTime(play&&p.hook?.07:0,t,.02);hookO.frequency.setTargetAtTime(170+(p.hook?p.hook.t*340:0),t,.05);
  if(next<t-.3)next=t+.05;while(next<t+.14){beat(next);next+=60/122/4}
}
return{start,load,event,frame,say,pause:()=>ac&&ac.suspend(),mute(v){muted=v;if(ac)out.gain.setTargetAtTime(v?0:.8,ac.currentTime,.02)},get ready(){return Object.keys(buf).length}};
})();
