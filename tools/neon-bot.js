const SIM=require('../public/neon-freefall/sim.js'),fs=require('fs');const SH=JSON.parse(fs.readFileSync(process.argv[2]||__dirname+'/../public/neon-freefall/shapes.json'));
function play(skill,max=420){const S=SIM.make(SH),p=S.p,D=1/120;let react=0,why='',hold=0,ev={};let tgt=null,stuck=0;
 while(!S.over&&S.t<max){for(const [k,v] of S.out.splice(0))ev[k]=(ev[k]||0)+1;
  // aim: at an enemy, or at the next plane
  const burning=p.on&&(p.on.state==='burn')&&p.on.burn<7,alone=p.on&&!S.E.some(e=>e.v===p.on)&&p.on.state!=='burn'&&p.since>1.2,go=!p.on&&!p.mount&&S.t>1.5&&!(p.calm>0)||burning||alone||p.since>skill.stay;
  const look=(x,y,z,k)=>{const dx=x-p.x,dy=y-(p.y+1.62),dz=z-p.z,d=Math.hypot(dx,dz);let a=Math.atan2(-dx,-dz)-p.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));const b=Math.atan2(dy,d)-p.pitch;p.yaw+=a*Math.min(1,k*D);p.pitch+=b*Math.min(1,k*D);return Math.hypot(a,b)};
  S.in.f=S.in.r=0;S.in.shoot=false;S.in.aim=false;
  if(go&&!(p.hook)){ // nearest good plane
    let best=null,bs=1e9;for(const v of S.V){if(v===p.on||v===p.last&&p.on||v.state==='fall'||v.state==='burn')continue;const d=Math.hypot(v.x-p.x,(v.y-p.y)*1.5,v.z-p.z)+(v.seen?14:0)+(v.state==='in'?25:0)+(v.kind==='airship'?-10:0);if(d<bs){bs=d;best=v}}
    if(!best)best=p.last;const g=SH[best.kind].grabs.slice().sort((a,b)=>Math.hypot(best.x+a[0]-p.x,best.z+a[1]-p.z)-Math.hypot(best.x+b[0]-p.x,best.z+b[1]-p.z))[0],e=look(best.x+g[0],best.y+2.6,best.z+g[1],skill.turn);
    if(e<.6)S.in.f=1;hold+=D;if(p.on&&(p.on===best.on))S.in.f=0;if(e<.2&&hold>skill.react){const can=S.aimHook();if(can&&p.hookCd<=0){S.hook();hold=0}else if(p.on&&hold>skill.react+2.5)S.jump();else if(!p.on&&p.boost&&p.vy<-5)S.jump()}if(p.on&&!S.aimHook()&&best.state==='in')S.in.f=0;
  }else if(!p.hook){hold=0;const e=S.E.filter(e=>e.hp>0).map(e=>[e,Math.hypot(e.x-p.x,e.y-p.y,e.z-p.z)-(e.v===p.on?30:0)-(e.k==='drone'?14:0)]).sort((a,b)=>a[1]-b[1])[0];
    if(e){const q=look(e[0].x+(Math.sin(S.t*2.1))*skill.err,e[0].y+(e[0].k==='drone'?0:e[0].k==='core'?1.4:1.15)+Math.cos(S.t*1.7)*skill.err,e[0].z,skill.turn);S.in.shoot=q<.09&&e[1]<85;S.in.r=Math.sin(S.t*1.3)>0?.7:-.7;const v=p.on,cx=Math.cos(p.yaw)*S.in.r,cz=-Math.sin(p.yaw)*S.in.r;if(v&&(S.top(v,p.x+cx*4,p.z+cz*4)===null||S.top(v,p.x-cx*2,p.z-cz*2)===null||S.top(v,p.x,p.z+2)===null||S.top(v,p.x,p.z-2)===null)){S.in.r=0;S.in.f=0;const sp=SH[v.kind].spots.map(a=>[v.x+a[0]-p.x,v.z+a[1]-p.z]).sort((a,b)=>Math.hypot(...a)-Math.hypot(...b)).find(a=>Math.hypot(...a)>1)||[0,1],dx=sp[0],dz=sp[1],s=Math.sin(p.yaw),c=Math.cos(p.yaw),n=Math.hypot(dx,dz)*1.6;S.in.f=(-s*dx-c*dz)/n;S.in.r=(c*dx-s*dz)/n}}}
  S.step(D)}
 return{o:S.over||'time',t:Math.round(S.t),s:S.score,k:S.kills,a:S.airKills,c:S.maxCombo,pl:S.planes,cl:S.cleared,w:S.wave,ev}}
module.exports=play;
if(require.main===module){for(const [n,sk] of Object.entries({good:{turn:13,react:.12,err:.12,stay:14},ok:{turn:8,react:.35,err:.35,stay:18},new_:{turn:4.5,react:.8,err:.7,stay:26}})){const a=[];for(let i=0;i<24;i++)a.push(play(sk));const m=k=>{const b=a.map(x=>x[k]).sort((x,y)=>x-y);return b[0]+'/'+b[12]+'/'+b[23]};const o={};a.forEach(x=>o[x.o]=(o[x.o]||0)+1);console.log(n.padEnd(5),JSON.stringify(o),'secs',m('t'),'score',m('s'),'kills',m('k'),'combo',m('c'),'planes',m('pl'),'cleared',m('cl'),'wave',m('w'),'max pts/limit',Math.max(...a.map(x=>x.s/(4000+x.t*900+x.t*x.t*9))).toFixed(2))}
 console.log(play({turn:13,react:.12,err:.12,stay:14}).ev)}
