/* Long Shadow: the pictures. */
const VIEW=(()=>{
const {clamp,lerp,H,KINDS}=SIM,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let R3,scene,cam,comp,bloom,fin,rt,tx={},glb={},sun,hemi,land,sky,env,mats=[],giants=new Map(),foes=new Map(),rocks=new Map(),flasks=new Map(),booms=[],rings=[],pts,pd,bolts,rider,body,wing,rope,scarf,trail,time=0,tier=0,shake=0,hurtK=0,fov=0,head=0,tilt=0,bank=0,gk=0,flash=0,dead=[];
const V3=()=>new THREE.Vector3(),A=V3(),B=V3(),C=V3(),D=V3(),Q=new THREE.Quaternion(),M4=new THREE.Matrix4(),UP=new THREE.Vector3(0,1,0);
const rnd=(k=1)=>(Math.random()-.5)*2*k,NB=12;
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t};
const col=(r,g,b)=>new THREE.Color(r,g,b);
const U={t:{value:0},sd:{value:V3()},sc:{value:col(1,1,1)},am:{value:col(.2,.2,.3)},fa:{value:col(1,.6,.3)},fb:{value:col(1,.8,.5)},zen:{value:col(.1,.2,.4)},storm:{value:0},night:{value:0},pp:{value:V3()},bc:{value:Array.from({length:NB},()=>new THREE.Vector4())},bh:{value:Array.from({length:NB},()=>new THREE.Vector4())}};
/* shared between everything that is lit: how the dunes shade each other, and the haze */
const LIB=`uniform float t,storm,night;uniform vec3 sd,sc,am,fa,fb,zen,pp;${SIM.GLSL}
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
#ifndef STEPS
#define STEPS 24
#endif
float dune(vec3 p){float s=1.,k=2.5;for(int i=0;i<STEPS;i++){vec3 q=p+sd*k;if(q.y>42.||k>420.)break;float h=q.y-H(q.xz);s=min(s,h*16./k+.35);if(s<=0.)return 0.;k+=clamp(h*.85,1.5,36.);}return smoothstep(0.,1.,s);}
vec3 haze(vec3 c,vec3 w){vec3 v=w-cameraPosition;float d=length(v);v/=max(d,.01);float f=1.-exp(-pow(d/mix(1050.,900.,night),1.5));f=max(f,(1.-exp(-d/62.))*storm);f=max(f,smoothstep(1500.,2300.,d));vec2 h=normalize(sd.xz+1e-4);float g=pow(max(dot(normalize(v.xz+1e-4),h),0.),5.)*(1.-storm*.7);vec3 k=mix(fa,fb,g);k=mix(k,vec3(.44,.21,.085)*mix(1.,.10,night)*(.8+.4*ns(v.xy*7.+t*.9)),storm);return mix(c,k,f);}`;
const pre=(s,o={})=>{for(const k in U)s.uniforms[k]=U[k];Object.assign(s.uniforms,o)};
function wrap(m,o={}){ // makes an ordinary material belong in this desert
  const old=m.onBeforeCompile;m.onBeforeCompile=s=>{pre(s,o.uniforms);const st=`#define STEPS 9\n`;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+st+LIB+'\nvarying vec3 wP;varying float wS;'+(o.vhead||'')).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(o.vert||'')).replace('#include <project_vertex>',`#include <project_vertex>
      {vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      wP=(modelMatrix*q).xyz;wS=dune(wP+vec3(0.,.4,0.));}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+LIB+'\nvarying vec3 wP;varying float wS;'+(o.fhead||'')).replace('#include <map_fragment>','#include <map_fragment>\n'+(o.map||'')).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(o.glow||'')).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse*=wS;reflectedLight.directSpecular*=wS;').replace('#include <fog_fragment>','gl_FragColor.rgb=haze(gl_FragColor.rgb,wP);')};
  m.customProgramCacheKey=()=>'ls'+(o.key||'');mats.push(m);m.ek=o.env||1;return m}
function init(canvas,assets){
  tx=assets.tx;glb=assets.glb;
  R3=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});R3.setPixelRatio(Math.min(devicePixelRatio||1,1.5));R3.shadowMap.enabled=true;R3.shadowMap.type=THREE.PCFSoftShadowMap;R3.info.autoReset=false;
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(68,1,.12,5200);cam.rotation.order='YXZ';scene.add(cam);
  for(const k in tx){tx[k].encoding=THREE.sRGBEncoding;tx[k].anisotropy=8;tx[k].wrapS=tx[k].wrapT=THREE.RepeatWrapping}
  tx.dot=cv(64,64,g=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.25,'#ffffffb0');q.addColorStop(1,'#fff0');g.fillStyle=q;g.fillRect(0,0,64,64)});
  tx.smoke=cv(256,256,g=>{for(let i=0;i<70;i++){const a=Math.random()*6.3,d=Math.random()**.6*74,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d*.85,r=20+Math.random()*42,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(255,255,255,${.05+Math.random()*.08})`);q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,256,256)}});
  tx.ring=cv(128,128,g=>{const q=g.createRadialGradient(64,64,34,64,64,63);q.addColorStop(0,'#fff0');q.addColorStop(.75,'#fff');q.addColorStop(1,'#fff0');g.fillStyle=q;g.fillRect(0,0,128,128)});
  {const e=cv(512,256,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#2c4c74');s.addColorStop(.35,'#7f95a8');s.addColorStop(.49,'#f4c58c');s.addColorStop(.52,'#b5672c');s.addColorStop(1,'#6a3513');g.fillStyle=s;g.fillRect(0,0,w,h);const q=g.createRadialGradient(380,84,0,380,84,60);q.addColorStop(0,'#fff');q.addColorStop(.2,'#fff3d0');q.addColorStop(1,'#ffd49000');g.fillStyle=q;g.fillRect(0,0,w,h)});e.mapping=THREE.EquirectangularReflectionMapping;const p=new THREE.PMREMGenerator(R3);env=p.fromEquirectangular(e).texture;scene.environment=env;p.dispose()}
  hemi=new THREE.HemisphereLight(0x8fb0ff,0xc07038,.5);scene.add(hemi);
  sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const c=sun.shadow.camera;c.left=c.bottom=-72;c.right=c.top=72;c.near=1;c.far=620;sun.shadow.bias=-.0009;sun.shadow.normalBias=.12;scene.add(sun,sun.target);
  for(let i=0;i<3;i++){const l=new THREE.PointLight(0xffa050,0,90,1.8);l.life=0;l.k=0;scene.add(l);booms.push(l)}
  makeLand();makeSky();makeRider();
  bolts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.13,.13,2.2,6),new THREE.MeshBasicMaterial({color:col(4,.5,.12)}),200);bolts.frustumCulled=false;scene.add(bolts);
  for(let i=0;i<12;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx.ring,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));s.visible=false;s.life=0;scene.add(s);rings.push(s)}
  particles();
  const mk=THREE.WebGLMultisampleRenderTarget&&R3.capabilities.isWebGL2;rt=new (mk?THREE.WebGLMultisampleRenderTarget:THREE.WebGLRenderTarget)(4,4,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});comp=new THREE.EffectComposer(R3,rt);comp.addPass(new THREE.RenderPass(scene,cam));bloom=new THREE.UnrealBloomPass(new THREE.Vector2(256,256),.42,.7,1.1);comp.addPass(bloom);
  fin=new THREE.ShaderPass(new THREE.ShaderMaterial({uniforms:{tDiffuse:{value:null},t:{value:0},heat:{value:0},sunny:{value:0},hurt:{value:0},sp:{value:0},fade:{value:0},cool:{value:0},asp:{value:1.7}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;uniform float t,heat,sunny,hurt,sp,fade,asp,cool;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec2 c=u-.5;float r=dot(c,c);float hz=(.0007+.0052*heat*heat)*sunny;vec2 w=u+vec2(n(u*vec2(26.,44.)-vec2(0.,t*2.6))-.5,n(u*vec2(30.,40.)-vec2(7.,t*3.1))-.5)*hz;float ab=(.0012+sp*.003+hurt*.010)*r*5.;vec3 k=vec3(texture2D(tDiffuse,w+c*ab).r,texture2D(tDiffuse,w).g,texture2D(tDiffuse,w-c*ab).b);
  k=aces(k*.92);k=pow(k,vec3(1./2.2));k=mix(k,k*k*(3.-2.*k),.38);float l=dot(k,vec3(.3,.6,.1));k=mix(vec3(l),k,1.08);k*=1.-r*.62;
  float e=smoothstep(.05,.42,r+heat*.10)*smoothstep(.35,1.,heat);k=mix(k,vec3(1.,.36,.10)+n(u*vec2(9.,6.)-vec2(0.,t*1.4))*vec3(.1,.35,.1),e*.82);k=mix(k,vec3(.82,.05,.04),hurt*smoothstep(.08,.42,r)*.8);k+=vec3(.05,.45,.6)*cool*smoothstep(.10,.42,r)*.55;
  k+=(h(u*vec2(917.,613.)+t)-.5)*.024;gl_FragColor=vec4(mix(k,vec3(1.,.93,.80),fade),1.);}`}));comp.addPass(fin);
  size();addEventListener('resize',size)}
/* ---------- sand ---------- */
function makeLand(){
  const N=300,off=i=>{const v=i/N*2-1,a=Math.abs(v);return Math.sign(v)*(a*180+a**5*2500)},pos=new Float32Array((N+1)*(N+1)*3),ix=new Uint32Array(N*N*6);let k=0;for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){pos[k++]=off(i);pos[k++]=0;pos[k++]=off(j)}k=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;ix[k++]=a;ix[k++]=c;ix[k++]=b;ix[k++]=b;ix[k++]=c;ix[k++]=d}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(new THREE.BufferAttribute(ix,1));
  const m=new THREE.ShaderMaterial({lights:true,uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.lights,{org:{value:V3()}}]),
  vertexShader:`#include <common>
#include <shadowmap_pars_vertex>
uniform vec3 org;varying vec3 wP;${SIM.GLSL}void main(){vec3 p=position+org;p.y=H(p.xz);wP=p;vec4 worldPosition=vec4(p,1.);vec3 transformedNormal=vec3(0.,1.,0.);
#include <shadowmap_vertex>
gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
${LIB}
uniform vec4 bc[${NB}],bh[${NB}];varying vec3 wP;
float boxes(vec3 p){float s=1.;for(int i=0;i<${NB};i++){vec4 c=bc[i],h=bh[i];if(h.x<=0.)continue;vec3 o=p-c.xyz;float q=cos(c.w),e=sin(c.w);vec3 a=vec3(q*o.x-e*o.z,o.y,e*o.x+q*o.z),d=vec3(q*sd.x-e*sd.z,sd.y,e*sd.x+q*sd.z);d+=step(abs(d),vec3(1e-4))*1e-4;vec3 u=(-h.xyz-a)/d,v=(h.xyz-a)/d,n=min(u,v),f=max(u,v);float x=max(max(n.x,n.y),max(n.z,0.)),y=min(f.x,min(f.y,f.z));s=min(s,1.-smoothstep(0.,1.6,y-x));}return s;}
void main(){
  float d=length(wP-cameraPosition);vec2 v=wP.xz;float e=clamp(d*.004,.06,4.);
  vec3 n=normalize(vec3(H(v-vec2(e,0))-H(v+vec2(e,0)),2.*e,H(v-vec2(0,e))-H(v+vec2(0,e))));vec3 g=n;
  // wind ripples, small and large
  float w1=ns(v*.11)*3.+ns(v*.7)*.55,f1=exp(-d/30.),f2=exp(-d/190.);float q=v.y*4.6+v.x*1.1+w1*3.2;float r1=cos(q+.7*cos(q));float q2=v.y*.95+v.x*.34+ns(v*.05)*7.;float r2=cos(q2+.6*cos(q2));float flat_=smoothstep(.72,.97,n.y);
  n=normalize(n+vec3(.24,0.,1.)*(r1*.17*f1*flat_+r2*.075*f2*flat_));
  float gr=(ns(v*9.)-.5)*f1*.10+(ns(v*.31)-.5)*.10+(ns(v*.021)-.5)*.16;
  vec3 al=mix(vec3(.40,.112,.026),vec3(.53,.172,.046),clamp(.5+gr*2.4+wP.y*.012,0.,1.));al*=1.-.10*f1*flat_*(1.-r1);
  float sh=1.;
  #if NUM_DIR_LIGHT_SHADOWS>0
  sh=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
  #endif
  float far_=smoothstep(56.,68.,length(wP-pp));sh=min(mix(sh,1.,far_),mix(1.,boxes(wP),max(far_,float(NUM_DIR_LIGHT_SHADOWS==0))));
  if(sh>.01&&dot(g,sd)>-.02)sh=min(sh,dune(wP+vec3(0.,.12,0.)+g*.1));
  float nl=max(dot(n,sd),0.),gl=max(dot(g,sd),0.);vec3 vd=normalize(cameraPosition-wP);
  float ex=mix(.80,.46,smoothstep(.2,.8,sd.y)*(1.-night));vec3 c=al*sc*ex*(nl*.85+gl*.15)*sh;
  c+=al*am*vec3(1.45,1.55,2.1)*(.55+.45*n.y);c+=al*sc*.055*(1.-n.y)*(.4+.6*sh); // light bounced between the dunes
  float rim=pow(1.-max(dot(vd,n),0.),4.);c+=sc*vec3(1.,.66,.38)*rim*pow(max(dot(-vd,sd),0.),2.)*.34*sh; // glow against the sun
  vec2 sp=floor(v*42.+ns(v*3.)*9.);float sk=hs(sp);c+=sc*step(.9925,sk)*pow(max(dot(reflect(-vd,normalize(n+vec3(hs(sp+3.)-.5,0.,hs(sp+7.)-.5)*.9)),sd),0.),26.)*exp(-d/17.)*2.2*sh;
  for(int i=0;i<NUM_POINT_LIGHTS;i++){vec3 L=pointLights[i].position-(viewMatrix*vec4(wP,1.)).xyz;float l=length(L);c+=al*pointLights[i].color*pow(clamp(1.-l/90.,0.,1.),2.2)*.5;}
  // sand running over the surface
  vec2 wd=vec2(.8,-.6);float st=ns(vec2(dot(v,wd)*.05-t*1.5,dot(v,vec2(.6,.8))*.55))*ns(vec2(dot(v,wd)*.13-t*3.1,dot(v,vec2(.6,.8))*1.3+4.));st=smoothstep(.34,.72,st)*(.16+.5*storm)*smoothstep(4.,18.,d)*(1.-smoothstep(140.,420.,d));c=mix(c,(al*1.25+.015)*(sc*ex*sh*.9+am),st);
  gl_FragColor=vec4(haze(c,wP),1.);}`});
  for(const k in U)m.uniforms[k]=U[k];land=new THREE.Mesh(g,m);land.frustumCulled=false;land.receiveShadow=true;scene.add(land)}
function makeSky(){
  sky=new THREE.Mesh(new THREE.SphereGeometry(4600,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{...U},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;${LIB}
  void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec2 h=normalize(sd.xz+1e-4);float g=pow(max(dot(normalize(n.xz+1e-4),h),0.),5.);vec3 hz=mix(fa,fb,g);vec3 c=mix(hz,zen,1.-exp(-y*3.4));
  // a ringed world hangs over the horizon
  vec3 P=normalize(vec3(-.55,.44,-.71)),X=normalize(cross(P,vec3(0.,1.,0.))),Y=cross(X,P);float R=.155;vec2 q=vec2(dot(n,X),dot(n,Y))/R;float fr=step(0.,dot(n,P)),rr=length(q);vec2 k=mat2(.93,-.37,.37,.93)*q;float ra=length(vec2(k.x,k.y/.24));
  vec3 pn=vec3(q,sqrt(max(0.,1.-rr*rr)));vec3 pl=vec3(dot(sd,X),dot(sd,Y),-dot(sd,P)+.35);float lit=smoothstep(-.08,.75,dot(pn,normalize(pl)));vec3 pc=mix(vec3(.62,.44,.34),vec3(.85,.66,.50),ns(vec2(k.y*5.+ns(k*2.)*.7,3.)))*lit;float disc=fr*smoothstep(1.,.985,rr);
  float band=(.45+.55*ns(vec2(ra*17.,1.)))*smoothstep(1.32,1.38,ra)*smoothstep(2.15,2.05,ra)*(1.-.7*smoothstep(1.70,1.72,ra)*smoothstep(1.79,1.77,ra));float rs=fr*band*((k.y<0.)?1.:1.-disc);
  float vis=mix(.30,.95,night)*(1.-storm);c=mix(c,c*(1.-.35*night)+pc*mix(.62,.42,night),disc*vis);c+=vec3(.85,.68,.52)*rs*vis*mix(.42,.30,night);
  // stars
  vec3 s=floor(n*210.);float z=fract(sin(dot(s,vec3(12.9898,78.233,37.719)))*43758.5453);float st=step(.9965,z)*(1.-disc)*smoothstep(.02,.25,n.y);c+=vec3(.8,.9,1.2)*st*night*(.5+1.6*fract(z*917.))*(.7+.3*sin(t*3.+z*900.));
  // thin high cloud
  vec2 cu=n.xz/(y+.09);float cl=ns(cu*vec2(.55,1.7)+t*.006)*.6+ns(cu*vec2(1.6,4.6)-t*.008)*.4;c=mix(c,mix(fb,vec3(1.,.9,.8)*length(sc)*.24,.5),smoothstep(.52,.86,cl)*.34*(1.-night)*smoothstep(.02,.2,y)*(1.-disc*.6));
  // far mountains
  float az=atan(n.x,-n.z);float mt=.018+.040*ns(vec2(az*4.,1.))+.018*ns(vec2(az*15.,5.))+.004*ns(vec2(az*60.,2.));float mm=smoothstep(mt+.0025,mt-.0025,n.y);c=mix(c,mix(hz,zen*.55+am*.25,.42),mm*.85);
  float ds=dot(n,sd);c+=sc*(pow(max(ds,0.),340.)*1.1+pow(max(ds,0.),26.)*.10)*(1.-storm*.85)*(1.-mm);c+=sc*smoothstep(.99955,.99975,ds)*mix(26.,3.,night)*(1.-storm)*(1.-mm);
  c=mix(c,vec3(.44,.21,.085)*mix(1.,.10,night)*(.75+.5*ns(vec2(az*6.+t*.5,n.y*9.))),storm*(1.-.35*smoothstep(.1,.9,n.y)));gl_FragColor=vec4(c,1.);}`}));sky.frustumCulled=false;sky.renderOrder=-1;scene.add(sky)}
/* ---------- the rider ---------- */
function makeRider(){
  rider=new THREE.Group();body=new THREE.Group();rider.add(body);scene.add(rider);
  const fit=(o,a,s,y)=>{const h=new THREE.Group();h.rotation.y=a;h.scale.setScalar(s);h.position.y=y;h.add(o);const g=new THREE.Group();g.add(h);return g};
  if(glb.rider){glb.rider.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;wrap(o.material,{key:'r',env:.9,glow:'{float b=diffuseColor.b-diffuseColor.r;totalEmissiveRadiance+=vec3(.1,1.5,1.7)*smoothstep(.22,.42,b)*smoothstep(.45,.7,diffuseColor.g);}'})}});body.add(fit(glb.rider,.862,1.95,.98))}
  if(glb.skiff){glb.skiff.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;wrap(o.material,{key:'s',env:.9,glow:'{float b=diffuseColor.r-max(diffuseColor.g,diffuseColor.b)*1.7;totalEmissiveRadiance+=vec3(3.2,.18,.08)*smoothstep(.12,.4,b);}'})}});glb.skiff=fit(glb.skiff,2.26,3.6,0)}
  const cloth=(r,g,b)=>new THREE.MeshStandardMaterial({color:col(r,g,b),roughness:.9,side:THREE.DoubleSide});
  {const n=15,g=new THREE.BufferGeometry(),ix=[];g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*6),3));for(let i=0;i<n-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+2,a+1,a+3)}g.setIndex(ix);scarf=new THREE.Mesh(g,wrap(cloth(.012,.026,.095),{key:'c'}));scarf.frustumCulled=false;scarf.castShadow=true;scarf.n=n;scarf.p=null;scene.add(scarf)}
  {const g=new THREE.BufferGeometry(),v=[0,1.9,-.5, -2.3,2.5,.35, -1.2,2.28,1.15, 0,2.12,.75, 1.2,2.28,1.15, 2.3,2.5,.35];g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex([0,1,2,0,2,3,0,3,4,0,4,5]);g.computeVertexNormals();wing=new THREE.Mesh(g,wrap(cloth(.42,.04,.03),{key:'c'}));wing.castShadow=true;body.add(wing)}
  rope=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,1,6,1,true),new THREE.MeshBasicMaterial({color:col(.5,2.8,2.6)}));rope.visible=false;rope.frustumCulled=false;scene.add(rope);
  {const n=260,g=new THREE.BufferGeometry(),ix=[];g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*6),3));g.setAttribute('a',new THREE.BufferAttribute(new Float32Array(n*2),1));for(let i=0;i<n-1;i++){const a=i*2;ix.push(a,a+2,a+1,a+2,a+3,a+1)}g.setIndex(ix);trail=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,side:THREE.DoubleSide,vertexShader:'attribute float a;varying float k;void main(){k=a;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying float k;void main(){gl_FragColor=vec4(.10,.035,.012,k*.42);}'}));trail.frustumCulled=false;trail.n=n;trail.q=[];scene.add(trail)}
}
/* ---------- giants ---------- */
const merge=(list)=>{const P=[],N=[],T=[];for(const g0 of list){const g=g0.index?g0.toNonIndexed():g0;P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);T.push(...g.attributes.uv.array)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));return g};
function block(x,y,z,w,h,d,tp=0,sc=15,bev=.35){ // a slab with cut edges and evenly sized plates
  const b=Math.min(bev,w*.3,h*.3,d*.3),pts=[],F=(a)=>pts.push(a),t=1-tp,top=h,bot=-h;
  const ring=(yy,k,ins)=>[[-w*k+ins+b,yy,-d*k+ins],[w*k-ins-b,yy,-d*k+ins],[w*k-ins,yy,-d*k+ins+b],[w*k-ins,yy,d*k-ins-b],[w*k-ins-b,yy,d*k-ins],[-w*k+ins+b,yy,d*k-ins],[-w*k+ins,yy,d*k-ins-b],[-w*k+ins,yy,-d*k+ins+b]];
  const L=[ring(bot,1,b),ring(bot+b,1,0),ring(top-b,t,0),ring(top,t,b)],P=[],N=[],T=[];const tri=(a,b,c)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;for(const p of[a,b,c]){P.push(p[0]+x,p[1]+y,p[2]+z);N.push(n[0]/l,n[1]/l,n[2]/l);const ax=Math.abs(n[0]),ay=Math.abs(n[1]),az=Math.abs(n[2]);if(ay>=ax&&ay>=az)T.push((p[0]+x)/sc,(p[2]+z)/sc);else if(ax>az)T.push((p[2]+z)/sc,(p[1]+y)/sc);else T.push((p[0]+x)/sc,(p[1]+y)/sc)}};
  for(let r=0;r<3;r++)for(let i=0;i<8;i++){const j=(i+1)%8;tri(L[r][i],L[r+1][i],L[r+1][j]);tri(L[r][i],L[r+1][j],L[r][j])}for(let i=1;i<7;i++){tri(L[3][0],L[3][i+1],L[3][i]);tri(L[0][0],L[0][i],L[0][i+1])}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));return g}
const HULL={};let mPlate,mMetal,mLamp,mCloth,mCell,mCage,LEG;
function kit(){
  const dust='{float d=smoothstep(.35,.95,normalize(cross(dFdx(wP),dFdy(wP))).y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.27,.11),d*(.25+.35*ns(wP.xz*.35)));}';
  mPlate=wrap(new THREE.MeshStandardMaterial({map:tx.plate,bumpMap:tx.plate,bumpScale:.12,roughness:.78,metalness:.05,color:col(.86,.80,.70)}),{key:'p',map:dust});
  mMetal=wrap(new THREE.MeshStandardMaterial({map:tx.metal,bumpMap:tx.metal,bumpScale:.12,roughness:.55,metalness:.45,color:col(1.15,1.05,1)}),{key:'m',map:dust});
  mLamp=new THREE.MeshBasicMaterial({color:col(3.2,1.5,.45)});mCell=new THREE.MeshBasicMaterial({color:col(.4,4,3.2)});mCage=wrap(new THREE.MeshStandardMaterial({color:col(.08,.06,.05),roughness:.4,metalness:.8}),{key:'g'});
  mCloth=wrap(new THREE.MeshStandardMaterial({color:col(.27,.022,.016),roughness:.95,side:THREE.DoubleSide}),{key:'b',vert:'{float k=1.-uv.y;transformed.x+=sin(t*2.1+position.z*.7+k*3.)*k*.55;transformed.z+=sin(t*1.7+position.z*.4+k*2.)*k*.5+k*.8;}',map:'{float k=ns(vec2(wP.z*1.7,2.));diffuseColor.rgb*=.75+.5*ns(wP.zy*2.);}'});
  const cyl=(r1,r2,h,n=10)=>new THREE.CylinderGeometry(r1,r2,h,n);const uv=g=>{const a=g.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)/11,a.getY(i)*1.5);return g};LEG={up:uv(merge([block(0,.5,0,1.25,.5,1.7,.25,1)])),lo:uv(merge([block(0,.5,0,.95,.5,1.3,-.35,1)])),knee:new THREE.CylinderGeometry(2.1,2.1,3.4,14).rotateZ(Math.PI/2),hip:new THREE.SphereGeometry(2.3,20,14),foot:merge([block(0,.6,0,3.1,.6,3.6,.35,9),block(0,1.8,0,1.5,.9,1.7,.3,9)]),ram:cyl(.36,.36,1,8).translate(0,.5,0)}}
function hull(kind){
  if(HULL[kind])return HULL[kind];const K=KINDS[kind],a=[],b=[],l=[],c=[];let s=kind.length*77;const R=()=>{s=(s*16807+11)%2147483647;return s/2147483647};
  for(const [x,y,z,w,h,d,m,t] of K.blocks){(m?b:a).push(block(x,y,z,w,h,d,t,m?13:15));
    if(!m&&w*d>60){ // rails, vents and odd boxes along the edges
      const top=y+h,W=w*(1-t),D=d*(1-t);for(const q of[-1,1]){for(let i=-D+1.5;i<D-2;i+=3+R()*4){if(R()<.68)b.push(block(x+q*(W-.55),top+.28,z+i+1,.35,.3,1.1+R()*.8,.1,9,.1))}for(let i=-d+3;i<d-3;i+=5+R()*6){b.push(block(x+q*(w-.05),y-h*.2,z+i,.45,h*.5,.9+R(),0,9,.12));if(R()<.7)l.push(new THREE.BoxGeometry(.2,.35,1.1).translate(x+q*(w+.12)*(1-t*.5),y+h*.35,z+i+2.4))}}
      for(let i=0;i<w*d*.022;i++){const px=(R()-.5)*W*1.5,pz=(R()-.5)*D*1.7;b.push(block(x+px,top+.06,z+pz,.5+R()*1.1,.10,.5+R()*1.2,.1,8,.05))}}
    if(!m&&w<9&&h>1.8){for(const q of[-1,1])for(let i=-1;i<=1;i++){l.push(new THREE.BoxGeometry(w*.34,.42,.2).translate(x+i*w*.55*(1-t),y+h*.35,z+q*(d*(1-t*.62)+.02)))}b.push(new THREE.CylinderGeometry(.07,.16,7,6).translate(x+w*.4,y+h+3.4,z+d*.3));l.push(new THREE.SphereGeometry(.24,8,6).translate(x+w*.4,y+h+7,z+d*.3))}}
  const big=K.blocks.find(q=>q[6]===0);for(const q of K.blocks)if(q[6]===0&&q[3]*q[5]>200)for(const sd of[-1,1])for(let z=q[2]-q[5]+3;z<q[2]+q[5]-6;z+=7+R()*5){const L=3+R()*2.5,g=new THREE.PlaneGeometry(L,5+R()*4,6,6),pa=g.attributes.position;for(let i=0;i<pa.count;i++){const lo=.5-pa.getY(i)/g.parameters.height;pa.setY(i,pa.getY(i)-lo*lo*(Math.sin(i*7.3+z)*1.1)*(lo>.8?1.4:.3))}g.rotateY(Math.PI/2);g.translate(q[0]+sd*(q[3]+.3),q[1]-q[4]-1.4,z+L/2);c.push(g)}
  const o=new THREE.Group();for(const [g,m] of[[a,mPlate],[b,mMetal],[l,mLamp],[c,mCloth]])if(g.length){const e=new THREE.Mesh(merge(g),m);e.castShadow=m!==mLamp;e.receiveShadow=true;o.add(e)}return HULL[kind]=o}
function makeGiant(g){
  if(!mPlate)kit();const o=new THREE.Group(),K=KINDS[g.kind],h=hull(g.kind).clone();o.add(h);o.hull=h;o.legs=K.legsAt.map(l=>{const q={l};for(const k of['up','lo','knee','hip','foot','ram']){const m=new THREE.Mesh(LEG[k],k==='foot'?mPlate:mMetal);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;o.add(m);q[k]=m}return q});scene.add(o);return o}
function drawGiant(S,g,o){
  o.hull.position.set(g.x,g.y,g.z);const K=KINDS[g.kind],reach=Math.hypot(K.clear+5,11+K.stride/2),L=reach*.60;o.hull.rotation.z=g.state==='walk'?Math.sin(g.t*.8)*.006:Math.min(.05,g.dead*.02);
  for(const q of o.legs){const l=q.l,f=g.state==='walk'?(q.last=S.foot(g,l)):q.last||S.foot(g,l);A.set(g.x+l.x,g.y+l.y,g.z+l.z);B.set(f.x,f.y+1.6,f.z);let d=A.distanceTo(B);if(d>L*1.98){B.sub(A).multiplyScalar(L*1.98/d).add(A);d=L*1.98}C.copy(B).sub(A).normalize();D.set(l.s*1.0,1.05,0);D.addScaledVector(C,-D.dot(C)).normalize();const k=Math.sqrt(Math.max(0,L*L-d*d/4));const kn=q.kn=q.kn||V3();kn.lerpVectors(A,B,.5).addScaledVector(D,k);
    const limb=(m,a,b,over)=>{m.position.copy(a);C.copy(b).sub(a);const n=C.length();m.scale.set(1,n+over,1);Q.setFromUnitVectors(UP,C.normalize());m.quaternion.copy(Q)};limb(q.up,A,kn,.8);limb(q.lo,kn,B,.2);q.knee.position.copy(kn);q.hip.position.copy(A);q.foot.position.set(f.x,f.y-.3,f.z);q.foot.rotation.x=f.up*.35;D.lerpVectors(A,kn,.35);D.y-=1.8;C.lerpVectors(kn,B,.42);limb(q.ram,D,C.clone(),0)}
}
/* ---------- raiders, cells, rocks, water ---------- */
function makeFoe(e){
  const g=new THREE.Group();if(e.k==='skim'&&glb.skiff)g.add(glb.skiff.clone());
  else if(e.k==='cell'){if(!mPlate)kit();const c=new THREE.Mesh(new THREE.IcosahedronGeometry(1.05,2),mCell);g.add(c);g.core=c;for(let i=0;i<4;i++){const o=new THREE.Mesh(new THREE.TorusGeometry(1.42,.12,8,24,Math.PI*.9),mCage);o.rotation.set(0,i*Math.PI/4,1.7);o.castShadow=true;g.add(o)}const b=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.9,1.1,14),mCage);b.position.y=e.belly?1.5:-1.5;if(e.belly)b.rotation.x=Math.PI;g.add(b);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx.dot,color:col(.10,.75,.6),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:.6}));s.scale.setScalar(7);g.add(s)}
  else if(e.k==='gun'){if(!mPlate)kit();const b=new THREE.Mesh(new THREE.CylinderGeometry(1,1.4,.9,14),mCage);b.position.y=e.belly?.6:-.6;g.add(b);const h=g.head=new THREE.Group();const k=new THREE.Mesh(new THREE.BoxGeometry(1.3,.9,1.5),mCage);h.add(k);for(const s of[-1,1]){const o=new THREE.Mesh(new THREE.CylinderGeometry(.12,.15,2.4,8).rotateX(Math.PI/2),mCage);o.position.set(s*.4,.05,-1.5);h.add(o)}const eye=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),new THREE.MeshBasicMaterial({color:col(5,.4,.15)}));eye.position.set(0,.2,-.78);h.add(eye);g.add(h)}
  else{ // a kite: black sailcloth, bone spars and a blade
    const v=new THREE.BufferGeometry();v.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-2.6,-3.6,.5,1.1,-1.3,.1,.7,0,.35,1.4,1.3,.1,.7,3.6,.5,1.1],3));v.setIndex([0,1,2,0,2,3,0,3,4,0,4,5]);v.computeVertexNormals();if(!makeFoe.m)makeFoe.m=[wrap(new THREE.MeshStandardMaterial({color:col(.05,.02,.02),roughness:.9,side:THREE.DoubleSide}),{key:'c'}),wrap(new THREE.MeshStandardMaterial({color:col(.7,.6,.45),roughness:.6}),{key:'g'}),new THREE.MeshBasicMaterial({color:col(4,.25,.1)})];const [a,b,r]=makeFoe.m;g.add(new THREE.Mesh(v,a));for(const s of[-1,1]){const o=new THREE.Mesh(new THREE.CylinderGeometry(.05,.09,5.2,6),b);A.set(0,0,-2.6);B.set(s*3.6,.5,1.1);o.position.lerpVectors(A,B,.5);o.quaternion.setFromUnitVectors(UP,B.sub(A).normalize());g.add(o)}const m=new THREE.Mesh(new THREE.CylinderGeometry(.24,.34,1.5,10).rotateX(1.2),a);m.position.y=-.5;g.add(m);const l=new THREE.Mesh(new THREE.SphereGeometry(.17,8,6),r);l.position.set(0,-.35,-.9);g.add(l)}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(g);return g}
let rockG,rockM;
function makeRock(r){
  if(!rockG){rockG=[0,1,2].map(q=>{const g=new THREE.BoxGeometry(2,1,2,7,22,7).toNonIndexed(),a=g.attributes.position,n=(x,y,z)=>{const s=Math.sin(x*12.9+y*78.2+z*37.7+q*9)*43758.5;return s-Math.floor(s)};for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i)+.5,z=a.getZ(i);const st=Math.floor(y*11+q)/11,e=.80+.20*n(st,q,1)-(y>.8?(y-.8)*.9:0),c=1-.17*Math.abs(x*z),j=1-.10*n(Math.round(x*3.5),Math.round(y*22),Math.round(z*3.5));a.setXYZ(i,x*e*c*j,y+(y>.9?-.05*n(x,1,z):0),z*e*c*j)}g.computeVertexNormals();return g});
    rockM=wrap(new THREE.MeshStandardMaterial({roughness:.95,color:0xffffff}),{key:'k',map:'{float s=ns(vec2(wP.y*.9+ns(wP.xz*.3)*1.4,3.));diffuseColor.rgb=mix(vec3(.30,.105,.045),vec3(.56,.27,.12),s)*(.75+.5*ns(wP.xy*1.3+wP.z));diffuseColor.rgb*=.55+.45*smoothstep(.0,.35,ns(vec2(wP.y*3.1,wP.x*.2+wP.z*.2)));}'})}
  const m=new THREE.Mesh(rockG[Math.floor(r.s)%3],rockM);m.position.set(r.x,r.y-9,r.z);m.rotation.y=r.a;m.scale.set(r.w,r.h+9,r.d);m.castShadow=m.receiveShadow=true;scene.add(m);return m}
function makeFlask(f){
  if(!makeFlask.g)makeFlask.g=[new THREE.CylinderGeometry(.34,.44,.95,12),new THREE.MeshBasicMaterial({color:col(.25,1.5,3.4)}),new THREE.CylinderGeometry(.18,.18,.36,10),new THREE.MeshStandardMaterial({color:col(.5,.3,.12),metalness:.8,roughness:.35})];const [a,b,c,d]=makeFlask.g,g=new THREE.Group();g.add(new THREE.Mesh(a,b));const k=new THREE.Mesh(c,d);k.position.y=.62;g.add(k);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx.dot,color:col(.08,.4,1),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));s.scale.setScalar(5);g.add(s);const beam=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,26,6,1,true).translate(0,13,0),new THREE.MeshBasicMaterial({color:col(.10,.5,1.1),transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}));g.add(beam);scene.add(g);return g}
/* ---------- particles ---------- */
const PN=1100;let pi=0;
function particles(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(PN*3),3));g.setAttribute('c',new THREE.BufferAttribute(new Float32Array(PN*4),4));g.setAttribute('s',new THREE.BufferAttribute(new Float32Array(PN),1));pd=Array.from({length:PN},()=>({l:0}));
  pts=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{d:{value:tx.dot},m:{value:tx.smoke},px:{value:600}},vertexShader:'attribute vec4 c;attribute float s;varying vec4 k;uniform float px;void main(){k=c;vec4 v=modelViewMatrix*vec4(position,1.);if(s>.7)k*=smoothstep(1.,7.,-v.z);gl_PointSize=min(800.,s*px/max(.1,-v.z));gl_Position=s>0.?projectionMatrix*v:vec4(2.,2.,2.,1.);}',fragmentShader:'uniform sampler2D d,m;varying vec4 k;void main(){float a=k.a>0.?texture2D(m,gl_PointCoord).a*2.2:texture2D(d,gl_PointCoord).a;a=min(a,1.);gl_FragColor=vec4(k.rgb*a,k.a*a);}'}));pts.frustumCulled=false;pts.renderOrder=3;scene.add(pts)}
function puff(x,y,z,vx,vy,vz,l,s0,s1,r,g,b,a=0,grav=0,drag=0){const q=pd[pi=(pi+1)%PN];Object.assign(q,{x,y,z,vx,vy,vz,l,m:l,s0,s1,r,g,b,a,grav,drag})}
let lit=1; // how brightly loose sand shines here
const sand=(x,y,z,vx,vy,vz,l,s0,s1,a=.4)=>{const k=lit*lerp(.85,.5,clamp((U.sd.value.y-.2)/.6,0,1)*(1-nk));puff(x,y,z,vx,vy,vz,l,s0,s1,(U.sc.value.r*.30*k+U.am.value.r*.6)*a,(U.sc.value.g*.13*k+U.am.value.g*.36)*a,(U.sc.value.b*.05*k+U.am.value.b*.2)*a,a,1.5,1.4)};
const sparks=(x,y,z,n,c,v=13,s=.13)=>{for(let i=0;i<n;i++)puff(x,y,z,rnd(v),rnd(v)+v*.3,rnd(v),.25+Math.random()*.45,s,.02,...c,0,20)};
function ring(x,y,z,c,s,l){const r=rings.find(r=>r.life<=0)||rings[0];r.visible=true;r.life=r.max=l;r.big=s;r.position.set(x,y,z);r.material.color.setRGB(...c)}
function explode(x,y,z,k=1,c=[2.6,.9,.2]){for(let i=0;i<22*k;i++){const a=rnd(1),b=Math.random()*6.3,q=Math.sqrt(1-a*a),v=(6+Math.random()*13)*Math.sqrt(k),h=.6+Math.random()*.6;puff(x,y,z,Math.cos(b)*q*v,a*v,Math.sin(b)*q*v,.4+Math.random()*.5,1.2*Math.sqrt(k),(3+Math.random()*2.4)*Math.sqrt(k),c[0]*h,c[1]*h,c[2]*h,.5,-2,2.2)}for(let i=0;i<14*k;i++)puff(x+rnd(2*k),y+rnd(1.5*k),z+rnd(2*k),rnd(6*k),rnd(4)+4,rnd(6*k),1.2+Math.random()*1.5,2*k,(6+Math.random()*4)*Math.sqrt(k),.07,.05,.045,.6,-1.2,1.1);sparks(x,y,z,34*k,[c[0]*1.4,c[1]*1.4,c[2]*1.4],22,.16);ring(x,y,z,[c[0]*.6,c[1]*.6,c[2]*.6],14*k,.5);const l=booms.reduce((a,b)=>a.life<b.life?a:b);l.position.set(x,y+1,z);l.color.setRGB(c[0]/2.6,c[1]/2.6+.2,c[2]/2.6+.1);l.life=1;l.k=5*Math.min(2,k)}
function event(S,k,v){
  const p=S.p;if(k==='cell'){explode(v.x,v.y,v.z,1.5,[.4,2.6,2.2]);shake=Math.max(shake,.6)}else if(k==='kill'||k==='pop'){explode(v.x,v.y,v.z,k==='pop'?1.3:.9);shake=Math.max(shake,.4)}
  else if(k==='giant'){for(let i=0;i<5;i++)setTimeout(()=>explode(v.x+rnd(10),v.y+4+rnd(6),v.z+rnd(26),2),i*260);shake=1}
  else if(k==='crash'){const K=KINDS[v.kind].box;for(let i=0;i<90;i++){const a=Math.random()*6.3,x=v.x+Math.cos(a)*K[3]*1.2,z=v.z+Math.sin(a)*K[5];sand(x,H(x,z)+1,z,Math.cos(a)*(9+Math.random()*16),4+Math.random()*9,Math.sin(a)*(9+Math.random()*16),2.4+Math.random()*2.4,5,20+Math.random()*12,.5)}shake=1.2*clamp(1-Math.hypot(v.x-p.x,v.z-p.z)/220,0,1)+shake}
  else if(k==='thud'){const d=Math.hypot(v.x-p.x,v.z-p.z);if(d<200)for(let i=0;i<9;i++){const a=i/9*6.3;sand(v.x+Math.cos(a)*3,v.y+.6,v.z+Math.sin(a)*3,Math.cos(a)*7,2+Math.random()*3,Math.sin(a)*7,1.1+Math.random(),2,7,.42)}shake=Math.max(shake,.34*clamp(1-d/70,0,1))}
  else if(k==='land'){if(v.on==='sand')for(let i=0;i<Math.min(26,v.hard*1.3);i++)sand(p.x+rnd(.6),p.y+.3,p.z+rnd(.6),p.vx*.35+rnd(5),1+Math.random()*4,p.vz*.35+rnd(5),.7+Math.random()*.7,.8,4,.45);if(v.hard>14)shake=Math.max(shake,.3)}
  else if(k==='hurt'){hurtK=Math.min(1,hurtK+.45);shake=Math.max(shake,.35)}else if(k==='clean')ring(p.x,p.y+.5,p.z,[.9,.7,.3],7,.4);else if(k==='water'){sparks(v.x,v.y,v.z,26,[.3,1.6,3.4],8,.2);ring(v.x,v.y,v.z,[.2,.9,1.8],6,.4)}
  else if(k==='dust')for(let i=0;i<3;i++)sand(v.x,H(v.x,v.z)+.3,v.z,rnd(2),3,rnd(2),.6,.6,2.4,.4);else if(k==='bump')shake=.4}
function reset(){for(const m of[giants,foes,rocks,flasks]){for(const g of m.values())scene.remove(g);m.clear()}for(const q of pd)q.l=0;scarf.p=null;trail.q=[];hurtK=shake=0}
/* ---------- light through the day ---------- */
const mix3=(c,a,b,t)=>c.setRGB(lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t));let nk=0;
function light(S,raw){
  nk=lerp(nk,S.night>0?1:0,S.menu?1:1-Math.exp(-1.3*raw));const e=clamp((S.sun.y-.18)/.62,0,1),n=nk,w=S.night>0?1:clamp(Math.min(S.u/.03,(1-S.u)/.03)*.85+.15,0,1),st=S.storm;
  U.sd.value.set(S.sun.x,S.sun.y,S.sun.z);U.night.value=n;U.storm.value=st;U.t.value=time%2000;
  mix3(U.sc.value,[3.5,1.72,.72],[3.7,2.85,1.95],Math.sqrt(e));mix3(D2,[.20,.33,.62],[.20,.33,.62],0);U.sc.value.lerp(D2,n).multiplyScalar(w*(1-st*.93));
  mix3(U.am.value,[.30,.30,.52],[.42,.47,.66],e);mix3(D2,[.035,.055,.13],[0,0,0],0);U.am.value.lerp(D2,n);if(st>0)U.am.value.lerp(D2.setRGB(.42,.24,.12).multiplyScalar(lerp(1,.18,n)),st*.8);
  mix3(U.fa.value,[.74,.34,.22],[.84,.55,.36],e);U.fa.value.lerp(D2.setRGB(.030,.045,.10),n);mix3(U.fb.value,[1.75,.72,.26],[1.25,.86,.52],e);U.fb.value.lerp(D2.setRGB(.05,.075,.15),n);mix3(U.zen.value,[.10,.20,.40],[.055,.22,.46],e);U.zen.value.lerp(D2.setRGB(.006,.011,.035),n);
  sun.color.copy(U.sc.value);const m=Math.max(sun.color.r,sun.color.g,sun.color.b,.001);sun.color.multiplyScalar(1/m);sun.intensity=m*1.02;hemi.color.copy(U.am.value);hemi.groundColor.setRGB(U.sc.value.r*.13+U.am.value.r*.5,U.sc.value.g*.07+U.am.value.g*.4,U.sc.value.b*.03+U.am.value.b*.3);hemi.intensity=1.15;const q=lerp(.62,.07,n)*lerp(1,.55,st);for(const k of mats)k.envMapIntensity=q*(k.ek||1)}
const D2=new THREE.Color();
function draw(S,raw,mode){
  const p=S.p,dt=mode==='pause'?0:raw*(mode==='play'?S.slow:1);time+=dt;S.menu=mode==='menu';light(S,raw);
  // you
  const v=Math.hypot(p.vx,p.vz),play=mode==='play'||mode==='pause';let hd=head;if(p.hook&&p.hook.x!==undefined)hd=Math.atan2(-(p.hook.x-p.x),-(p.hook.z-p.z));else if(p.on&&p.on!=='sand'){const rx=p.vx-p.on.vx,rz=p.vz-p.on.vz;if(Math.hypot(rx,rz)>1.5)hd=Math.atan2(-rx,-rz)}else if(v>1.5)hd=Math.atan2(-p.vx,-p.vz);let da=hd-head;da=Math.atan2(Math.sin(da),Math.cos(da));head+=da*(1-Math.exp(-11*dt));
  let tl=0,bk=0;if(p.on==='sand'){const s=Math.sin(head),c=Math.cos(head),f=(H(p.x-s*1,p.z-c*1)-H(p.x+s*1,p.z+c*1))/2,r=(H(p.x+c*.6,p.z-s*.6)-H(p.x-c*.6,p.z+s*.6))/1.2;tl=Math.atan(f);bk=Math.atan(r)}else if(!p.on)tl=clamp(p.vy*.02,-.5,.55);tilt=lerp(tilt,tl,1-Math.exp(-13*dt));bank=lerp(bank,bk+clamp(p.lean,-1,1)*.55,1-Math.exp(-9*dt));
  rider.position.set(p.x,p.y+.03,p.z);rider.rotation.set(tilt,head,bank,'YXZ');gk=lerp(gk,p.wing&&play?1:0,1-Math.exp(-12*dt));wing.visible=gk>.02;wing.scale.set(gk,1,.4+.6*gk);rider.visible=mode!=='menu';
  // camera
  let [x,y,z]=S.eye(),yw=p.yaw,pt=p.pitch,rl=0;shake*=Math.exp(-4.4*raw);if(!calm){const q=Math.min(1,shake)**2;x+=rnd(q*.35);y+=rnd(q*.35);z+=rnd(q*.35);rl=rnd(q*.02)}
  if(mode==='menu'){const g=S.G[0],a=.62+Math.sin(time*.05)*.35;x=g.x-24+Math.sin(a)*70;z=g.z+10+Math.cos(a)*92;y=H(x,z)+5;yw=Math.atan2(-(g.x-x-4),-(g.z-z));pt=.10}
  cam.position.set(x,y,z);cam.rotation.set(pt,yw,rl);fov=lerp(fov,mode==='menu'?-12:clamp((Math.hypot(p.vx,p.vy,p.vz)-16)*.55,0,20),1-Math.exp(-5*raw));cam.fov=68+fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  const cs=4.8;land.material.uniforms.org.value.set(Math.round(x/cs)*cs,0,Math.round(z/cs)*cs);sky.position.set(x,0,z);
  const fx=mode==='menu'?S.G[0].x-20:p.x,fz=mode==='menu'?S.G[0].z:p.z,fy=mode==='menu'?H(fx,fz):p.y,tq=144/2048*4;U.pp.value.set(fx,fy,fz);sun.target.position.set(Math.round(fx/tq)*tq,fy,Math.round(fz/tq)*tq);sun.position.copy(sun.target.position).addScaledVector(U.sd.value,300);
  // shade from everything further away than the shadow map reaches
  const bx=[];for(const g of S.G)for(const [a,b,c,w,h,d] of KINDS[g.kind].big)bx.push([Math.hypot(g.x-p.x,g.z-p.z),g.x+a,g.y+b,g.z+c,0,w,h,d]);for(const r of S.rocks)bx.push([Math.hypot(r.x-p.x,r.z-p.z)+40,r.x,r.y+r.h/2-4,r.z,r.a,r.w*.85,r.h/2+4,r.d*.85]);bx.sort((a,b)=>a[0]-b[0]);for(let i=0;i<NB;i++){const b=bx[i];if(b){U.bc.value[i].set(b[1],b[2],b[3],b[4]);U.bh.value[i].set(b[5],b[6],b[7],0)}else U.bh.value[i].set(0,0,0,0)}
  const sync=(m,list,make,each)=>{const live=new Set();for(const e of list){const k=e.id||e.k;live.add(k);let g=m.get(k);if(!g){g=make(e);m.set(k,g)}each(e,g)}for(const [k,g] of m)if(!live.has(k)){scene.remove(g);m.delete(k)}};
  sync(giants,S.G,makeGiant,(g,o)=>{drawGiant(S,g,o);if(g.state!=='walk'&&Math.random()<dt*22){const K=KINDS[g.kind].box;puff(g.x+rnd(K[3]),g.y+6,g.z+rnd(K[5]*.8),rnd(2),6,rnd(2)+3,2.6,3,13,.05,.035,.03,.55,-1,.3);if(Math.random()<.5)puff(g.x+rnd(K[3]),g.y+6,g.z+rnd(K[5]*.8),rnd(2),5,rnd(2),.8,1.4,3.5,2.2,.7,.12,.45,-2)}});
  sync(foes,S.E,makeFoe,(e,g)=>{g.position.set(e.x,e.y,e.z);if(e.k==='skim'){const a=Math.atan2(-(p.x-e.x),-(p.z-e.z)),b=Math.atan2(-e.vx,-e.vz);let q=b-a;q=Math.atan2(Math.sin(q),Math.cos(q));g.rotation.set(0,a+q*.35,clamp(-q*.5,-.5,.5),'YXZ');if(Math.random()<dt*30)puff(e.x-Math.sin(g.rotation.y)*-2,e.y,e.z+Math.cos(g.rotation.y)*2,rnd(1),rnd(1),rnd(1),.3,.7,.1,2.6,.35,.1);if(e.y-H(e.x,e.z)<5&&Math.random()<dt*22)sand(e.x,H(e.x,e.z)+.3,e.z,rnd(3),2,rnd(3),.9,1,4.5,.35)}
    else if(e.k==='cell'){g.core.scale.setScalar(1+.1*Math.sin(time*6+e.id))}else if(e.k==='gun'){g.head.rotation.set(Math.atan2(p.y+1-e.y,Math.hypot(p.x-e.x,p.z-e.z)),Math.atan2(-(p.x-e.x),-(p.z-e.z)),0,'YXZ')}
    else{const s=Math.hypot(e.vx,e.vz);g.rotation.set(clamp(Math.atan2(e.vy,s),-1.2,.6),Math.atan2(-e.vx,-e.vz),Math.sin(e.age*2)*.25,'YXZ')}});
  sync(rocks,S.rocks,makeRock,()=>{});sync(flasks,S.F,makeFlask,(f,g)=>{g.position.set(f.x,f.y+Math.sin(time*2+f.x)*.2,f.z);g.rotation.y=time*1.4});
  let n=0;for(const b of S.B){if(n>=200)break;C.set(b.vx,b.vy,b.vz).normalize();Q.setFromUnitVectors(UP,C);M4.compose(B.set(b.x,b.y,b.z),Q,A.set(1,1,1));bolts.setMatrixAt(n++,M4)}bolts.count=n;bolts.instanceMatrix.needsUpdate=true;
  // rope
  if(p.hook&&p.hook.x!==undefined){A.set(-.45,1.15,.1).applyMatrix4(rider.matrixWorld);B.set(p.hook.x,p.hook.y,p.hook.z);if(p.hook.e===undefined&&p.hook.g){B.x-=p.hook.nx*2.6;B.z-=p.hook.nz*2.6;B.y-=1.6}const u=clamp(p.hook.t/.08,0,1);B.lerpVectors(A,B,u);const d=A.distanceTo(B);rope.visible=true;rope.position.lerpVectors(A,B,.5);rope.quaternion.setFromUnitVectors(UP,C.copy(B).sub(A).normalize());rope.scale.set(1,d,1)}else rope.visible=false;
  cloth(p,dt);tracks(p,mode);
  // sand off the board, off the crests, and in the storm
  lit=p.shade?0.12:1;if(play&&p.on==='sand'&&v>7&&dt>0){const k=Math.min(5,(v-5)*.09+Math.abs(p.lean)*3.4),s=Math.sin(head),c=Math.cos(head);for(let i=0;i<k*dt*60;i++){const w=rnd(1);sand(p.x+s*1.1+c*w*.4,p.y+.15,p.z+c*1.1-s*w*.4,-p.vx*-.28+c*(w*2-p.lean*7),1.2+Math.random()*(1.5+Math.abs(p.lean)*4),p.vz*.28-s*(w*2-p.lean*7),.6+Math.random()*.7,.5,2.6+v*.05,.4)}}
  if(!calm&&dt>0){lit=1;const m=S.storm>.2?6:2;for(let i=0;i<m;i++){const a=Math.random()*6.3,r=12+Math.random()*(S.storm>.2?40:110),X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r,h=H(X,Z);if(S.storm>.2)sand(X,h+Math.random()*16,Z,34,rnd(2),-22,1.1,3,9,.16*S.storm);else if(h>H(X+5,Z)+1&&h>H(X,Z-5)+.4)sand(X,h+.2,Z,9+Math.random()*5,1.2,-6,1.6,1.2,6,.18)}}
  for(const r of rings)if(r.life>0){r.life-=dt;const u=1-r.life/r.max,s=r.big*(.15+u*.95);r.scale.set(s,s,1);r.material.opacity=Math.max(0,1-u)**1.5*clamp((r.position.distanceTo(cam.position)-2)/10,0,1);if(r.life<=0)r.visible=false}
  for(const l of booms){if(l.life>0){l.life-=dt*2.2;l.intensity=Math.max(0,l.life)**2*l.k}else l.intensity=0}
  const P=pts.geometry.attributes,pa=P.position.array,ca=P.c.array,sa=P.s.array;for(let i=0;i<PN;i++){const o=pd[i];if(o.l<=0){sa[i]=0;continue}o.l-=dt;const u=Math.min(1,1-o.l/o.m),k=1-u,dg=o.drag?Math.exp(-o.drag*dt):1;o.vx*=dg;o.vz*=dg;o.vy=o.vy*dg-o.grav*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;pa[i*3]=o.x;pa[i*3+1]=o.y;pa[i*3+2]=o.z;sa[i]=lerp(o.s0,o.s1,o.a?Math.sqrt(u):u);const f=o.a?Math.min(1,u*8)*k:k;ca[i*4]=o.r*f;ca[i*4+1]=o.g*f;ca[i*4+2]=o.b*f;ca[i*4+3]=o.a*f}for(const k of['position','c','s'])P[k].needsUpdate=true;
  const f=fin.uniforms;hurtK*=Math.exp(-2.6*raw);f.t.value=time%100;f.heat.value=lerp(f.heat.value,play?p.heat:mode==='over'&&S.over==='sun'?1:0,1-Math.exp(-8*raw));f.sunny.value=lerp(f.sunny.value,calm?0:S.sunK,1-Math.exp(-3*raw));f.hurt.value=hurtK;f.cool.value=lerp(f.cool.value,play&&p.imm>0?1:0,1-Math.exp(-5*raw));f.sp.value=calm?0:clamp((v-20)/30,0,1);f.fade.value=lerp(f.fade.value,mode==='over'&&S.over==='sun'?.35:0,1-Math.exp(-1.6*raw));
  R3.info.reset();comp.render()}
/* the scarf: a chain of points in the wind */
function cloth(p,dt){
  const n=scarf.n;rider.updateMatrixWorld(true);const a=D.set(-.32,1.56,.29).applyMatrix4(rider.matrixWorld),x0=a.x,y0=a.y,z0=a.z;if(!scarf.p||Math.hypot(scarf.p[0].x-x0,scarf.p[0].y-y0,scarf.p[0].z-z0)>9){scarf.p=Array.from({length:n},(_,i)=>({x:x0,y:y0-.02*i,z:z0+i*.2,ox:x0,oy:y0-.02*i,oz:z0+i*.2}))}
  const P=scarf.p;scarf.visible=rider.visible;const h=Math.min(dt,.033);if(h>0){const wx=6+Math.sin(time*2.3)*3,wz=-3;for(let i=1;i<n;i++){const q=P[i],vx=(q.x-q.ox)*.94,vy=(q.y-q.oy)*.94,vz=(q.z-q.oz)*.94,f=.030;q.ox=q.x;q.oy=q.y;q.oz=q.z;q.x+=vx+(wx*f+Math.sin(time*13+i*.8)*.35)*h;q.y+=vy+(-3.2+Math.sin(time*9+i*1.1)*4.4)*h*h*5;q.z+=vz+(wz*f+Math.cos(time*11+i*.9)*.3)*h}
    P[0].x=x0;P[0].y=y0;P[0].z=z0;for(let k=0;k<5;k++)for(let i=1;i<n;i++){const a=P[i-1],b=P[i],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.hypot(dx,dy,dz)||1e-6,s=(d-.108)/d;if(i===1){b.x-=dx*s;b.y-=dy*s;b.z-=dz*s}else{b.x-=dx*s*.5;b.y-=dy*s*.5;b.z-=dz*s*.5;a.x+=dx*s*.5;a.y+=dy*s*.5;a.z+=dz*s*.5}const g=H(b.x,b.z)+.06;if(b.y<g)b.y=g}}
  const o=scarf.geometry.attributes.position;for(let i=0;i<n;i++){const q=P[i],w=.095*(1+.35*Math.sin(i*.55))*Math.min(1,(n-1-i)*.3+.12),tw=Math.sin(time*5+i*.7)*.4;o.setXYZ(i*2,q.x-Math.sin(tw)*w*.4,q.y+Math.cos(tw)*w,q.z);o.setXYZ(i*2+1,q.x+Math.sin(tw)*w*.4,q.y-Math.cos(tw)*w,q.z)}o.needsUpdate=true;scarf.geometry.computeVertexNormals()}
function tracks(p,mode){
  const q=trail.q,on=p.on==='sand'&&mode==='play',l=q[0];if(on&&(!l||Math.hypot(l.x-p.x,l.z-p.z)>.55)){const s=Math.sin(head+.0),c=Math.cos(head);q.unshift({x:p.x,z:p.z,nx:c*(.22+Math.abs(p.lean)*.25),nz:-s*(.22+Math.abs(p.lean)*.25),a:l&&Math.hypot(l.x-p.x,l.z-p.z)<4?1:0});if(q.length>trail.n)q.pop()}
  const o=trail.geometry.attributes.position,a=trail.geometry.attributes.a;for(let i=0;i<trail.n;i++){const e=q[i]||q[q.length-1];if(!e){o.setXYZ(i*2,0,-99,0);o.setXYZ(i*2+1,0,-99,0);continue}const x=e.x+e.nx,z=e.z+e.nz,X=e.x-e.nx,Z=e.z-e.nz;o.setXYZ(i*2,x,H(x,z)+.07,z);o.setXYZ(i*2+1,X,H(X,Z)+.07,Z);const n=q[i-1],k=i<q.length&&e.a&&(!n||n.a)?1-i/trail.n:0;a.setX(i*2,k);a.setX(i*2+1,k)}o.needsUpdate=a.needsUpdate=true}
function size(){const w=innerWidth,h=innerHeight,r=R3.getPixelRatio();R3.setSize(w,h,false);comp.setPixelRatio(r);comp.setSize(w,h);if(tier)bloom.setSize(w*r/2,h*r/2);cam.aspect=w/h;cam.updateProjectionMatrix();fin.uniforms.asp.value=w/h;pts.material.uniforms.px.value=h*r/2/Math.tan(cam.fov*Math.PI/360)}
let slow=0,frames=0,seen=0;
function pace(raw){ // step the detail down on slower machines
  if(document.hidden||++seen<20||raw>5){slow=frames=0;return}slow+=raw;frames++;if(slow<1.4||frames<4)return;const a=slow/frames;slow=frames=0;if(tier<3&&a>[.021,.027,.045][tier]){tier++;R3.setPixelRatio([0,1,.8,.55][tier]);land.material.defines={STEPS:[24,18,13,8][tier]};land.material.needsUpdate=true;if(tier>=2){sun.shadow.mapSize.set(1024,1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}if(tier===3)bloom.enabled=false;size()}}
function project(x,y,z){A.set(x,y,z).project(cam);return{x:(A.x*.5+.5)*innerWidth,y:(-.5*A.y+.5)*innerHeight,on:A.z<1&&Math.abs(A.x)<1.02&&Math.abs(A.y)<1.02,behind:A.z>=1,nx:A.x,ny:A.y}}
return{init,draw,snap:S=>{nk=S.night>0?1:0},event,reset,pace,project,explode,get tier(){return tier},get info(){return R3.info.render},get cam(){return cam},get sun(){return sun}};
})();
