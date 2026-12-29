// The rules of the night: who comes, and what is wrong with them.
const DESK=(()=>{
const KIDS=[
 {id:'mia',name:'Mia',g:'g',v:'m',who:'Dad',coat:'yellow',hat:['woolly','red'],boots:'blue',toy:['balloon','red'],face:0,hair:0x7a3b1c},
 {id:'theo',name:'Theo',g:'b',v:'f',who:'Mum',coat:'blue',hat:['cap','yellow'],boots:'white',toy:['rabbit',''],face:1,hair:0x17110f},
 {id:'ivy',name:'Ivy',g:'g',v:'of',who:'Grandma',coat:'red',hat:['earmuffs','white'],boots:'yellow',toy:['windmill',''],face:2,hair:0xd8b25a},
 {id:'oscar',name:'Oscar',g:'b',v:'om',who:'Grandpa',coat:'white',hat:['woolly','blue'],boots:'red',toy:['balloon','blue'],face:3,hair:0x3a2416},
 {id:'nina',name:'Nina',g:'g',v:'f',who:'Mum',coat:'blue',hat:null,boots:'red',toy:['windmill',''],face:1,hair:0x17110f},
 {id:'leo',name:'Leo',g:'b',v:'m',who:'Dad',coat:'red',hat:['cap','white'],boots:'blue',toy:['rabbit',''],face:0,hair:0xc4622a},
 {id:'ada',name:'Ada',g:'g',v:'f',who:'Auntie',coat:'yellow',hat:['earmuffs','blue'],boots:'white',toy:['lantern',''],face:3,hair:0x2a1a12},
 {id:'finn',name:'Finn',g:'b',v:'m',who:'Dad',coat:'white',hat:['woolly','red'],boots:'yellow',toy:['lantern',''],face:2,hair:0xe0c27c},
 {id:'rosa',name:'Rosa',g:'g',v:'of',who:'Grandma',coat:'blue',hat:['woolly','white'],boots:'yellow',toy:['balloon','yellow'],face:0,hair:0x4a2a18}];
const COL=['red','blue','yellow','white'],TOYS=['rabbit','windmill','lantern'];
const cap=s=>s[0].toUpperCase()+s.slice(1),hat=h=>!h?'no hat':h[0]==='earmuffs'?h[1]+' earmuffs':`${h[1]} ${h[0]==='cap'?'cap':'woolly hat'}`,toy=t=>t[0]==='balloon'?t[1]+' balloon':{rabbit:'toy rabbit',windmill:'paper windmill',lantern:'lantern'}[t[0]];
const notes=k=>[['Name',k.name],['Coat',k.coat],['Hat',k.hat?hat(k.hat):'none'],['Boots',k.boots],['Carrying',toy(k.toy)],['Collected by',k.who]];
const pick=a=>a[Math.random()*a.length|0],mix=a=>{a=a.slice();for(let i=a.length;i--;){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function visitor(k,tell){ // tell: null for a real child, or the one thing that gives it away
  const l={coat:k.coat,hat:k.hat,boots:k.boots,toy:k.toy},v={kid:k,look:l,tell,fake:!!tell,why:''},other=c=>pick(COL.filter(q=>q!==c));
  if(tell==='detail'){
    const a=v.attr=pick(['coat','hat','boots','boots','toy']);
    if(a==='coat'){l.coat=other(k.coat);v.why=`The coat was ${l.coat}. You had written ${k.coat}.`}
    if(a==='boots'){l.boots=other(k.boots);v.why=`The boots were ${l.boots}. You had written ${k.boots}.`}
    if(a==='hat'){l.hat=k.hat?(Math.random()<.4?null:[k.hat[0],other(k.hat[1])]):['woolly',pick(COL)];v.why=`${k.hat?'You had written a hat: '+hat(k.hat):'You had written no hat'}. This one had ${l.hat?hat(l.hat):'none'}.`}
    if(a==='toy'){l.toy=k.toy[0]==='balloon'?['balloon',other(k.toy[1])]:[pick(TOYS.filter(t=>t!==k.toy[0])),''];v.why=`It was carrying a ${toy(l.toy)}. You had written a ${toy(k.toy)}.`}
  }
  if(tell==='who')v.why=`It didn’t know who was coming. You had written ${k.who}.`;
  if(tell==='breath')v.why='The glass stayed clear. It had no breath.';
  if(tell==='strings')v.why='There were strings above its head.';
  return v;
}
function night(){
  const k=mix(KIDS);let r;do r=[0,1,2].map(()=>Math.random()<.55);while(r.every(x=>x)||r.every(x=>!x));
  const odd=(b,a)=>b?null:pick(a),q=[visitor(k[0],null),visitor(k[1],'detail'),visitor(k[2],odd(r[0],['detail','who','who'])),visitor(k[3],'breath'),visitor(k[4],odd(r[1],['detail','who','breath'])),visitor(k[5],'strings'),visitor(k[6],odd(r[2],['detail','who','breath','strings']))];
  const f=pick(['breath','strings']),two=mix([null,f]);q.push(visitor(k[7],two[0]),visitor(k[7],two[1]));q[8].again=true;
  q[0].tape='t1';q[3].tape='t2';q[5].tape='t3';
  const z=pick([null,'breath','strings']);q.push({last:true,tape:'t4',tell:z,fake:!!z,why:z==='breath'?'She had no breath.':'There were strings above her head.',kid:{id:'z',name:'You',g:'g',who:'Her'},look:{coat:'plum',hat:null,boots:'black',toy:['none','']}});
  return q;
}
const LIMIT=i=>i===9?48:[55,46,42,38,36,33,31,29,28][i];
return{KIDS,visitor,night,notes,LIMIT,cap};
})();
