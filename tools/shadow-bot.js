const SIM=require('../public/long-shadow/sim.js');
function play(sk,max=900){const S=SIM.make(),p=S.p,D=1/120;let why={},ev={},wait=0,sunTime=0,n=0,run=false;const look=(x,y,z,k)=>{const e=S.eye(),dx=x-e[0],dy=y-e[1],dz=z-e[2],d=Math.hypot(dx,dz);let a=Math.atan2(-dx,-dz)-p.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));const b=Math.atan2(dy,d)-p.pitch;p.yaw+=a*Math.min(1,k*D);p.pitch=SIM.clamp(p.pitch+b*Math.min(1,k*D),-1.3,1.3);return Math.hypot(a,b)};
 while(!S.over&&S.t<max){for(const [k,v] of S.out.splice(0)){ev[k]=(ev[k]||0)+1;if(k==='hurt')why[v.why]=(why[v.why]||0)+v.d}
  n++;wait-=D;S.in.f=1;S.in.r=0;S.in.glide=p.vy<-6;if(!p.shade)sunTime+=D;
  if(!p.hook){
   const sun=S.sunK>.1&&!(p.imm>0),h=S.shelter();if(sun&&!p.shade&&p.heat>sk.fear)run=true;if(!sun||p.shade&&p.heat<.12)run=false;
   if(!h&&run)run=false;
   if(run&&h){ // straight for the shade, hooking anything big on the way
    const q=look(h.x,h.y+3,h.z,sk.turn);if(p.shade){S.in.f=0;if(p.on&&p.on!=='sand')S.in.f=1}else if(h.d>95&&wait<0&&q<.2){const o=S.aim();if(o&&o.r&&o.d>30){S.fire();wait=sk.react}}if(p.on==='sand'&&h.d>60&&Math.random()<D*.5||p.on&&p.on!=='sand'&&Math.random()<D*2)S.jump()}
   else{const E=S.E.filter(e=>e.hp>0).map(e=>[e,Math.hypot(e.x-p.x,e.y-p.y,e.z-p.z)-(e.k==='cell'?sk.greed-(e.belly&&p.y>e.y?60:0):0)]).filter(a=>a[0].k==='cell'?a[1]<100:a[1]<60).sort((a,b)=>a[1]-b[1]);const e=E[0]&&E[0][0];
    if(e){const q=look(e.x,e.y,e.z,sk.turn);if(e.belly&&p.on&&p.on!=='sand'){look(p.on.x+60,p.y+3,p.z,sk.turn);if(Math.random()<D*2)S.jump()}else if(q<.16&&wait<0){const o=S.aim();if(o&&(o.e||o.g&&p.on!==o.g)){S.fire();wait=sk.react}}}
    else if(h){look(h.x,h.y+3,h.z,sk.turn)}else{const g=S.G.filter(g=>g.state==='walk').sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];if(g)look(g.x,g.y,g.z,sk.turn)}}
  }
  S.step(D)}
 return{o:S.over||'time',t:Math.round(S.t),s:Math.round(S.score),k:S.kills,g:S.giants,c:S.maxCombo,day:S.day,dist:Math.round(S.dist),sun:Math.round(sunTime/S.t*100),why,ev}}
module.exports=play;
if(require.main===module)for(const [n,sk] of Object.entries({good:{turn:12,react:.18,greed:45,fear:.55},ok:{turn:7,react:.5,greed:30,fear:.4},new_:{turn:4,react:1.1,greed:15,fear:.25}})){const a=[];for(let i=0;i<20;i++)a.push(play(sk));const m=k=>{const b=a.map(x=>x[k]).sort((x,y)=>x-y);return b[0]+'/'+b[10]+'/'+b[19]},o={};a.forEach(x=>o[x.o]=(o[x.o]||0)+1);const w={};a.forEach(x=>{for(const k in x.why)w[k]=+((w[k]||0)+x.why[k]/20).toFixed(2)});console.log(n.padEnd(5),JSON.stringify(o),'secs',m('t'),'score',m('s'),'kills',m('k'),'giants',m('g'),'combo',m('c'),'day',m('day'),'dist',m('dist'),'sun%',m('sun'),JSON.stringify(w),'points/limit',Math.max(...a.map(x=>x.s/(20000+x.t*1200+x.t*x.t*9))).toFixed(2));}
