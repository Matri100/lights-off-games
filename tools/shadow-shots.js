// pictures of Long Shadow for checking, taken in a headless browser. usage: node tools/shadow-shots.js out_dir [01,02]
const {spawn}=require('child_process'),fs=require('fs'),path=require('path');let pw;for(const m of['playwright','playwright-core','/usr/lib/node_modules/playwright','/usr/local/lib/node_modules/playwright'])try{pw=require(m);break}catch(e){}
const O=process.argv[2],only=process.argv[3]&&process.argv[3].split(',');fs.mkdirSync(O,{recursive:true});
const STEPS=[['01','',2500],['02','begin',2600],
['03',"S.god=1;S.skimT=S.kiteT=99;p.yaw+=.5;f.keys.KeyW=1",1800],
['04',"const g=S.G[0];p.x=g.x+40;p.z=g.z+38;p.y=S.H(p.x,p.z);p.on='sand';p.vx=0;p.vz=-24;p.yaw=.55;p.pitch=.16",900],
['05',"const g=S.G[0];p.on=g;p.x=g.x+4;p.z=g.z+24;p.y=g.y+8.6;p.vx=0;p.vz=-16;p.yaw=.1;p.pitch=-.05",500],
['06',"p.on=null;p.y+=26;p.vy=2;p.vz=-24;p.x+=50;p.yaw=.7;p.pitch=-.15;f.keys.Space=1;S.in.glide=true",700],
['07',"f.keys.Space=0;p.on='sand';p.x-=120;p.z-=70;p.y=S.H(p.x,p.z);p.vy=0;p.yaw=0;p.pitch=0;S.u=.5;for(let i=0;i<3;i++)S.E.push({id:900+i,k:i<2?'skim':'kite',x:p.x-7+i*7,y:p.y+4+i*2,z:p.z-17-i*3,vx:0,vy:0,vz:-20,hp:1,a:3.1+i*.4,spin:0,r:17+i*3,fire:9,burst:0,age:2,dive:0})",500],
['08',"p.heat=.85;S.god=0;S.shake=0",350],
['09',"S.god=1;S.stormT=20;S.storm=.9;S.stormAt=9",900],
['10',"S.stormT=0;S.storm=0;S.u=.999",3600],
['11',"S.night=0;S.u=.93;S.sunK=1;const g=S.G.find(g=>g.kind!=='barge')||S.G[0];p.x=g.x-60;p.z=g.z+70;p.y=S.H(p.x,p.z);p.yaw=-.7;p.pitch=.18",1500],
['12',"S.god=0;S.cause='sun';p.heat=1;S.over='sun';S.out.push(['over','sun']);S.score=14250;S.kills=21;S.maxCombo=14;S.giants=3",3000]];
(async()=>{const srv=spawn('node',['server.js'],{env:{...process.env,PORT:'8198',DATA_DIR:'/tmp/nfdata'}});await new Promise(r=>setTimeout(r,1500));
try{const b=await pw.chromium.launch({executablePath:fs.existsSync('/usr/bin/google-chrome')?'/usr/bin/google-chrome':undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const pg=await b.newPage({viewport:process.env.COVER?{width:1400,height:1050}:{width:1120,height:630}});
pg.on('console',m=>{if(!m.text().includes('GPU stall'))console.log('C',m.text().slice(0,900))});pg.on('pageerror',e=>console.log('ERR',e.message));await pg.addInitScript(()=>{let cb=null,T=0;window.requestAnimationFrame=f=>{cb=f;return 1};window.stepF=(n,draw)=>{const d=VIEW.draw;for(let i=0;i<n;i++){if(i<n-draw)VIEW.draw=()=>{};else VIEW.draw=d;T+=16.7;const f=cb;cb=null;if(f)f(T)}VIEW.draw=d}});await pg.goto('http://localhost:8198/long-shadow/');await pg.waitForFunction("!document.getElementById('play').disabled",null,{timeout:70000,polling:300});await pg.evaluate('VIEW.pace=()=>{}');
for(const [n,js,ms] of STEPS){if(js==='begin')await pg.evaluate("document.getElementById('play').click()");else if(js)await pg.evaluate("(()=>{const f=shadow,S=f.S,p=S.p;"+js+"})()");await pg.evaluate(n=>stepF(n,Math.min(n,4)),Math.max(4,Math.round(ms/16.7)));if(js.includes('S.over='))await pg.waitForTimeout(1600);if(!only||only.includes(n))await pg.screenshot({path:path.join(O,n+'.jpg'),type:'jpeg',quality:process.env.COVER?88:74,timeout:90000})}
console.log(await pg.evaluate("[shadow.mode,shadow.VIEW.tier,JSON.stringify(shadow.board&&shadow.board.day),document.getElementById('rank').textContent,shadow.VIEW.info.triangles,shadow.VIEW.info.calls].join(' | ')"));console.log('done');await b.close()}finally{srv.kill()}})().catch(e=>{console.log('FAILED',e.message.slice(0,600));process.exit(1)});
