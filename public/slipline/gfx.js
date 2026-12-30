/* Slipline: shared drawing tools, light and air. */
const G=(()=>{
const lite=matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),col=(r,g,b)=>new THREE.Color(r,g,b),rnd=(k=1)=>(Math.random()-.5)*2*k;
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d',{willReadFrequently:true}),w,h);return c};
const cv=(w,h,f,srgb=true)=>{const t=new THREE.CanvasTexture(canvas(w,h,f));if(srgb)t.encoding=THREE.sRGBEncoding;return t};
/* four times of day. the sun always stands in the same direction, only its height and colour change */
const AZ=2.42; // where the sun is, so the streets get long slanting light
const DAY=[
 {name:'Morning',sky:'sky0.jpg',su:.601,el:46,sun:[3.3,2.95,2.42],hs:[.52,.70,1.0],hg:[.62,.55,.46],hi:.62,gain:1.25,lamp:0,cl:[1.25,1.22,1.18],cs:[.50,.60,.80],env:.40,far:1500},
 {name:'Golden hour',sky:'sky1.jpg',su:.637,el:21,sun:[3.7,2.32,1.10],hs:[.46,.60,.95],hg:[.80,.52,.34],hi:.52,gain:1.3,lamp:.12,cl:[1.45,1.08,.72],cs:[.44,.50,.72],env:.34,far:1300},
 {name:'Dusk',sky:'sky2.jpg',su:.625,el:14,sun:[2.0,.90,.55],hs:[.50,.48,.86],hg:[.52,.36,.42],hi:.46,gain:.92,lamp:.62,cl:[1.05,.66,.62],cs:[.34,.32,.52],env:.42,far:1150},
 {name:'Night',sky:'sky3.jpg',su:.600,el:33,sun:[.34,.47,.76],hs:[.22,.34,.66],hg:[.20,.20,.30],hi:.32,gain:.34,lamp:1,cl:[.30,.38,.58],cs:[.07,.11,.22],env:.16,far:1100}];
const U={t:{value:0},sd:{value:V3(0,1,0)},sc:{value:col(4,3,2)},sA:{value:null},sB:{value:null},sm:{value:0},rA:{value:0},rB:{value:0},gA:{value:1},gB:{value:1},lamp:{value:0},far:{value:1400},cl:{value:col(1,1,1)},cs:{value:col(1,1,1)},wind:{value:0}};
const LIB=`uniform float t,sm,rA,rB,gA,gB,lamp,far,wind;uniform vec3 sd,sc,cl,cs;uniform sampler2D sA,sB;
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=0.,b=.5;for(int i=0;i<4;i++){a+=b*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;b*=.5;}return a;}
vec3 st(sampler2D s,float u,float v,float l){vec3 a=textureLod(s,vec2(u,v),l).rgb;float e=abs(fract(u+.5)-.5);if(e<.02)a=mix(a,textureLod(s,vec2(-u,v),l).rgb,.5*(1.-e/.02));return a*a;}
vec3 skyTex(vec3 d,float l){float u=atan(d.z,d.x)*.1591549,v=1.-acos(clamp(d.y,-1.,1.))*.3183099/.520833;v=max(v,.012);vec3 a=st(sA,u+rA,v,l)*gA;if(sm<.002)return a;return mix(a,st(sB,u+rB,v,l)*gB,sm);}
vec3 air(vec3 v){vec3 h=skyTex(normalize(vec3(v.x,max(v.y,.0)*.5+.035,v.z)),5.);float g=max(dot(normalize(v.xz+1e-4),normalize(sd.xz)),0.);return h*.92+sc*.055*pow(g,5.);}
vec3 haze(vec3 c,vec3 w){vec3 v=w-cameraPosition;float d=length(v);v/=max(d,.01);float f=1.-exp(-pow(d/far,1.45));f=max(f,(1.-exp(-d/420.))*smoothstep(26.,-6.,w.y)*.42);f=max(f,smoothstep(-6.,-52.,w.y)*.94);if(f<.006)return c;return mix(c,air(v),clamp(f,0.,1.));}`;
const mats=[];
const pre=(s,o={})=>{for(const k in U)s.uniforms[k]=U[k];Object.assign(s.uniforms,o)};
function wrap(m,o={}){m.onBeforeCompile=s=>{pre(s,o.uniforms);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+LIB+'\nvarying vec3 wP,wN;'+(o.vhead||'')).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(o.vert||'')).replace('#include <project_vertex>',`#include <project_vertex>
      {vec4 q=vec4(transformed,1.);vec3 n=objectNormal;
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;vec3 is=vec3(dot(instanceMatrix[0],instanceMatrix[0]),dot(instanceMatrix[1],instanceMatrix[1]),dot(instanceMatrix[2],instanceMatrix[2]));n=normalize(mat3(instanceMatrix)*(n/is));
      #endif
      wP=(modelMatrix*q).xyz;wN=mat3(modelMatrix)*n;${o.vend||''}}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nprecision highp sampler2DArray;\n'+LIB+'\nvarying vec3 wP,wN;'+(o.fhead||'')).replace('#include <map_fragment>','#include <map_fragment>\n'+(o.map||'')).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(o.rough||'')).replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+(o.metal||'')).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(o.norm||'')).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(o.glow||'')).replace('#include <fog_fragment>',(o.end||'')+'gl_FragColor.rgb=haze(gl_FragColor.rgb,wP);')};
  m.customProgramCacheKey=()=>'sl'+(o.key||'');mats.push(m);m.ek=o.env===undefined?1:o.env;return m}
const std=(r,g,b,o={},w={})=>wrap(new THREE.MeshStandardMaterial({color:col(r,g,b),roughness:.85,...o}),w);
const image=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error(u));i.src=u});
function array(list,n){const d=new Uint8Array(n*n*4*list.length);list.forEach((c,i)=>{let g=c.getContext('2d');if(c.width!==n){g=canvas(n,n,(g)=>{g.imageSmoothingQuality='high';g.drawImage(c,0,0,n,n)}).getContext('2d')}d.set(g.getImageData(0,0,n,n).data,n*n*4*i)});const t=new THREE.DataTexture2DArray(d,n,n,list.length);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=lite?2:8;t.needsUpdate=true;return t}
return{lite,calm,V3,col,rnd,canvas,cv,DAY,AZ,U,LIB,mats,pre,wrap,std,image,array,tx:{}}})();
