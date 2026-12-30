# sculpts the courier as one smooth surface and works out which bones move which parts. output: public/hero.bin
import numpy as np,struct,json
from skimage import measure
V=np.array
def cap(p,a,b,r1,r2):
    a,b=V(a,float),V(b,float);ab=b-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1);return np.linalg.norm(p-a-t[...,None]*ab,axis=-1)-(r1+(r2-r1)*t)
def ell(p,c,r):
    q=(p-V(c))/V(r);k=np.linalg.norm(q,axis=-1);return (k-1)*min(r)
def box(p,c,h,r):
    q=np.abs(p-V(c))-V(h)+r;return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def su(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
# T-ish pose, arms straight down but held a little away. y up, faces -z. hips at .96
SH=.172;sy=1.418
J=dict(hips=(0,.96,0),spine=(0,1.03,0),chest=(0,1.22,0),head=(0,1.52,0),La=(-SH,sy,0),Le=(-SH-.05,sy-.285,0),Lh=(-SH-.075,sy-.545,-.01),Ra=(SH,sy,0),Re=(SH+.05,sy-.285,0),Rh=(SH+.075,sy-.545,-.01),Ll=(-.095,.93,0),Lk=(-.105,.50,-.005),Lf=(-.108,.09,.01),Rl=(.095,.93,0),Rk=(.105,.50,-.005),Rf=(.108,.09,.01))
def fold(p,s,a):return a*np.sin(p[...,1]*s[0]+np.sin(p[...,0]*s[1]+p[...,2]*s[2])*2.2+p[...,0]*s[1]*.6)
parts=[]
def part(name,f,mat):parts.append((name,f,mat))
def coat(p):
    q=p.copy();d=ell(q,(0,1.315,.004),(.146,.16,.100));d=su(d,ell(q,(0,1.15,.0),(.112,.15,.084)),.08);d=su(d,cap(q,(-.128,1.420,.004),(.128,1.420,.004),.052,.052),.05)
    skirt=None;sq=q.copy();sq[...,2]*=1.18;R=np.hypot(sq[...,0],sq[...,2]);th=np.arctan2(sq[...,2],sq[...,0]);y=q[...,1];rr=.116+.105*np.clip((1.05-y)/.27,0,1)**.72+.0075*np.clip((1.0-y)/.15,0,1)*np.sin(th*9+y*9);skirt=np.maximum((R-rr)*.86,np.maximum(y-1.07,.775-y));cut=np.abs(q[...,0])-.10*np.clip((1.0-y)/.24,0,1);skirt=np.where(q[...,2]<0,np.maximum(skirt,-cut*.8),skirt);d=su(d,skirt,.05)
    for s in(-1,1):
        a=J['La' if s<0 else 'Ra'];e=J['Le' if s<0 else 'Re'];h=J['Lh' if s<0 else 'Rh'];d=su(d,cap(q,a,e,.052,.042),.045);d=su(d,cap(q,e,(h[0]*.45+e[0]*.55,h[1]*.45+e[1]*.55,h[2]),.042,.040),.02)
    d+=fold(q,(84,17,13),.0017)*(np.clip((1.45-q[...,1])/.1,0,1))
    # front opening and seams
    d+=.007*np.exp(-(q[...,0]/.008)**2)*(q[...,2]<0)*(q[...,1]<1.42);return d
def hood(p):
    d=ell(p,(0,1.655,.022),(.112,.138,.128));d=su(d,cap(p,(0,1.69,.08),(0,1.60,.200),.066,.016),.06);d=su(d,cap(p,(-.05,1.485,.025),(.05,1.485,.025),.070,.070),.06)
    face=ell(p,(0,1.645,-.105),(.080,.106,.10));d=np.maximum(d,-face);rim=np.abs(np.linalg.norm((p-V((0,1.645,-.078)))/V((.085,.111,.16)),axis=-1)-1)*.085-.008;rim=np.maximum(rim,np.abs(p[...,2]+.075)-.018);d=su(d,rim,.012);d+=fold(p,(38,12,22),.0026);return d
def mask(p):
    d=ell(p,(0,1.640,-.036),(.081,.106,.086));d=su(d,ell(p,(0,1.605,-.112),(.034,.040,.026)),.03);d+=.010*np.exp(-((p[...,1]-1.662)/.017)**2-(p[...,0]/.062)**6)*(p[...,2]<-.05);return d
def eye(p):return box(p,(0,1.663,-.108),(.052,.0115,.020),.010)
def scarf(p):
    q=p-V((0,1.505,.0));q=q+V((0,0,0));a=np.arctan2(q[...,2],q[...,0]);R=np.hypot(q[...,0],q[...,2]*1.12);d=np.hypot(R-.074,(q[...,1]+.012*np.sin(a*2+1)+q[...,2]*.22)*.62)-.036;d+=.005*np.sin(a*9+q[...,1]*60);return d
def pants(p):
    d=ell(p,(0,.94,0),(.100,.10,.086))
    for h,k,f in(('Ll','Lk','Lf'),('Rl','Rk','Rf')):d=su(d,cap(p,J[h],J[k],.070,.050),.035);d=su(d,cap(p,J[k],(J[f][0],.30,.012),.049,.043),.03)
    return d+fold(p,(92,24,17),.0014)
def boots(p):
    d=np.full(p.shape[:-1],9.)
    for f,k in(('Lf','Lk'),('Rf','Rk')):
        x=J[f][0];b=cap(p,(x,.37,.004),(x,.13,.010),.055,.042);b=su(b,cap(p,(x,.065,.030),(x,.050,-.115),.043,.036),.05);b=np.maximum(b,-(p[...,1]-.012));cuff=np.abs(np.hypot(p[...,0]-x,p[...,2]-.004)-.054)-.008;cuff=np.maximum(cuff,np.abs(p[...,1]-.355)-.030);b=su(b,cuff,.012);sole=box(p,(x,.018,-.045),(.042,.014,.108),.012);b=np.minimum(b,sole);d=np.minimum(d,b)
    return d
def gloves(p):
    d=np.full(p.shape[:-1],9.)
    for e,h,s in(('Le','Lh',-1),('Re','Rh',1)):
        E,H=V(J[e]),V(J[h]);m=E*.52+H*.48;g=cap(p,m,H,.044,.034);g=np.minimum(g,cap(p,m,m*.78+H*.22,.050,.048))
        g=su(g,box(p,H+V((s*.004,-.045,0)),(.017,.042,.036),.014),.03)
        for i,z in enumerate((-.030,-.010,.010,.028)):g=su(g,cap(p,H+V((s*.004,-.078,z)),H+V((s*-.012,-.135+abs(i-1.3)*.010,z*1.1)),.0125,.0095),.008)
        g=su(g,cap(p,H+V((0,-.030,-.034)),H+V((s*-.010,-.082,-.062)),.014,.010),.012);d=np.minimum(d,g)
    return d
def belt(p):
    R=np.hypot(p[...,0]/1.16,p[...,2]*1.12);d=np.maximum(np.abs(R-.112)-.010,np.abs(p[...,1]-1.045)-.024);b=box(p,(0,1.045,-.106),(.030,.030,.014),.008);return np.minimum(d,b)
def strap(p): # from the left shoulder to the right hip
    n=V((.80,.60,0.));n=n/np.linalg.norm(n);u=(p-V((0,1.235,0)))@n;R=np.sqrt(((p-V((0,1.235,0)))**2).sum(-1)-u**2);body=coat(p);return np.maximum(np.abs(body-.004)-.009,np.abs(u)-.020)
def bag(p):
    d=box(p,(.192,.93,.045),(.045,.085,.115),.022);f=box(p,(.220,.965,.045),(.022,.058,.120),.012);return np.minimum(d,f)
def lamp(p):return box(p,(.240,.905,.045),(.008,.020,.055),.006)
part('coat',coat,0);part('hood',hood,0);part('mask',mask,1);part('eye',eye,2);part('scarf',scarf,3);part('pants',pants,4);part('boots',boots,5);part('gloves',gloves,5);part('belt',belt,6);part('strap',strap,5);part('bag',bag,5);part('lamp',lamp,7)
B={'coat':((-.36,.76,-.24),(.36,1.56,.26)),'hood':((-.2,1.36,-.2),(.2,1.86,.30)),'mask':((-.12,1.5,-.17),(.12,1.78,.07)),'eye':((-.08,1.63,-.16),(.08,1.70,-.09)),'scarf':((-.17,1.41,-.17),(.17,1.60,.17)),'pants':((-.22,.24,-.16),(.22,1.09,.16)),'boots':((-.2,-.01,-.22),(.2,.42,.12)),'gloves':((-.40,.66,-.12),(.40,1.10,.10)),'belt':((-.21,.99,-.17),(.21,1.10,.16)),'strap':((-.23,.95,-.17),(.27,1.52,.17)),'bag':((.11,.82,-.11),(.28,1.05,.20)),'lamp':((.22,.87,-.03),(.26,.94,.12))}
RES={'coat':.0105,'hood':.0095,'mask':.0085,'eye':.006,'scarf':.0095,'pants':.0115,'boots':.0100,'gloves':.0078,'belt':.0085,'strap':.0095,'bag':.0105,'lamp':.0065}
bones=['hips','spine','chest','head','La','Le','Lh','Ra','Re','Rh','Ll','Lk','Lf','Rl','Rk','Rf']
seg={'hips':((0,.92,0),(0,1.0,0)),'spine':((0,1.03,0),(0,1.18,0)),'chest':((0,1.24,0),(0,1.42,0)),'head':((0,1.56,0),(0,1.72,0)),'La':(J['La'],J['Le']),'Le':(J['Le'],J['Lh']),'Lh':(J['Lh'],(J['Lh'][0],.74,0)),'Ra':(J['Ra'],J['Re']),'Re':(J['Re'],J['Rh']),'Rh':(J['Rh'],(J['Rh'][0],.74,0)),'Ll':((-.10,.86,0),J['Lk']),'Lk':(J['Lk'],J['Lf']),'Lf':((-.108,.05,0),(-.108,.03,-.13)),'Rl':((.10,.86,0),J['Rk']),'Rk':(J['Rk'],J['Rf']),'Rf':((.108,.05,0),(.108,.03,-.13))}
allow={'coat':['hips','spine','chest','La','Le','Lh','Ra','Re','Rh','Ll','Rl'],'hood':['head','chest'],'mask':['head'],'eye':['head'],'scarf':['chest','head'],'pants':['hips','Ll','Lk','Rl','Rk'],'boots':['Lk','Lf','Rk','Rf'],'gloves':['Le','Lh','Re','Rh'],'belt':['hips'],'strap':['spine','chest','hips'],'bag':['hips'],'lamp':['hips']}
P=[];N=[];M=[];I=[];BI=[];BW=[];n0=0
for name,f,mat in parts:
    lo,hi=map(np.array,B[name]);r=RES[name]*{'eye':1.1,'gloves':1.3,'lamp':1.2,'mask':1.35}.get(name,1.5);ax=[np.arange(lo[k],hi[k]+r,r) for k in range(3)];G=np.stack(np.meshgrid(*ax,indexing='ij'),-1);F=f(G);v,t,n,_=measure.marching_cubes(F,0,spacing=(r,)*3);v=v+lo
    e=.003;n=np.stack([f(v+np.eye(3)[k]*e)-f(v-np.eye(3)[k]*e) for k in range(3)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9
    c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);flip=(c*n[t[:,0]]).sum(-1)<0;t[flip]=t[flip][:,::-1]
    A=allow[name];W=np.stack([1/(np.maximum(cap(v,*seg[b],0,0),.004)**(7 if name in('pants','boots','gloves') else 5)) for b in A],-1)
    if name=='coat': # sleeves follow the arms, the body doesn't
        x=np.abs(v[:,0]);arm=np.clip((x-.128)/.055,0,1);arm=np.where(v[:,1]<1.33,np.clip((x-.158)/.02,0,1),arm)*(v[:,1]>1.02)+(v[:,1]<=1.02)*np.clip((x-.205)/.01,0,1)*0
        for k,b in enumerate(A):
            left=b[0]=='L';right=b[0]=='R'
            if b in('La','Le','Lh','Ra','Re','Rh'):W[:,k]*=arm*((v[:,0]<0) if left else (v[:,0]>0))
            elif b in('Ll','Rl'):W[:,k]*=.25*np.clip((.98-v[:,1])/.12,0,1)
            else:W[:,k]*=1-arm+1e-6
        for k,b in enumerate(A):
            if b in('La','Le','Ra','Re'):pass
    if name in('pants','boots','gloves'):
        for k,b in enumerate(A):
            if b[0] in'LR' :W[:,k]*=np.where((v[:,0]<0)==(b[0]=='L'),1,1e-7)
    W/=W.sum(-1,keepdims=True);o=np.argsort(-W,-1)[:,:4]
    if o.shape[1]<4:o=np.pad(o,((0,0),(0,4-o.shape[1])),mode='edge')
    w=np.take_along_axis(W,o,-1)
    if len(A)<4:w[:,len(A):]=0
    w/=w.sum(-1,keepdims=True);idx=np.array([bones.index(b) for b in A])[o]
    P.append(v);N.append(n);M.append(np.full(len(v),mat));I.append(t+n0);BI.append(idx);BW.append(w);n0+=len(v);print(name,len(v),len(t))
P=np.concatenate(P).astype('f4');N=np.concatenate(N);M=np.concatenate(M).astype('u1');I=np.concatenate(I).astype('u4');BI=np.concatenate(BI).astype('u1');BW=np.round(np.concatenate(BW)*255).astype('u1')
q=np.round((P-V((0,.9,0)))*32000).clip(-32767,32767).astype('i2');nn=np.round(N*127).astype('i1');h=json.dumps(dict(v=len(P),i=I.size,bones=bones,joints={k:[round(float(x),4) for x in v] for k,v in J.items()})).encode();h+=b' '*(-len(h)%4)
pad=lambda b:b+b'\0'*(-len(b)%4)
open('public/hero.bin','wb').write(struct.pack('<I',len(h))+h+pad(q.tobytes())+pad(nn.tobytes())+pad(M.tobytes())+BI.tobytes()+BW.tobytes()+I.tobytes());print('total',len(P),I.size//3,len(open('public/hero.bin','rb').read()))
