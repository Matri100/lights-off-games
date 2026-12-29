# pictures of Neon Freefall for checking, taken in a headless browser. usage: python3 tools/neon-shots.py out_dir
import asyncio,subprocess,sys,os
from playwright.async_api import async_playwright
O=sys.argv[1];os.makedirs(O,exist_ok=True)
STEPS=[('01','',2500),
('02',"begin",1800),
('03',"S.god=1;p.yaw=0;p.pitch=-.05;for(const v of S.V)v.t+=0",3500),
('04',"const v=S.V.find(v=>v.kind==='bomber'||v.kind==='cargo'&&v!==p.on);if(v){v.x=v.bx=p.x+26;v.z=v.bz=p.z-22;v.y=v.by=p.y-6;v.state='hold';p.yaw=-.86;p.pitch=-.08}",900),
('05',"p.on=null;p.x+=14;p.y+=9;p.vy=5;p.vx=9;p.vz=-9;p.yaw=-.8;p.pitch=-.2;S.in.aim=true",420),
('06',"S.in.aim=false;const e=S.E.find(e=>e.k==='sol');p.on=e.v;p.last=e.v;p.x=e.v.x+e.lx;p.z=e.v.z+e.lz+5;p.y=S.top(e.v,p.x,p.z)||e.v.y+4;p.yaw=0;p.pitch=0;S.in.shoot=true",240),
('07',"S.in.shoot=false;for(let i=0;i<3;i++)S.E.push({id:900+i,k:i<2?'jet':'drone',x:p.x-5+i*4,y:p.y+3+i,z:p.z-13,vx:0,vy:0,vz:0,a:3.1+i*.3,spin:.1,r:14,hp:40,fire:9,burst:0,flash:0,face:0,age:2,walk:0});p.pitch=.12",500),
('08',"const v=S.V.find(v=>v!==p.on&&v.state!=='fall');if(v){VIEW.explode(v.x,v.y+3,v.z,2);v.state='burn';v.burn=6;p.yaw=Math.atan2(-(v.x-p.x),-(v.z-p.z));p.pitch=.02}",380),
('09',"S.cleared=9;S.nextBoss=0;for(const v of S.V.slice())if(v!==p.on&&v!==S.boss){v.state='gone'}",400),
('10',"const b=S.boss;if(b){b.x=b.bx=p.x+42;b.z=b.bz=p.z-52;b.y=b.by=p.y-16;b.state='hold';p.yaw=-.7;p.pitch=-.12}",1200),
('11',"const b=S.boss;if(b){p.on=b;p.last=b;const c=S.E.find(e=>e.k==='core');p.x=b.x+c.lx+3;p.z=b.z+c.lz+11;p.y=S.top(b,p.x,p.z)||b.y+14;p.yaw=.2;p.pitch=0}",700),
('12',"p.hp=0;S.over='shot';S.out.push(['over','shot']);S.score=48250;S.kills=61;S.maxCombo=14;S.planes=11",3000)]
async def main():
  srv=subprocess.Popen(['node','server.js'],env={**os.environ,'PORT':'8199','DATA_DIR':'/tmp/nfdata'})
  await asyncio.sleep(1.5)
  try:
   async with async_playwright() as p:
    b=await p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':1120,'height':630})
    pg.on('console',lambda m:None if 'GPU stall' in m.text else print('C',m.text[:600]));pg.on('pageerror',lambda e:print('ERR',e))
    await pg.goto('http://localhost:8199/neon-freefall/');await pg.wait_for_function("!document.getElementById('play').disabled",timeout=60000)
    await pg.evaluate("VIEW_HOLD=1")
    only=sys.argv[2].split(',') if len(sys.argv)>2 else None
    for n,js,ms in STEPS:
      if js=='begin': await pg.evaluate("document.getElementById('play').click()")
      elif js: await pg.evaluate("()=>{const f=freefall,S=f.S,p=S.p,VIEW=f.VIEW;"+js+"}")
      await pg.wait_for_timeout(ms)
      if not only or n in only: await pg.screenshot(path=f'{O}/{n}.jpg',type='jpeg',quality=72)
    print(await pg.evaluate("[freefall.mode,freefall.VIEW.tier,JSON.stringify(freefall.board&&freefall.board.day),document.getElementById('rank').textContent,freefall.VIEW.info.triangles,freefall.VIEW.info.calls]"))
    await b.close()
  finally: srv.kill()
asyncio.run(main())
