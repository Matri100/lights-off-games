/* Slipline: every sound except the voice is made here. */
const SOUND=(()=>{
let ac=null,out,fx,mus,filt,nz,rev,windG,windF,hookO,hookG,boardG,boardF,sizG,muted=false,step16=0,next=0,energy=0,on=false,duck;const raw={},buf={};
const VO=['v_go', 'v_drop1', 'v_drop2', 'v_drop3', 'v_storm', 'v_rescue', 'v_last', 'v_gust', 'v_c10', 'v_c20', 'v_fell', 'v_caught', 'v_best', 'v_top'];
const dec=k=>ac.decodeAudioData(raw[k].slice(0)).then(b=>{buf[k]=b},()=>{});
function load(){for(const k of VO)fetch(k+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(b=>{raw[k]=b;if(ac)dec(k)}).catch(e=>console.warn(k,e))}
function start(){
  if(ac){ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;out=ac.createGain();out.gain.value=muted?0:.8;out.connect(c);c.connect(ac.destination);fx=ac.createGain();fx.connect(out);mus=ac.createGain();mus.gain.value=.5;duck=ac.createGain();filt=ac.createBiquadFilter();filt.type='lowpass';filt.frequency.value=16000;mus.connect(duck);duck.connect(filt);filt.connect(out);
  const n=ac.sampleRate*2;nz=ac.createBuffer(1,n,ac.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;const ir=ac.createBuffer(2,ac.sampleRate*2.6,ac.sampleRate);for(let k=0;k<2;k++){const b=ir.getChannelData(k);for(let i=0;i<b.length;i++)b[i]=(Math.random()*2-1)*(1-i/b.length)**2.4}rev=ac.createConvolver();rev.buffer=ir;const rg=ac.createGain();rg.gain.value=.3;rev.connect(rg);rg.connect(out);
  const w=ac.createBufferSource();w.buffer=nz;w.loop=true;windF=ac.createBiquadFilter();windF.type='bandpass';windF.frequency.value=500;windF.Q.value=.6;windG=ac.createGain();windG.gain.value=0;w.connect(windF);windF.connect(windG);windG.connect(out);w.start();
  hookO=ac.createOscillator();hookO.type='sawtooth';hookO.frequency.value=180;hookG=ac.createGain();hookG.gain.value=0;const hf=ac.createBiquadFilter();hf.type='lowpass';hf.frequency.value=1100;hookO.connect(hf);hf.connect(hookG);hookG.connect(out);hookO.start();const lp=(f,ty,q)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nz;s.loop=true;b.type=ty;b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b);b.connect(g);g.connect(out);s.start(0,Math.random());return[b,g]};[boardF,boardG]=lp(900,'bandpass',.7);[,sizG]=lp(5200,'highpass',.5);for(const k in raw)dec(k);next=ac.currentTime+.1}
function puff(f,dur,vol,type='lowpass',to=f,dst=fx,t0=0){const t=ac.currentTime+t0,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nz;s.loop=true;b.type=type;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(b);b.connect(g);g.connect(dst);s.start(t,Math.random());s.stop(t+dur)}
function tone(f,to,dur,vol,type='sine',dst=fx,t0=0,att=.004){const t=ac.currentTime+t0,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(1,to),t+dur);g.gain.setValueAtTime(.0008,t);g.gain.exponentialRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(dst);o.start(t);o.stop(t+dur)}
const pan=(x,y,z,S)=>{const p=S.p,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)||1,r=(dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))/d,s=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();if(s.pan)s.pan.value=r*.8;const g=ac.createGain();g.gain.value=Math.min(1,14/(8+d));s.connect(g);g.connect(fx);g.connect(rev);setTimeout(()=>{s.disconnect();g.disconnect()},3500);return s};
let voT=0;function say(k,force){if(!ac||!buf[k])return;const t=ac.currentTime;if(!force&&t<voT)return;voT=t+buf[k].duration+.4;const s=ac.createBufferSource(),g=ac.createGain();g.gain.value=.95;s.buffer=buf[k];s.connect(g);g.connect(out);s.start();duck.gain.setTargetAtTime(.45,t,.04);duck.gain.setTargetAtTime(1,t+buf[k].duration*.8,.25)}
const H={
  line:()=>{puff(5200,.10,.30,'highpass',2600);tone(1900,420,.10,.10,'triangle');tone(96,70,.14,.22,'sine')},taut:v=>{const k=Math.min(1,v/30);tone(190,120,.22,.10+k*.16,'triangle');puff(700,.14,.10+k*.22,'bandpass',300)},
  release:v=>{puff(3600,.16,.20,'bandpass',1400);if(v.good){tone(784,1175,.14,.10,'triangle',rev);tone(1175,1568,.2,.07,'sine',rev,.05)}},zip:()=>{tone(180,900,.30,.26,'sawtooth');puff(2600,.4,.5,'bandpass',5200)},no:()=>tone(200,150,.08,.10,'square'),
  jump:()=>{puff(800,.14,.24,'bandpass',1600);tone(150,260,.09,.14,'triangle')},flip:()=>puff(1300,.36,.34,'bandpass',2600),land:v=>{puff(900,.16,.3,'lowpass',160);tone(105,46,.14,.45)},wall:()=>{puff(1200,.10,.32,'lowpass',300);tone(130,80,.08,.2)},
  crash:()=>{puff(900,.35,.9,'lowpass',110);tone(120,36,.3,.8);tone(700,300,.18,.10,'square')},bump:()=>{puff(500,.15,.45,'lowpass',110);tone(100,50,.14,.4)},close:()=>puff(1100,.34,.42,'bandpass',3000),
  drop:()=>{[523.3,659.3,784,1046.5,1318.5].forEach((f,i)=>{tone(f,f,.7,.12,'triangle',rev,i*.07);tone(f*2,f*2,.4,.04,'sine',rev,i*.07)})},miss:()=>{tone(392,330,.35,.10,'triangle',rev);tone(311,262,.4,.10,'triangle',rev,.12)},
  combo:()=>[587.3,740,880].forEach((f,i)=>tone(f,f,.2,.09,'triangle',rev,i*.05)),dropped:()=>tone(330,165,.35,.10,'triangle'),rescue:()=>{tone(120,900,.6,.3,'sawtooth');puff(1800,.9,.6,'bandpass',4000);[392,523,659].forEach((f,i)=>tone(f,f,.4,.10,'triangle',rev,.25+i*.08))},gust:()=>puff(500,2.6,.6,'bandpass',1500)
};
let pk=0,pkT=0,said={};const once=(k,gap,S,pri)=>{if(!said[k]||S.t-said[k]>gap||S.t<said[k]){said[k]=S.t;say(k,pri);return true}};
function event(S,k,v){if(!ac)return;try{
  if(k==='pick'){const n=ac.currentTime;pk=n-pkT<1.3?Math.min(pk+1,11):0;pkT=n;const f=523.3*2**([0,2,4,7,9,12,14,16,19,21,24,26][pk]/12);tone(f,f,.22,.13,'triangle',rev);tone(f*2,f*2,.12,.05,'sine');return}
  if(k==='crack'||k==='collapse'){const p=pan((v.x0+v.x1)/2,v.y0,(v.z0+v.z1)/2,S);puff(k==='crack'?1500:700,k==='crack'?.5:1.8,2,'lowpass',90,p);tone(90,30,k==='crack'?.3:1.2,1.5,'sine',p);return}
  if(H[k])H[k](v);
  if(k==='combo'&&(v===10||v>=20&&v%10===0))say(v===10?'v_c10':'v_c20');if(k==='drop')say('v_drop'+(1+(S.drops-1)%3),1);if(k==='rescue')say(v?'v_rescue':'v_last',1);if(k==='gust')once('v_gust',50,S)}catch(e){console.warn(k,e)}}
/* the music: plucked strings and wooden mallets over a rolling beat. it opens up as your combo grows, and darkens with the storm */
const hz=m=>440*2**((m-69)/12),CH=[[50,57,62,66,69],[47,54,62,66,71],[43,55,59,62,67],[45,57,61,64,69]],SCL=[62,64,66,69,71,74,76,78,81,83];
const TUNE=[[0,0,5,0,4,0,3,0,4,0,0,2,0,3,0,0],[3,0,0,4,0,5,0,7,0,0,5,0,4,0,3,0],[2,0,3,0,4,0,0,5,0,4,0,3,0,0,2,0],[4,0,0,3,0,2,0,3,0,0,0,0,5,0,7,0]];
function kick(t,v){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(46,t+.10);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.26);o.connect(g);g.connect(mus);o.start(t);o.stop(t+.28)}
function shk(t,v,f=7000,d=.05){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nz;b.type='highpass';b.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b);b.connect(g);g.connect(mus);s.start(t,Math.random());s.stop(t+d+.02)}
function note(t,f,v,d,ty,cut,wet=true){const o=ac.createOscillator(),g=ac.createGain(),b=ac.createBiquadFilter();o.type=ty;o.frequency.value=f*(1+(Math.random()-.5)*.003);b.type='lowpass';b.Q.value=1;b.frequency.setValueAtTime(cut,t);b.frequency.exponentialRampToValueAtTime(Math.max(300,cut*.25),t+d);g.gain.setValueAtTime(.0008,t);g.gain.exponentialRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(b);b.connect(g);g.connect(mus);if(wet)g.connect(rev);o.start(t);o.stop(t+d+.03)}
function pad(t,c,D,v){for(const m of c)for(const q of[-.04,.05]){const o=ac.createOscillator(),g=ac.createGain(),b=ac.createBiquadFilter();o.type='sawtooth';o.frequency.value=hz(m+q);b.type='lowpass';b.frequency.setValueAtTime(320,t);b.frequency.linearRampToValueAtTime(500+energy*1500,t+D*.5);b.frequency.linearRampToValueAtTime(320,t+D);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+D*.3);g.gain.linearRampToValueAtTime(.0001,t+D*1.08);o.connect(b);b.connect(g);g.connect(mus);g.connect(rev);o.start(t);o.stop(t+D*1.1)}}
function beat(t){
  const s=step16%16,bar=step16>>4,e=energy,c=CH[(bar>>1)%4],L=60/124/4;
  if(s===0&&bar%2===0)pad(t,c,32*L,.020+.010*e);
  if(s%2===0){const m=c[1+[0,2,1,3,2,3,1,2][s/2]]+12;note(t,hz(m),.055+.05*e,.5,'triangle',2600)}
  if(e>.22&&(s===0||s===10||e>.5&&s===7))note(t,hz(c[0]-(c[0]>45?12:0)),.20,.34,'sawtooth',500,false);
  if(e>.34){if(s%8===0||e>.6&&s===11)kick(t,.55);if(s%8===4){shk(t,.13,1800,.13);kick(t,.1)}}if(e>.26)shk(t,(s%4===2?.06:.026)*(.5+e));
  const q=TUNE[(bar>>1)%4][s];if(q&&bar%8>=(e>.45?0:4)){note(t,hz(SCL[q]+(e>.72&&bar%4>1?12:0)),.10+.05*e,.7,'triangle',4200);note(t,hz(SCL[q]+12),.03+.02*e,.5,'sine',6000)}
  step16++}
function frame(S,mode,raw){
  if(!ac)return;const t=ac.currentTime,p=S.p,play=mode==='play',v=Math.hypot(p.vx,p.vy,p.vz),gap=S.stretch(),near=play?Math.max(0,1-gap/110):0;const want=play?Math.min(1,.30+S.combo*.045+(p.line?.05:0)+near*.25):mode==='menu'?.24:.08;energy+=(want-energy)*Math.min(1,raw*1.1);
  filt.frequency.setTargetAtTime(mode==='pause'?300:play&&S.slow<.5?900:mode==='over'?500:16000-near*9000,t,.08);windG.gain.setTargetAtTime(play?Math.min(.62,.03+(v/60)**1.6*.42+Math.abs(S.wind)*.02+near*.22):.05,t,.12);windF.frequency.setTargetAtTime(260+v*34+(p.vy<-20?300:0),t,.12);
  boardG.gain.setTargetAtTime(play&&(p.on==='roof'||p.on==='wall')?.10:0,t,.04);boardF.frequency.setTargetAtTime(700+500*Math.abs(Math.sin(t*13)),t,.02);hookG.gain.setTargetAtTime(play&&p.line&&p.line.taut?.018+Math.min(.03,v*.0005):0,t,.06);hookO.frequency.setTargetAtTime(p.line?86+v*1.1:80,t,.08);sizG.gain.setTargetAtTime(near*near*.10,t,.2);
  if(play&&gap<60&&once('v_storm',26,S));if(near>.3&&Math.random()<raw*.35){puff(200,2.6,.5*near+.2,'lowpass',50);tone(52,26,1.6,.5*near,'sine')}
  if(next<t-.3)next=t+.05;while(next<t+.14){beat(next);next+=60/124/4}
}
return{start,load,event,frame,say,pause:()=>ac&&ac.suspend(),mute(v){muted=v;if(ac)out.gain.setTargetAtTime(v?0:.8,ac.currentTime,.02)},get ready(){return Object.keys(buf).length}};
})();
