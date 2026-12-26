# Rysy, mimika, włosy w pasmach, rzęsy i skóra do portretów.
import numpy as np,bpy,math;from human import *;from mats import N,lin
# Typy rysów: przesunięcia regulatorów siatki. Każda postać łączy dwa typy i losowe odchylenia.
TYPES=[
 {'nose/nose-hump-incr':.9,'nose/nose-point-down':.5,'nose/nose-scale-depth-incr':.6,'head/head-rectangular':.6,'*cheek/@-cheek-bones-incr':.7,'mouth/mouth-lowerlip-volume-decr':.5,'chin/chin-prominent-incr':.4},
 {'head/head-round':.9,'head/head-fat-incr':.7,'nose/nose-volume-incr':.6,'nose/nose-point-up':.4,'*cheek/@-cheek-volume-incr':.7,'chin/chin-width-incr':.4,'neck/neck-double-incr':.5},
 {'head/head-square':.9,'chin/chin-width-incr':.8,'chin/chin-cleft-incr':.7,'nose/nose-width1-incr':.6,'nose/nose-width2-incr':.5,'forehead/forehead-trans-forward':.4,'eyebrows/eyebrows-trans-down':.5},
 {'head/head-invertedtriangular':.7,'chin/chin-width-decr':.6,'nose/nose-scale-vert-incr':.6,'nose/nose-width3-decr':.5,'*cheek/@-cheek-volume-decr':.7,'mouth/mouth-scale-horiz-decr':.3,'head/head-scale-vert-incr':.4},
 {'head/head-oval':.8,'nose/nose-curve-concave':.6,'mouth/mouth-lowerlip-volume-incr':.6,'mouth/mouth-upperlip-volume-incr':.4,'*eyes/@-eye-scale-incr':.35,'chin/chin-height-decr':.3},
 {'head/head-diamond':.8,'*cheek/@-cheek-bones-incr':1.,'nose/nose-greek-incr':.6,'chin/chin-height-incr':.6,'chin/chin-jaw-drop-incr':.4,'mouth/mouth-scale-horiz-incr':.4,'*eyes/@-eye-corner2-up':.5},
 {'head/head-rectangular':.5,'chin/chin-prognathism-incr':.6,'nose/nose-width2-incr':.7,'nose/nose-flaring-incr':.5,'nose/nose-hump-incr':.4,'mouth/mouth-angles-down':.4,'*eyes/@-eye-bag-incr':.3,'forehead/forehead-scale-vert-incr':.4},
 {'head/head-triangular':.6,'chin/chin-prominent-decr':.4,'nose/nose-point-width-incr':.7,'nose/nose-scale-vert-decr':.4,'*cheek/@-cheek-trans-down':.5,'*eyes/@-eye-corner2-down':.5,'mouth/mouth-scale-horiz-incr':.3}]
# Typy kobiece: pełne wartości, bez cech, które robią z twarzy męską.
FTYPES=[
 {'head/head-oval':.9,'*cheek/@-cheek-bones-incr':.8,'nose/nose-scale-horiz-decr':.5,'chin/chin-width-decr':.5,'*eyes/@-eye-corner2-up':.6,'mouth/mouth-upperlip-volume-incr':.5},
 {'head/head-round':1.,'*cheek/@-cheek-volume-incr':1.,'nose/nose-point-up':.8,'nose/nose-scale-vert-decr':.5,'chin/chin-height-decr':.5,'mouth/mouth-scale-horiz-decr':.3},
 {'head/head-rectangular':.6,'nose/nose-hump-incr':.8,'nose/nose-scale-vert-incr':.6,'nose/nose-scale-depth-incr':.5,'mouth/mouth-scale-horiz-incr':.5,'mouth/mouth-upperlip-volume-decr':.4,'*cheek/@-cheek-volume-decr':.5},
 {'head/head-invertedtriangular':.9,'chin/chin-width-decr':.9,'*eyes/@-eye-scale-incr':.6,'*eyes/@-eye-trans-out':.4,'nose/nose-point-up':.5,'nose/nose-width3-decr':.5,'forehead/forehead-scale-vert-incr':.5},
 {'head/head-square':.6,'chin/chin-width-incr':.4,'mouth/mouth-lowerlip-volume-incr':.9,'mouth/mouth-upperlip-volume-incr':.8,'nose/nose-width2-incr':.4,'*eyes/@-eye-corner2-down':.5,'mouth/mouth-scale-horiz-incr':.3},
 {'head/head-diamond':.9,'*cheek/@-cheek-bones-incr':1.1,'nose/nose-greek-incr':.7,'*eyes/@-eye-trans-in':.3,'chin/chin-height-incr':.4,'mouth/mouth-cupidsbow-incr':.6,'*eyes/@-eye-corner2-up':.8},
 {'head/head-oval':.5,'head/head-fat-incr':.8,'neck/neck-double-incr':.4,'nose/nose-volume-incr':.6,'nose/nose-width3-incr':.4,'*cheek/@-cheek-trans-down':.4,'mouth/mouth-scale-horiz-decr':.4,'*eyes/@-eye-scale-decr':.25},
 {'head/head-scale-vert-incr':.6,'head/head-fat-decr':.6,'nose/nose-curve-concave':.8,'nose/nose-scale-vert-incr':.4,'chin/chin-prominent-incr':.4,'mouth/mouth-trans-down':.3,'forehead/forehead-temple-incr':.4}]
W='expression/units/caucasian/'
MOOD=[
 {'eyebrows-left-down':.55,'eyebrows-right-down':.55,'mouth-compression':.35,'nose-compression':.15},                      # surowy
 {'mouth-corner-puller':.38,'eyebrows-left-extern-up':.35,'eye-left-slit':.2,'eye-right-slit':.3},                         # kpiący
 {'eyebrows-left-inner-up':.55,'eyebrows-right-inner-up':.55,'mouth-depression':.25},                                      # zatroskany
 {'mouth-corner-puller':.50,'mouth-elevation':.12,'eye-left-slit':.25,'eye-right-slit':.25},                               # pogodny
 {'eyebrows-right-up':.55,'eyebrows-left-down':.2,'mouth-pursing':.2},                                                     # wyniosły
 {'eyebrows-left-down':.7,'eyebrows-right-down':.45,'nose-left-elevation':.25,'mouth-retraction':.25,'eye-left-slit':.35,'eye-right-slit':.35}, # groźny
 {'eye-left-closure':.12,'eye-right-closure':.12,'mouth-depression-retraction':.2,'eyebrows-left-inner-up':.25,'eyebrows-right-inner-up':.2}]   # zmęczony
def features(rng,seed,sex,age):
    U=lambda a,b:float(rng.uniform(a,b));e={}
    def put(n,k):e[n]=e.get(n,0)+k
    kid=(.62 if sex else .35) if age<13 else .7 if age<19 else 1.;fem=.78 if sex else 1.;TY=FTYPES if sex else TYPES;a=seed%8;b=int(rng.integers(8))
    for t,k in((TY[a],1.),(TY[b],.35 if sex else .45)):
        for n,q in t.items():put(n,q*k*kid*fem*U(.8,1.1))
    for g,x,y,k in(('nose/nose-','hump-incr','hump-decr',.3),('nose/nose-','scale-horiz-incr','scale-horiz-decr',.4),('nose/nose-','trans-up','trans-down',.3),('mouth/mouth-','trans-up','trans-down',.3),('mouth/mouth-','scale-horiz-incr','scale-horiz-decr',.4),('mouth/mouth-','cupidsbow-incr','cupidsbow-decr',.5),('chin/chin-','height-incr','height-decr',.4),('forehead/forehead-','scale-vert-incr','scale-vert-decr',.4),('forehead/forehead-','temple-incr','temple-decr',.4),('eyebrows/eyebrows-','angle-up','angle-down',.5),('head/head-','scale-horiz-incr','scale-horiz-decr',.4)):
        q=U(-k,k)*kid;put(g+(x if q>0 else y),abs(q))
    if sex and age<13:put('*eyes/@-eye-scale-incr',U(0,.35));put('*cheek/@-cheek-volume-incr',U(0,.35));put('head/head-fat-incr',U(0,.25))
    if sex:e['eyebrows/eyebrows-angle-up']=0.;e['eyebrows/eyebrows-angle-down']=U(.1,.5)
    for x,y,k in(('trans-in','trans-out',.35),('trans-up','trans-down',.25),('eyefold-down','eyefold-up',.5)):q=U(-k,k)*kid;put('*eyes/@-eye-'+(x if q>0 else y),abs(q))
    for n in('l','r'):put(f'eyes/{n}-eye-height1-incr',U(0,.2));put(f'cheek/{n}-cheek-volume-incr',U(0,.15)*kid)    # lekka asymetria
    if sex:put('mouth/mouth-lowerlip-volume-incr',U(.2,.6)*kid);put('mouth/mouth-upperlip-volume-incr',U(.1,.5)*kid);put('*eyes/@-eye-scale-incr',U(.15,.40));put('neck/neck-scale-horiz-decr',.9);put('neck/neck-scale-depth-decr',.6);put('neck/neck-scale-vert-incr',.5*kid);put('eyebrows/eyebrows-trans-up',U(.1,.5));put('chin/chin-prognathism-decr',.35);put('chin/chin-width-decr',.45*kid);put('chin/chin-prominent-decr',.25);put('head/head-scale-horiz-decr',.25*kid);put('nose/nose-scale-depth-decr',.25);put('nose/nose-scale-horiz-decr',.25);put('*cheek/@-cheek-bones-incr',.25*kid)
    md=MOOD[[3,1,2,3,4,1,3,2][(seed//2+a)%8] if sex else [0,1,5,2,4,6,3,0][(seed//2+a)%8]] if age>=13 else MOOD[[3,1,4,2,3][seed%5]]
    for n,q in md.items():put(W+n,q*U(.85,1.15)*(.65 if sex else 1))
    return e
def skin(c,age,rough=.46,sc=None):
    """Skóra: plamki, rumieniec, cień zarostu, zmarszczki czoła i pory."""
    s=N('skin');h=lin(c);n=s.noise(26,9,.7);r=s.ramp(n,0,[(.28,c),(.70,c)]);r.color_ramp.elements[0].color=(h[0]*.74,h[1]*.58,h[2]*.52,1);r.color_ramp.elements[1].color=(min(1,h[0]*1.06),min(1,h[1]*1.05),min(1,h[2]*1.05),1);cur=(r,0)
    f=s.noise(260,3,.5);fr=s.ramp(f,0,[(.60,0.),(.72,.30 if age>45 else .16)]);mx=s.n('ShaderNodeMix',data_type='RGBA');mx.inputs[7].default_value=(h[0]*.45,h[1]*.28,h[2]*.20,1);s.l(fr,0,mx,0);s.l(cur[0],cur[1],mx,6);cur=(mx,2)
    for at,k,col in(('red',.95,(h[0]*.78,h[1]*.34,h[2]*.32,1)),('sock',.50,(h[0]*.50,h[1]*.34,h[2]*.34,1)),('stub',.62,(h[0]*.30,h[1]*.27,h[2]*.27,1)))+((('scp',.92,lin(sc)),) if sc else ()):
        a=s.n('ShaderNodeAttribute',attribute_name=at);q=s.n('ShaderNodeMath',operation='MULTIPLY');q.inputs[1].default_value=k;s.l(a,'Fac',q,0);mx=s.n('ShaderNodeMix',data_type='RGBA');mx.inputs[7].default_value=col;s.l(q,0,mx,0);s.l(cur[0],cur[1],mx,6);cur=(mx,2)
    s.l(cur[0],cur[1],s.b,'Base Color');s.set(Roughness=rough,Subsurface_Weight=.16,Subsurface_Scale=.008,Subsurface_Radius=(1,.35,.2),Specular_IOR_Level=.42)
    rr=s.ramp(s.noise(90,4,.6),0,[(.3,rough-.10),(.7,rough+.16)]);s.l(rr,0,s.b,'Roughness')
    b=s.bump(n,0,.22,.004);co=s.n('ShaderNodeTexCoord');p=s.n('ShaderNodeTexVoronoi',Scale=950.);s.l(co,'Object',p,'Vector');b=s.bump(p,0,.22,.0009,b)
    if age>30:
        k=min(1,(age-28)/34);a=s.n('ShaderNodeAttribute',attribute_name='wr');w=s.n('ShaderNodeTexWave',Scale=52.,Distortion=3.2,Detail=2.);w.bands_direction='Z';w.inputs['Detail Scale'].default_value=.6;s.l(co,'Object',w,'Vector');q=s.n('ShaderNodeMath',operation='MULTIPLY');s.l(w,0,q,0);s.l(a,'Fac',q,1);b=s.bump(q,0,.75*k,.0045,b)
        a2=s.n('ShaderNodeAttribute',attribute_name='cr');v=s.noise(150,5,.7,dist=1.2);q=s.n('ShaderNodeMath',operation='MULTIPLY');s.l(v,0,q,0);s.l(a2,'Fac',q,1);s.bump(q,0,.8*k,.004,b)
    return s.m
def locks(name,P,G0,D0,L,mat,rng,rad=.00034,seg=12,grav=.22,wave=.0,freq=2.2,curl=0.,clump=.72,frizz=.0012,skull=None,lenvar=.18):
    """Fryzura z pasm: prowadnice G0 spływają po czaszce, a włosy P idą za najbliższą prowadnicą."""
    m,n=len(G0),len(P);d=D0/np.linalg.norm(D0,axis=1,keepdims=True);L=np.broadcast_to(np.asarray(L,float),(m,));st=(L/(seg-1))[:,None];p=G0.copy();Q=np.zeros((m,seg,3));ph=rng.random((m,1))*6.28;gv=np.broadcast_to(np.asarray(grav,float).reshape(-1,1),(m,1))
    for k in range(seg):
        Q[:,k]=p;p=p+d*st;d=d+np.array([0,0,-1.])*gv+rng.normal(0,.025,d.shape)
        if skull is not None:
            c,R,cap=skull;fz=(p[:,1]<c[1]-R[1]*.42)&(p[:,2]<c[2]+R[2]*.42)&(len(cap)<4)
            if fz.any():p[fz,1]=c[1]-R[1]*.42;p[fz,0]=c[0]+np.sign(p[fz,0]-c[0])*np.maximum(abs(p[fz,0]-c[0]),R[0]*.95);d[fz,1]=np.maximum(d[fz,1],.12)
            q=(p-c)/R;low=q[:,2]<0;q[low,2]=0;l=np.linalg.norm(q,axis=1);lim=np.where(p[:,2]>cap[0],cap[1],cap[2]);h=l<lim
            if h.any():nn=q/np.maximum(l,1e-6)[:,None]/R;nn/=np.linalg.norm(nn,axis=1,keepdims=True);p[h]+=nn[h]*((lim-l)[h]*R.mean())[:,None];d[h]-=nn[h]*np.minimum(0,(d[h]*nn[h]).sum(1))[:,None]
        d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-6)
    t=np.linspace(0,1,seg);side=np.cross(Q[:,-1]-Q[:,0],[0,0,1.])+np.array([1e-4,0,0]);side/=np.linalg.norm(side,axis=1,keepdims=True);up=np.cross(side,Q[:,-1]-Q[:,0]);up/=np.maximum(np.linalg.norm(up,axis=1,keepdims=True),1e-6)
    if wave:Q=Q+(side[:,None]*np.sin(ph+t[None]*freq*6.28)[...,None]+up[:,None]*np.cos(ph+t[None]*freq*6.28)[...,None]*.6)*(wave*t[None,:,None]**.8)
    if curl:Q=Q+(side[:,None]*np.sin(ph*3+t[None]*freq*19)[...,None]+up[:,None]*np.cos(ph*3+t[None]*freq*19)[...,None])*(curl*np.minimum(1,t*4)[None,:,None])
    ix=np.concatenate([((P[a:a+4000,None]-G0[None])**2).sum(2).argmin(1) for a in range(0,n,4000)]);off=P-G0[ix];lf=rng.uniform(1-lenvar,1.04,(n,1,1));A=P[:,None]+(Q[ix]-G0[ix][:,None])*lf-off[:,None]*(clump*t**.6)[None,:,None]
    a=rng.normal(0,1,(n,1,3));b=rng.normal(0,1,(n,1,3));A=A+(a*np.sin(t*4+rng.random((n,1))*6)[...,None]+b*t[None,:,None])*frizz*t[None,:,None]
    c=bpy.data.hair_curves.new(name);c.add_curves([seg]*n);c.position_data.foreach_set('vector',A.astype(np.float32).ravel());q=c.attributes.get('radius') or c.attributes.new('radius','FLOAT','POINT');q.data.foreach_set('value',np.tile(np.r_[np.full(seg-4,1.),.85,.6,.35,.12]*rad,n).astype(np.float32));c.materials.append(mat);o=bpy.data.objects.new(name,c);bpy.context.scene.collection.objects.link(o);return o
def lashes(v,eyes,mat,rng,k=1.):
    """Rzęsy na podstawie pomocniczych pasków siatki: od brzegu powieki na zewnątrz."""
    for sd in'lr':
        for nr in(1,2):
            fs=[F[i] for i in range(len(F)) if G[i]==f'helper-{sd}-eyelashes-{nr}'];R=[];D=[];c=eyes[sd]
            for f in fs:
                w=v[f];o=np.argsort(np.linalg.norm(w-c,axis=1));a,b=o[0],o[1];nb=lambda i:[(i+1)%4,(i-1)%4];ta=[j for j in nb(a) if j!=b][0];tb=[j for j in nb(b) if j!=a][0];t=rng.random((5 if nr==1 else 2,1));r=w[a]*(1-t)+w[b]*t;e=w[ta]*(1-t)+w[tb]*t;R.append(r);D.append(e-r)
            R,D=np.concatenate(R),np.concatenate(D);l=np.linalg.norm(D,axis=1);strands('rzesy',R,D+rng.normal(0,.0006,D.shape),np.clip(l,.003,.010)*k*rng.uniform(.7,1.05,len(R)),mat,.00012,5,-.10 if nr==1 else .05,0,.25,rng)

def braid(P,mat,rng,r=.016,n=420,turns=None,name='warkocz',taper=.55):
    """Warkocz z trzech splotów włosów wzdłuż linii P (punkty w metrach)."""
    P=np.array(P,float);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];K=int(max(24,l[-1]/.006));t=np.linspace(0,1,K);C=np.stack([np.interp(t*l[-1],l,P[:,j]) for j in range(3)],1)
    for _ in range(3):C[1:-1]=C[1:-1]*.5+(C[:-2]+C[2:])*.25
    T=np.gradient(C,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);A=np.cross(T,[0,-1.,.15]);A/=np.maximum(np.linalg.norm(A,axis=1,keepdims=True),1e-6);B_=np.cross(A,T);w=(turns or l[-1]/(r*3.6))*2*math.pi*t;q=r*(1-(1-taper)*t);Q=[]
    for k in range(3):
        f=w+k*2.0944;c=C+A*(np.cos(f)*q*.80)[:,None]+B_*(np.sin(2*f)*q*.42)[:,None];a=rng.uniform(0,6.283,(n,1));e=rng.random((n,1))**.5*.62;tw=t[None]*5+a;Q.append(c[None]+(A[None]*(np.cos(tw)*e*q[None])[...,None]+B_[None]*(np.sin(tw)*e*q[None])[...,None])+rng.normal(0,.00035,(n,1,3)))
    Q=np.concatenate(Q).astype(np.float32);c=bpy.data.hair_curves.new(name);c.add_curves([K]*len(Q));c.position_data.foreach_set('vector',Q.ravel());z=c.attributes.get('radius') or c.attributes.new('radius','FLOAT','POINT');z.data.foreach_set('value',np.full(len(Q)*K,.0005,np.float32));c.materials.append(mat);o=bpy.data.objects.new(name,c);bpy.context.scene.collection.objects.link(o);return C
