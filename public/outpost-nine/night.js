/* One night at the station: power, cold, the radio, and what is outside. No pictures or sound in here. */
const NIGHT=(()=>{
const SYS=['heat','lights','cams','locks','radio'];
const COST={heat:1,lights:2,cams:1,locks:1,radio:1}; // units of power
const T={
  hour:38,                 // seconds per hour. 22:00 to 06:00 is eight of them
  cool:1.9,warm:.8,        // degrees lost / gained per second
  start:19,freeze:-8,      // you lose if the room gets this cold
  trip:4.5,                // seconds in the dark after overloading the generator
  quiet:34,                // nothing comes near before this
  dwell:{ridge:[13,20],far:[8,12],yard:[7,11]},
  pull:[.7,1.15],          // how fast it comes closer with the heat off / on
  lit:.4,                  // and how much the floodlights slow it down in the yard
  hold:5.5,pry:[7.5,3.5],  // locked this long and it gives up. unlocked this long (early, late) and it is in
  glare:2.4,smash:[11,5.8],     // lights this long and it leaves the window. dark this long (early, late) and it breaks it
  ring:24,miss:3,          // seconds to answer the radio, and how many you can miss
  land:14,                 // seconds of floodlights the plane needs in the last hour
  fail:[1.5,3.5,5.5],walk:.135,fix:4.5,hunt:9,out:1.7, // night 2: the generator stops, and you walk out along a rope
  guests:6.5,door:55       // night 3: two people knock, and this long to choose
};
const CALLS3=[null,null,[['n0','q0'],['n1','q1'],['n2','q2'],['n3','q3'],['n4','q4'],['n5','q5'],['nf','q6'],['n7','q7']],[['o0','w0'],['o1','w1'],['o2','w2'],['o3','w3'],['o4','w4'],['o5','w5'],['of','w6']]];
const CALLS=[['b22','p22'],['b23','p23'],['b00','p00'],['b01','p01'],['b02','p02'],['b03','p03'],['f04','p04'],['b05','p05']];
const LEN=Object.assign(typeof LEN23==='undefined'?{}:LEN23,{b22:8,b23:3.6,b00:4.3,b01:8.3,b02:5,b03:5.8,f04:6.8,b05:7.6,p22:2.6,p23:2.7,p00:4.3,p01:1.5,p02:1.8,p03:1.6,p04:2,p05:2});
const lerp=(a,b,t)=>a+(b-a)*t;
function make(R=Math.random,night=1){
  const calls=CALLS3[night]||CALLS,sides=R()<.5?['west','east']:['east','west'];
  const S={night,broken:false,fails:0,fixed:0,walk:null,dir:0,fix:false,hunted:0,guest:null,T,t:0,on:{heat:true,lights:false,cams:true,locks:false,radio:false},order:['heat','cams'],cap:3,temp:T.start,trip:0,pos:'ridge',wait:0,hold:0,pry:0,glare:0,stare:0,last:[],call:null,next:0,missed:0,plane:0,seen:false,over:null,inT:0,out:[]};
  const emit=(k,v)=>S.out.push([k,v]),between=([a,b])=>a+(b-a)*R();
  S.wait=between(T.dwell.ridge);
  const used=()=>SYS.reduce((n,s)=>n+(S.on[s]?COST[s]:0),0);S.used=used;
  S.hourNo=()=>Math.min(7,Math.floor(S.t/T.hour));
  S.clock=()=>{const m=Math.min(480,Math.floor(S.t/T.hour*60));return String((22+Math.floor(m/60))%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
  S.toggle=s=>{
    if(S.over||S.trip>0)return emit('dead');
    if(S.on[s]){S.on[s]=false;S.order=S.order.filter(q=>q!==s);return emit('off',s)}
    if(used()+COST[s]>S.cap){for(const q of SYS)S.on[q]=false;S.order=[];S.trip=T.trip;return emit('trip')}
    S.on[s]=true;S.order.push(s);emit('on',s);
  };
  // night 2: out along the rope
  S.goOut=()=>{if(S.over||S.walk||S.trip>0||S.pos==='west'||S.pos==='in')return emit('dead');if(S.on.locks)S.toggle('locks');S.walk={u:0};S.dir=0;S.fix=false;S.hunted=0;emit('out')};
  function trip2(dt){
    const w=S.walk;if(!w)return;w.u=Math.min(1,w.u+S.dir*T.walk*dt);if(w.u<0||w.u===0&&S.dir<0){S.walk=null;S.dir=0;emit('home');if(S.pos==='yard')move('west');return}
    if(w.u>=.97&&S.fix&&S.broken){S.fixed+=dt;if(S.fixed>=T.fix){S.broken=false;S.fixed=0;S.fix=false;emit('fixed')}}
    if(S.pos==='yard'){S.hunted+=dt;if(S.hunted>=T.hunt)end('caught')}
  }
  // night 3: one of them is Jonas
  S.ask=(q,side)=>{const g=S.guest;if(!g||g.busy>0||g.asked[side+q]||g.done)return;g.asked[side+q]=1;g.busy=2.2;const real=side===g.jonas;emit('answer',{q,side,real,ok:real||q!==g.lie})};
  S.letIn=side=>{const g=S.guest;if(!g||g.done)return;g.done=side;if(side===g.jonas)end('dawn');else{g.wrong=true;emit('open',side);S.pos='in';S.inT=0}};
  const move=p=>{const from=S.pos;S.pos=p;S.hold=S.pry=S.glare=S.stare=0;if(T.dwell[p])S.wait=between(T.dwell[p]);emit('move',{from,to:p})};
  S.move=move;
  // it tries what you are not guarding
  const near=()=>{const w=S.on.locks?.8:S.on.lights?.12:.36;let p=R()<w?'window':R()<.5?'west':'east';if(S.last[0]===p&&S.last[1]===p)p=p==='window'?(R()<.5?'west':'east'):p==='west'?'east':'west';S.last=[p,S.last[0]];move(p)};
  const back=()=>move(R()<.35?'ridge':'far');
  function outside(dt){
    if(S.guest){const g=S.guest;if(g.busy>0)g.busy-=dt;if(S.pos==='in'){S.inT+=dt;if(S.inT>1.1)end('caught');return}if(!g.done&&(g.left-=dt)<=0){g.late=true;g.done='none';emit('open',sides[1]);S.pos='in';S.inT=0}return}
    if(S.walk&&S.pos==='yard')return;
    const q=Math.min(1,S.t/(T.hour*7.4)),a=lerp(.85,1.4,q);
    if(S.t<T.quiet&&S.pos==='ridge')return;
    if(S.pos==='ridge'||S.pos==='far'||S.pos==='yard'){
      if(S.hush>0){S.hush-=dt;return}
      S.wait-=dt*a*(S.walk?T.out:T.pull[S.on.heat?1:0])*(S.pos==='yard'&&S.on.lights?T.lit:1);
      if(S.wait<=0)S.pos==='ridge'?move('far'):S.pos==='far'?(S.hunted=0,move('yard')):near();
    }else if(S.pos==='west'||S.pos==='east'){
      if(S.on.locks){S.hold+=dt;if(S.hold>=T.hold){emit('repel',S.pos);back()}}
      else{S.pry+=dt;if(S.pry>=lerp(...T.pry,q)){emit('open',S.pos);S.pos='in';S.inT=0}}
    }else if(S.pos==='window'){
      if(S.on.lights){S.glare+=dt;if(S.glare>=T.glare){emit('repel','window');back()}}
      else{S.stare+=dt;if(S.stare>=lerp(...T.smash,q)){emit('open','window');S.pos='in';S.inT=0}}
    }else if(S.pos==='in'){S.inT+=dt;if(S.inT>1.1)end('caught')}
  }
  function radio(dt){
    if(S.guest)return;if(!S.call&&S.next<calls.length&&S.t>=S.next*T.hour+(S.next?1.5:3)){S.call={n:S.next,lines:calls[S.next],i:0,p:0,left:T.ring,talk:false};S.next++;emit('ring',S.call.n)}
    const c=S.call;if(!c)return;
    if(S.on.radio){
      if(!c.talk){c.talk=true;c.p=0;emit('line',c.lines[c.i]);if(night===1&&c.n===2&&c.i===0&&S.pos!=='in'){move('yard');S.hush=9}}
      c.p+=dt;if(c.p>=LEN[c.lines[c.i]]+.25){c.i++;c.p=0;if(c.i>=c.lines.length){S.call=null;emit('done',c.n);if(c.n===6&&S.pos!=='in'&&!S.walk){move(night===3||R()<.5?'west':'east')}}else emit('line',c.lines[c.i])}
    }else{if(c.talk){c.talk=false;c.p=0;emit('cut')}c.left-=dt;if(c.left<=0){S.call=null;if(c.n!==6){S.missed++;emit('missed',S.missed);if(S.missed>=T.miss)end('silence')}}}
  }
  const end=k=>{if(!S.over){S.over=k;emit('over',k)}};
  S.step=dt=>{
    if(S.over)return;S.t+=dt;
    const h=S.t/T.hour;if(night===2&&S.fails<3&&h>=T.fail[S.fails]){S.fails++;S.broken=true;emit('gen',S.fails)}
    if(night===3&&!S.guest&&h>=T.guests&&S.pos!=='in'&&S.trip<=0){S.call=null;S.pos='guests';S.guest={jonas:sides[0],lie:R()*3|0,asked:{},left:T.door,busy:9};emit('guests',S.guest)}
    const cap=S.broken?2:night!==2&&!S.guest&&h>=5.25&&h<6.75?2:3;if(cap!==S.cap){S.cap=cap;emit('cap',cap);while(used()>cap){const s=S.order.pop();S.on[s]=false;emit('off',s)}}
    if(S.trip>0){S.trip-=dt;if(S.trip<=0){S.trip=0;emit('back')}}
    S.temp=Math.max(-20,Math.min(21,S.temp+(S.guest?-.32:S.walk?-.7:S.on.heat?T.warm:-T.cool)*dt));if(S.temp<=T.freeze)end('cold');
    if(S.guest)S.t=Math.min(S.t,7.8*T.hour);
    trip2(dt);if(S.over)return;radio(dt);outside(dt);
    if(night===1&&S.t>7*T.hour+8&&S.plane<T.land&&S.on.lights){S.plane+=dt;if(S.plane>=T.land)emit('landing')}
    if(S.t>=8*T.hour)end(night>1||S.plane>=T.land?'dawn':'lost');
  };
  return S;
}
return{SYS,COST,T,CALLS,LEN,make};
})();
