/* Slipline: the courier. A modelled body on sixteen bones, moved by springs, with real cloth for the coat tails and scarf. */
G.hero=async scene=>{
const {V3,col,std,U,rnd}=G,{clamp,lerp}=SIM,{sin,cos,PI,hypot}=Math;
const b=await fetch('hero.bin').then(r=>{if(!r.ok)throw new Error('hero.bin '+r.status);return r.arrayBuffer()}),n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),al=x=>(x+3)&~3,V=h.v;let o=4+n;
const P=new Int16Array(b,o,V*3);o+=al(V*6);const N=new Int8Array(b,o,V*3);o+=al(V*3);const MA=new Uint8Array(b,o,V);o+=al(V);const BI=new Uint8Array(b,o,V*4);o+=V*4;const BW=new Uint8Array(b,o,V*4);o+=V*4;const IX=new Uint32Array(b,o,h.i);
const LOOK=[[.54,.195,.014,.80,0,0],[.52,.50,.46,.36,0,0],[.25,2.4,2.2,.3,0,1],[.012,.20,.20,.9,0,0],[.045,.055,.095,.85,0,0],[.15,.070,.032,.55,0,0],[.62,.40,.14,.34,.8,0],[4.2,2.0,.45,.5,0,1]];
const g=new THREE.BufferGeometry(),p=new Float32Array(V*3),q=new Float32Array(V*3),c=new Float32Array(V*3),m=new Float32Array(V*3),w=new Float32Array(V*4);for(let i=0;i<V;i++){const l=LOOK[MA[i]];for(let k=0;k<3;k++){p[i*3+k]=P[i*3+k]/32000+(k===1?.9:0);q[i*3+k]=N[i*3+k]/127;c[i*3+k]=l[k]}if(MA[i]===3&&p[i*3+2]>0){const s=1-.30*Math.min(1,p[i*3+2]/.05);p[i*3]*=s;p[i*3+2]*=s}m[i*3]=l[3];m[i*3+1]=l[4];m[i*3+2]=l[5];let s=0;for(let k=0;k<4;k++)s+=BW[i*4+k];for(let k=0;k<4;k++)w[i*4+k]=BW[i*4+k]/(s||1)}
const at=(k,a,s,z)=>g.setAttribute(k,new THREE.BufferAttribute(a,s,z));at('position',p,3);at('normal',q,3);at('color',c,3);at('mt',m,3);at('skinIndex',new Uint16Array(BI),4);at('skinWeight',w,4);g.setIndex(new THREE.BufferAttribute(IX,1));
const mat=std(1,1,1,{vertexColors:true,skinning:true,roughness:.8},{key:'hero',env:.95,vhead:'attribute vec3 mt;varying vec3 vm;varying vec3 bp;',vert:'vm=mt;bp=position;',fhead:'varying vec3 vm;varying vec3 bp;',map:'{float wv=ns(bp.xy*vec2(210.,210.))*.5+ns(bp.zy*210.)*.5;float wr=ns(bp.xy*16.+bp.z*13.);if(vm.z<.5){diffuseColor.rgb*=.80+.18*wv+.20*wr;diffuseColor.rgb*=mix(.55,1.,smoothstep(.0,.16,abs(bp.y-1.045)+step(1.2,bp.y)));}}',rough:'roughnessFactor=vm.x;',metal:'metalnessFactor=vm.y;',glow:'totalEmissiveRadiance+=diffuseColor.rgb*vm.z;{vec3 v=normalize(cameraPosition-wP);float r=pow(1.-max(dot(normalize(wN),v),0.),3.);totalEmissiveRadiance+=diffuseColor.rgb*sc*r*.16*step(vm.z,.5);}'});
const J=h.joints,par={spine:'hips',chest:'spine',head:'chest',La:'chest',Le:'La',Lh:'Le',Ra:'chest',Re:'Ra',Rh:'Re',Ll:'hips',Lk:'Ll',Lf:'Lk',Rl:'hips',Rk:'Rl',Rf:'Rk'},O={};h.bones.forEach(k=>{const e=O[k]=new THREE.Bone();const a=J[k],r=par[k]?J[par[k]]:[0,J.hips[1],0];e.position.set(a[0]-r[0],a[1]-r[1],a[2]-r[2]);if(par[k])O[par[k]].add(e)});
const root=new THREE.Group();scene.add(root);const body=new THREE.SkinnedMesh(g,mat);body.frustumCulled=false;body.castShadow=body.receiveShadow=true;
{const pr=new THREE.Group();pr.position.y=J.hips[1];O.hips.position.set(0,0,0);pr.add(O.hips);body.add(pr);body.updateMatrixWorld(true);body.bind(new THREE.Skeleton(h.bones.map(k=>O[k])));pr.position.y=0;body.position.set(0,0,0)}root.add(body); // from here on the hips are the middle of everything
const lamp=new THREE.PointLight(0xffa040,.9,7,2);lamp.position.set(.3,-.02,.05);O.hips.add(lamp);
/* cloth */
const sheet=(w,h,m)=>{const g=new THREE.BufferGeometry(),ix=[];g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(w*h*3),3));for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){const a=j*w+i;ix.push(a,a+w,a+1,a+1,a+w,a+w+1)}g.setIndex(ix);const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;o.w=w;o.h=h;scene.add(o);return o};
const two=(r,g,b,k)=>std(r,g,b,{side:THREE.DoubleSide,roughness:.85},{key:'cl'+k,map:'diffuseColor.rgb*=.86+.2*ns(wP.xy*60.);',glow:'totalEmissiveRadiance+=diffuseColor.rgb*sc*.06;'});const tail=sheet(9,8,two(.54,.19,.014,1)),scarf=sheet(3,15,two(.012,.20,.20,2));
const PT={};const T1=V3(),T2=V3(),A=V3(),B=V3(),C=V3(),D=V3(),E=V3(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),M4=new THREE.Matrix4();let ctime=0;
function cloth(p,dt){ctime+=dt;const h=Math.min(dt,.03),run=(o,name,anchor,seg,wd,grav,drag)=>{const w=o.w,n=o.h;let q=PT[name];if(!q||hypot(q[0].x-p.x,q[0].y-p.y,q[0].z-p.z)>6)q=PT[name]=Array.from({length:w*n},()=>({x:0,y:0,z:0,ox:NaN}));
  for(let i=0;i<w;i++){const a=anchor(i/(w-1)*2-1);for(let j=0;j<n;j++){const e=q[j*w+i];if(Number.isNaN(e.ox)){e.x=e.ox=a.x;e.y=e.oy=a.y-j*seg*.9;e.z=e.oz=a.z+j*seg*.2}}const e=q[i];e.ox=e.x;e.oy=e.y;e.oz=e.z;e.x=a.x;e.y=a.y;e.z=a.z}
  if(h>0){for(let j=1;j<n;j++)for(let i=0;i<w;i++){const e=q[j*w+i],vx=(e.x-e.ox)/h,vy=(e.y-e.oy)/h,vz=(e.z-e.oz)/h;e.ox=e.x;e.oy=e.y;e.oz=e.z;const k=Math.exp(-drag*h),fl=1.4+hypot(p.vx,p.vy,p.vz)*.55,s=ctime*13+j*.75+i*.5;e.x+=(vx*k+sin(s)*fl*h*6)*h;e.y+=(vy*k-grav*h+sin(s*1.27+i)*fl*h*5)*h;e.z+=(vz*k+cos(s*.9)*fl*h*5)*h}
    const link=(a,b,d,fix)=>{const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,L=hypot(dx,dy,dz)||1e-6,s=(L-d)/L;if(fix){b.x-=dx*s;b.y-=dy*s;b.z-=dz*s}else{b.x-=dx*s*.5;b.y-=dy*s*.5;b.z-=dz*s*.5;a.x+=dx*s*.5;a.y+=dy*s*.5;a.z+=dz*s*.5}};
    A.setFromMatrixPosition(O.hips.matrixWorld);const lk=[O.Lk,O.Rk].map(k=>V3().setFromMatrixPosition(k.matrixWorld)),lh=[O.Ll,O.Rl].map(k=>V3().setFromMatrixPosition(k.matrixWorld));
    for(let k=0;k<4;k++){for(let j=1;j<n;j++)for(let i=0;i<w;i++){link(q[(j-1)*w+i],q[j*w+i],seg,j===1);if(i)link(q[j*w+i-1],q[j*w+i],wd*(1+j*.09))}
      if(name==='tail')for(let j=1;j<n;j++)for(let i=0;i<w;i++){const e=q[j*w+i];for(let s=0;s<2;s++){T1.copy(lk[s]).sub(lh[s]);const L=T1.length();T2.set(e.x,e.y,e.z).sub(lh[s]);const u=clamp(T2.dot(T1)/(L*L),0,1.1);T2.addScaledVector(T1,-u);const d=T2.length();if(d<.095&&d>0){const m=(.095-d)/d;e.x+=T2.x*m;e.y+=T2.y*m;e.z+=T2.z*m}}if(p.on==='ground'&&e.y<p.y+.03)e.y=p.y+.03}}}
  const a=o.geometry.attributes.position;for(let i=0;i<w*n;i++)a.setXYZ(i,q[i].x,q[i].y,q[i].z);a.needsUpdate=true;o.geometry.computeVertexNormals()};
  const t=V3();run(tail,'tail',u=>{const a=u*1.95;return t.set(sin(a)*.198,-.165,.0+cos(a)*.168).applyMatrix4(O.hips.matrixWorld)},.062,.052,8,2.4);run(scarf,'scarf',u=>t.set(-.02+u*.02,.235+u*.05,.095).applyMatrix4(O.chest.matrixWorld),.078,.055,4,2.1)}
/* ---------- poses: spine lean, side, head, twist | left arm: lift, splay, elbow | right arm | left leg: lift, splay, knee | right leg | feet ---------- */
const PO={ //  lean side head twist   L arm            R arm            L leg           R leg          feet
  idle: [.03,.0,.04,.10,  .05,.10,.28,   -.02,.10,.22,   .05,.05,.08,   -.04,.05,.10,  .0],
  run:  [.24,0,-.10,0,    0,.12,1.45,    0,.12,1.45,     0,.03,.3,      0,.03,.3,      .2],
  down: [-.16,.10,.30,.25, -.75,.70,.35,  2.95,.06,.06,  -.55,.08,.95,  -.10,.05,.45,   .8],
  low:  [.22,.05,.05,.10,  .55,.55,.75,   2.95,.06,.08,   .95,.10,1.55,  .55,.06,1.25,  .5],
  up:   [-.24,.12,.30,.35, -1.05,.85,.30, 2.95,.06,.08,  1.55,.10,.75,   .85,.06,1.35,  .7],
  fall: [.16,0,.12,0,     .55,1.45,.55,   .35,1.55,.50,   .85,.28,1.25, -.20,.18,.80,   .6],
  rise: [-.34,0,.34,.30,  2.3,.75,.25,   -.85,.80,.25,   -.55,.10,.95,   .55,.08,1.05,  .8],
  float:[-.10,.05,.15,-.2, 1.15,1.05,.45, -.35,1.25,.40,  .95,.20,1.45,   .10,.14,.55,  .7],
  dive: [.02,0,.55,0,     -.22,.22,.05,  -.22,.22,.05,   -.05,.03,.04,  -.12,.03,.12,   .9],
  tuck: [.85,0,.55,0,     1.05,.10,1.70, 1.05,.10,1.70,  2.10,.14,2.30, 2.00,.14,2.40,  .4],
  zip:  [.05,0,.50,0,     2.85,.10,.06,  2.85,.10,.06,   -.25,.05,.35,   .55,.06,1.30,  .9],
  perch:[.62,.0,-.48,.12,  .72,.12,.10,  .30,.42,.85,    1.98,.42,2.28, 2.05,.40,2.36, -.15],
  slam: [.80,.0,-.55,.25,  .62,.20,.10,  -1.25,.75,.25,   2.0,.30,2.25,  .45,.55,1.95,  .3],
  cling:[-.10,0,-.30,0,   2.15,.65,.95,  1.75,.75,1.15,  1.35,.75,1.85,  .75,.55,1.35,  .5],
  roll: [.95,0,.80,0,     1.35,.10,1.75, 1.35,.10,1.75,  2.15,.14,2.35, 2.15,.14,2.35,  .4]};
const NP=17,X=new Float32Array(NP),HV=new Float32Array(NP),T=new Float32Array(NP);let ph=0,mir=false,lineK=0,hq=new THREE.Quaternion(),off=V3(),wall=0,idle=0;
const set=(a,b,t=0)=>{const x=PO[a],y=PO[b||a];for(let i=0;i<NP;i++)T[i]=lerp(x[i],y[i],t)},mixin=(a,k)=>{const x=PO[a];for(let i=0;i<NP;i++)T[i]=lerp(T[i],x[i],k)};
function pose(S,dt){
  const p=S.p,l=p.line,v=hypot(p.vx,p.vz),VV=hypot(v,p.vy),f=C.set(p.vx,0,p.vz),u=D.set(0,1,0);let rate=9,oy=0,can=true;if(v<1.2)f.set(-sin(p.face===undefined||!p.perch?p.yaw:p.face),0,-cos(p.face===undefined||!p.perch?p.yaw:p.face));f.normalize();off.set(0,0,0);idle=p.on==='ground'&&v<1?idle+dt:0;
  if(l){u.set(l.x-p.x,l.y-p.y-1.2,l.z-p.z).normalize();u.y+=.32;u.normalize();const s=((p.x-l.ax)*l.fx+(p.z-l.az)*l.fz)/l.L;if(s<0)set('down','low',clamp(1+s*1.9,0,1));else set('low','up',clamp(s*2.1,0,1));mir=p.side>0;f.set(p.vx,p.vy*.4,p.vz);rate=11}
  else if(p.slam>0){set('slam');mir=false;const k=clamp(p.slam/.62,0,1);if(k<.3)mixin('idle',1-k/.3);oy=-.47*Math.min(1,k/.3);rate=20}
  else if(p.on==='ground'&&p.roll>0){set('roll');oy=-.42;mir=false}
  else if(p.on==='ground'&&p.perch){set('perch');T[0]+=sin(time*1.6)*.02;T[2]+=sin(time*.7)*.05;T[3]+=sin(time*.43)*.15;oy=-.50;mir=false;rate=16}
  else if(p.on==='ground'){mir=false;const r=clamp(v/6,0,1),k=clamp((v-5)/13,0,1);ph+=dt*(v<.5?0:4.6+v*.62);set('idle','run',r);const s=sin(ph),c=cos(ph),a=r*(.62+.50*k);T[10]+=.10*r+s*a;T[12]+=r*Math.max(0,-c)*(1.0+.7*k);T[13]+=.10*r-s*a;T[15]+=r*Math.max(0,c)*(1.0+.7*k);T[4]-=s*a*.95;T[7]+=s*a*.95;T[0]+=k*.22;T[3]=s*.16*r;if(r<.2){T[0]+=sin(time*1.7)*.015;T[3]+=sin(time*.5)*.12}oy=Math.abs(s)*.06*r-.03*r;rate=14}
  else if(p.on==='wall'&&p.wall){mir=false;const W=p.wall,tx=-W.nz,tz=W.nx,vt=p.vx*tx+p.vz*tz,sp=hypot(vt,p.vy),side=Math.abs(vt)>Math.abs(p.vy)*1.15&&Math.abs(vt)>5;ph+=dt*(sp<.5?0:4.5+sp*.62);const s=sin(ph),c=cos(ph);
    if(sp<2){set('cling');u.set(W.nx*.25,1,W.nz*.25).normalize();f.set(-W.nx,0,-W.nz);off.set(W.nx*.10,0,W.nz*.10)}
    else{set('run');T[10]=.35+s*1.05;T[12]=.35+Math.max(0,-c)*1.55;T[13]=.35-s*1.05;T[15]=.35+Math.max(0,c)*1.55;T[4]=-s*1.05;T[7]=s*1.05;if(side){u.set(W.nx*.80,.75,W.nz*.80).normalize();f.set(p.vx,p.vy,p.vz);T[1]=-.15*Math.sign(vt)}else{u.set(W.nx,.18,W.nz).normalize();f.set(p.vx*.5,Math.sign(p.vy||1)*Math.max(4,Math.abs(p.vy)),p.vz*.5);T[4]+=1.0;T[7]+=1.0}off.set(W.nx*.34,side?0:-.2,W.nz*.34)}rate=16}
  else if(p.zip){set('zip');u.set(p.vx/VV,p.vy/VV+.35,p.vz/VV).normalize();f.set(p.vx,p.vy-VV*.8,p.vz);rate=16}
  else if(p.vault>0){set('tuck');T[0]=.45;mir=false}
  else if(p.dashT>0){set('dive');T[4]=T[7]=2.8;u.set(p.vx/VV,p.vy/VV+.2,p.vz/VV).normalize();f.set(0,-1,0)}
  else if(p.dive&&p.vy<-8){set('dive');T[1]=p.lean*.2;u.set(p.vx/VV,p.vy/VV,p.vz/VV);f.set(-p.vx*.2,-1,-p.vz*.2).normalize();if(Math.abs(u.dot(f))>.94)f.set(p.vx,0,p.vz).normalize();rate=7}
  else{const t=p.vy/13;if(t>0)set('float','rise',clamp(t,0,1));else set('float','fall',clamp(-t*1.1,0,1));const w=sin(time*3.1)*.12;T[5]+=w;T[8]-=w;T[10]+=sin(time*4.2)*.16;T[13]-=sin(time*4.2)*.16;u.set(p.vx/75,1,p.vz/75).normalize()}
  if(p.flip){const e=clamp(p.flip.t/.5,0,1);mixin('tuck',sin(e*PI))}
  if(mir&&!p.on.startsWith('g')){for(const i of[4,5,6,10,11,12]){const a=T[i];T[i]=T[i+3];T[i+3]=a}T[1]*=-1;T[3]*=-1}
  const st=p.on==='air'?190:380,dm=p.on==='air'?20:32,hh=Math.min(dt,.03);if(hh>0)for(let i=0;i<NP;i++){HV[i]+=((T[i]-X[i])*st-HV[i]*dm)*hh;X[i]+=HV[i]*hh}
  f.addScaledVector(u,-f.dot(u));if(f.lengthSq()<1e-4)f.set(-sin(p.yaw),0,-cos(p.yaw));f.normalize();E.crossVectors(f,u).normalize();M4.makeBasis(E,u,A.copy(f).negate());Q.setFromRotationMatrix(M4);if(p.on==='air'){Q2.setFromAxisAngle(A.set(0,0,1),-p.lean*.35);Q.multiply(Q2)}hq.slerp(Q,1-Math.exp(-rate*dt));root.quaternion.copy(hq);
  H.oy=lerp(H.oy||0,oy,1-Math.exp(-22*dt));H.off.lerp(off,1-Math.exp(-14*dt));root.position.set(p.x,p.y+.955+H.oy,p.z).add(H.off);
  O.hips.rotation.set(0,0,0);if(p.flip){const e=clamp(p.flip.t/.5,0,1),a=e*e*(3-2*e)*PI*2,k=p.flip.n%4;if(k===2)O.hips.rotation.set(-.4*sin(e*PI),a,0);else if(k===3)O.hips.rotation.set(-a,a,0);else O.hips.rotation.x=(k===1?1:-1)*a}if(p.on==='ground'&&p.roll>0)O.hips.rotation.x=-(1-p.roll/.5)*PI*2;
  O.spine.rotation.set(-X[0]*.5,X[3]*.4,X[1]*.5);O.chest.rotation.set(-X[0]*.5,X[3]*.6,X[1]*.5);O.head.rotation.set(X[2],-X[3]*.7,-X[1]*.8);
  const arm=(a,e,i,s)=>{O[a].rotation.set(X[i],0,s*(X[i+1]-.12),'ZXY');O[e].rotation.set(X[i+2],0,0)},leg=(a,k,q,i,s)=>{O[a].rotation.set(X[i],0,s*X[i+1]);O[k].rotation.set(-X[i+2],0,0);O[q].rotation.set(-X[16]*.7+(p.on==='ground'&&!p.perch?0:0),0,0)};arm('La','Le',4,-1);arm('Ra','Re',7,1);leg('Ll','Lk','Lf',10,-1);leg('Rl','Rk','Rf',13,1);root.updateMatrixWorld(true);
  lineK=l||p.zip?Math.min(1,lineK+dt*9):0;const tg=l||p.zip;if(tg){const hand=(k,ek,K)=>{A.setFromMatrixPosition(O[k].matrixWorld);B.set(tg.x,tg.y,tg.z).sub(A).normalize();O.chest.getWorldQuaternion(Q).invert();B.applyQuaternion(Q);Q2.setFromUnitVectors(E.set(k==='La'?-.17:.17,-.985,0).normalize(),B);O[k].quaternion.slerp(Q2,K);O[ek].rotation.x*=1-K*.85};hand(mir?'La':'Ra',mir?'Le':'Re',lineK);if(p.zip)hand(mir?'Ra':'La',mir?'Re':'Le',lineK);root.updateMatrixWorld(true)}
  cloth(p,dt)}
let time=0;const H={root,body,O,off:V3(),get mir(){return mir},lamp,tail,scarf,pose(S,dt){time+=dt;pose(S,dt)},reset(){for(const k in PT)delete PT[k]},show(v){root.visible=tail.visible=scarf.visible=v},hand:(k,t)=>t.setFromMatrixPosition(O[k?'Lh':'Rh'].matrixWorld)};return H};
