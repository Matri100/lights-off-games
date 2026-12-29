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
  land:14                  // seconds of floodlights the plane needs in the last hour
};
const CALLS=[['b22','p22'],['b23','p23'],['b00','p00'],['b01','p01'],['b02','p02'],['b03','p03'],['f04','p04'],['b05','p05']];
const LEN={b22:8,b23:3.6,b00:4.3,b01:8.3,b02:5,b03:5.8,f04:6.8,b05:7.6,p22:2.6,p23:2.7,p00:4.3,p01:1.5,p02:1.8,p03:1.6,p04:2,p05:2};
const lerp=(a,b,t)=>a+(b-a)*t;
function make(R=Math.random){
  const S={T,t:0,on:{heat:true,lights:false,cams:true,locks:false,radio:false},order:['heat','cams'],cap:3,temp:T.start,trip:0,pos:'ridge',wait:0,hold:0,pry:0,glare:0,stare:0,last:[],call:null,next:0,missed:0,plane:0,seen:false,over:null,inT:0,out:[]};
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
  const move=p=>{const from=S.pos;S.pos=p;S.hold=S.pry=S.glare=S.stare=0;if(T.dwell[p])S.wait=between(T.dwell[p]);emit('move',{from,to:p})};
  S.move=move;
  // it tries what you are not guarding
  const near=()=>{const w=S.on.locks?.8:S.on.lights?.12:.36;let p=R()<w?'window':R()<.5?'west':'east';if(S.last[0]===p&&S.last[1]===p)p=p==='window'?(R()<.5?'west':'east'):p==='west'?'east':'west';S.last=[p,S.last[0]];move(p)};
  const back=()=>move(R()<.35?'ridge':'far');
  function outside(dt){
    const q=Math.min(1,S.t/(T.hour*7.4)),a=lerp(.85,1.4,q);
    if(S.t<T.quiet&&S.pos==='ridge')return;
    if(S.pos==='ridge'||S.pos==='far'||S.pos==='yard'){
      if(S.hush>0){S.hush-=dt;return}
      S.wait-=dt*a*T.pull[S.on.heat?1:0]*(S.pos==='yard'&&S.on.lights?T.lit:1);
      if(S.wait<=0)S.pos==='ridge'?move('far'):S.pos==='far'?move('yard'):near();
    }else if(S.pos==='west'||S.pos==='east'){
      if(S.on.locks){S.hold+=dt;if(S.hold>=T.hold){emit('repel',S.pos);back()}}
      else{S.pry+=dt;if(S.pry>=lerp(...T.pry,q)){emit('open',S.pos);S.pos='in';S.inT=0}}
    }else if(S.pos==='window'){
      if(S.on.lights){S.glare+=dt;if(S.glare>=T.glare){emit('repel','window');back()}}
      else{S.stare+=dt;if(S.stare>=lerp(...T.smash,q)){emit('open','window');S.pos='in';S.inT=0}}
    }else if(S.pos==='in'){S.inT+=dt;if(S.inT>1.1)end('caught')}
  }
  function radio(dt){
    if(!S.call&&S.next<8&&S.t>=S.next*T.hour+(S.next?1.5:3)){S.call={n:S.next,lines:CALLS[S.next],i:0,p:0,left:T.ring,talk:false};S.next++;emit('ring',S.call.n)}
    const c=S.call;if(!c)return;
    if(S.on.radio){
      if(!c.talk){c.talk=true;c.p=0;emit('line',c.lines[c.i]);if(c.n===2&&c.i===0&&S.pos!=='in'){move('yard');S.hush=9}}
      c.p+=dt;if(c.p>=LEN[c.lines[c.i]]+.25){c.i++;c.p=0;if(c.i>=c.lines.length){S.call=null;emit('done',c.n);if(c.n===6&&S.pos!=='in'){move(R()<.5?'west':'east')}}else emit('line',c.lines[c.i])}
    }else{if(c.talk){c.talk=false;c.p=0;emit('cut')}c.left-=dt;if(c.left<=0){S.call=null;if(c.n!==6){S.missed++;emit('missed',S.missed);if(S.missed>=T.miss)end('silence')}}}
  }
  const end=k=>{if(!S.over){S.over=k;emit('over',k)}};
  S.step=dt=>{
    if(S.over)return;S.t+=dt;
    const h=S.t/T.hour,cap=h>=5.25&&h<6.75?2:3;if(cap!==S.cap){S.cap=cap;emit('cap',cap);while(used()>cap){const s=S.order.pop();S.on[s]=false;emit('off',s)}}
    if(S.trip>0){S.trip-=dt;if(S.trip<=0){S.trip=0;emit('back')}}
    S.temp=Math.max(-20,Math.min(21,S.temp+(S.on.heat?T.warm:-T.cool)*dt));if(S.temp<=T.freeze)end('cold');
    radio(dt);outside(dt);
    if(S.t>7*T.hour+8&&S.plane<T.land&&S.on.lights){S.plane+=dt;if(S.plane>=T.land)emit('landing')}
    if(S.t>=8*T.hour)end(S.plane>=T.land?'dawn':'lost');
  };
  return S;
}
return{SYS,COST,T,CALLS,LEN,make};
})();
