// pictures of Neon Freefall for checking, taken in a headless browser. usage: node tools/neon-shots.js out_dir [01,02]
const {spawn}=require('child_process'),fs=require('fs'),path=require('path');let pw;for(const m of['playwright','playwright-core','/usr/lib/node_modules/playwright','/usr/local/lib/node_modules/playwright'])try{pw=require(m);break}catch(e){}
const O=process.argv[2],only=process.argv[3]&&process.argv[3].split(',');fs.mkdirSync(O,{recursive:true});
const STEPS=[
 [
  "01",
  "",
  2500
 ],
 [
  "02",
  "begin",
  1800
 ],
 [
  "03",
  "S.god=1;p.yaw=0;p.pitch=-.05;for(const v of S.V)v.t+=0",
  3500
 ],
 [
  "04",
  "const v=S.V.find(v=>v.kind==='bomber'||v.kind==='cargo'&&v!==p.on);if(v){v.x=v.bx=p.x+26;v.z=v.bz=p.z-22;v.y=v.by=p.y-6;v.state='hold';p.yaw=-.86;p.pitch=-.08}",
  900
 ],
 [
  "05",
  "p.on=null;p.x+=14;p.y+=9;p.vy=5;p.vx=9;p.vz=-9;p.yaw=-.8;p.pitch=-.2;S.in.aim=true",
  420
 ],
 [
  "06",
  "S.in.aim=false;const e=S.E.find(e=>e.k==='sol');p.on=e.v;p.last=e.v;p.x=e.v.x+e.lx;p.z=e.v.z+e.lz+4;e.wait=9;e.tx=e.lx;e.tz=e.lz;p.y=S.top(e.v,p.x,p.z)||e.v.y+4;p.yaw=0;p.pitch=0;S.in.shoot=true",
  240
 ],
 [
  "07",
  "S.in.shoot=false;for(let i=0;i<3;i++)S.E.push({id:900+i,k:i<2?'jet':'drone',x:p.x-5+i*4,y:p.y+3+i,z:p.z-13,vx:0,vy:0,vz:0,a:3.1+i*.3,spin:.1,r:14,hp:40,fire:9,burst:0,flash:0,face:0,age:2,walk:0});p.pitch=.12",
  500
 ],
 [
  "08",
  "const v=S.V.find(v=>v!==p.on&&v.state!=='fall');if(v){VIEW.explode(v.x,v.y+3,v.z,2);v.state='burn';v.burn=6;p.yaw=Math.atan2(-(v.x-p.x),-(v.z-p.z));p.pitch=.02}",
  380
 ],
 [
  "09",
  "S.cleared=9;S.nextBoss=0;for(const v of S.V.slice())if(v!==p.on&&v!==S.boss){v.state='gone'}",
  400
 ],
 [
  "10",
  "const b=S.boss;if(b){b.x=b.bx=p.x+42;b.z=b.bz=p.z-52;b.y=b.by=p.y-16;b.state='hold';p.yaw=-.7;p.pitch=-.12}",
  1200
 ],
 [
  "11",
  "const b=S.boss;if(b){p.on=b;p.last=b;const c=S.E.find(e=>e.k==='core');p.x=b.x+c.lx+3;p.z=b.z+c.lz+11;p.y=S.top(b,p.x,p.z)||b.y+14;p.yaw=.2;p.pitch=0}",
  700
 ],
 [
  "12",
  "p.hp=0;S.over='shot';S.out.push(['over','shot']);S.score=14250;S.kills=61;S.maxCombo=14;S.planes=11",
  3000
 ]
];
if(process.env.COVER){STEPS.length=0;STEPS.push(['00','begin',1500],['c1',"document.getElementById('hud').style.display='none';document.getElementById('mute').style.display='none';S.god=1;for(const v of S.V)if(v!==p.on)v.state='gone';S.E.length=0",30],
['c2',"const o=S.V[0];const mk=(k,x,y,z)=>{const v={...o,id:700+x,kind:k,x,y,z,bx:x,by:y,bz:z,crew:0,had:0,w:20,d:40,turret:null,state:'hold',t:3};S.V.push(v);return v};o.x=o.bx=-9;o.y=o.by=-13;o.z=o.bz=-30;mk('bomber',27,-4,-62);mk('fighter',-40,15,-62);const J=(id,x,y,z)=>S.E.push({id,k:'jet',x,y,z,vx:0,vy:0,vz:0,a:3.14+Math.atan2(-x,-z)*0,spin:0,r:13,hp:42,fire:9,burst:0,flash:0,face:0,age:2,walk:0});p.on=null;p.x=0;p.y=3;p.z=0;p.vy=6;p.vx=p.vz=0;p.yaw=.05;p.pitch=-.06;J(801,-2.7,4.4,-7.5);J(802,5.4,8,-17);S.E.push({id:803,k:'drone',x:-8,y:8,z:-17,vx:0,vy:0,vz:0,hp:24,flash:0,face:0,age:2,fire:0,burst:0});for(const [q,w,e] of [[-6,-8,-24],[-12,-8,-30]])0;VIEW.explode(24,2,-60,1.6);S.in.shoot=true",150],['c3',"S.in.shoot=true;p.vy=2",60])}
(async()=>{const srv=spawn('node',['server.js'],{env:{...process.env,PORT:'8199',DATA_DIR:'/tmp/nfdata'}});await new Promise(r=>setTimeout(r,1500));
try{const b=await pw.chromium.launch({executablePath:fs.existsSync('/usr/bin/google-chrome')?'/usr/bin/google-chrome':undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const pg=await b.newPage({viewport:process.env.COVER?{width:1400,height:1050}:{width:1120,height:630}});
pg.on('console',m=>{if(!m.text().includes('GPU stall'))console.log('C',m.text().slice(0,900))});pg.on('pageerror',e=>console.log('ERR',e.message));await pg.addInitScript(()=>{let cb=null,T=0;window.requestAnimationFrame=f=>{cb=f;return 1};window.stepF=(n,draw)=>{const d=VIEW.draw;for(let i=0;i<n;i++){if(i<n-draw)VIEW.draw=()=>{};else VIEW.draw=d;T+=16.7;const f=cb;cb=null;if(f)f(T)}VIEW.draw=d}});await pg.goto('http://localhost:8199/neon-freefall/');await pg.waitForFunction("!document.getElementById('play').disabled",null,{timeout:70000,polling:300});await pg.evaluate('VIEW.pace=()=>{}');
for(const [n,js,ms] of STEPS){if(js==='begin')await pg.evaluate("document.getElementById('play').click()");else if(js)await pg.evaluate("(()=>{const f=freefall,S=f.S,p=S.p,VIEW=f.VIEW;"+js+"})()");await pg.evaluate(n=>stepF(n,Math.min(n,4)),Math.max(4,Math.round(ms/16.7)));if(js.includes('S.over='))await pg.waitForTimeout(1600);if(!only||only.includes(n))await pg.screenshot({path:path.join(O,n+'.jpg'),type:'jpeg',quality:process.env.COVER?88:74,timeout:90000})}
console.log(await pg.evaluate("[freefall.mode,freefall.VIEW.tier,JSON.stringify(freefall.board&&freefall.board.day),document.getElementById('rank').textContent,freefall.VIEW.info.triangles,freefall.VIEW.info.calls].join(' | ')"));console.log('done');await b.close()}finally{srv.kill()}})().catch(e=>{console.log('FAILED',e.message.slice(0,600));process.exit(1)});
