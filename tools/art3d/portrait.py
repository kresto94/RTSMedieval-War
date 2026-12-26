# Portrety: python portrait.py <katalog> <plik zadań json> [co ile] [od którego]
import sys,os,json,time;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,bpy,math;from human import *;import mats as m;from stage import *;import face as fc
EY=np.array([V[np.unique(np.concatenate([F[k] for k in range(len(F)) if G[k]==f'helper-{s}-eye']))].mean(0) for s in 'lr']);EC=EY.mean(0);ex=abs(EY[0,0])
def rel(c):return abs(c[0]),c[1]-EC[1],EC[2]-c[2]          # bok, nad okiem, w głąb (dm)
def hairline(d):return np.interp(d,[-.2,.25,.6,.85,1.0,1.15,1.6],[.60,.58,.42,.02,.02,-.35,-.78])
SCALP=pick('body',lambda c,b:c[1]>EC[1]-.8 and rel(c)[1]>hairline(rel(c)[2]) and abs(c[0])<.95 and not(.72<rel(c)[2]<1.18 and abs(c[0])>.70 and rel(c)[1]<.28))
def beard(c,b):
    x,y,d=rel(c);return -1.35<y<-.42 and d<.95 and c[1]>EC[1]-1.4 and not(x<.27 and -.82<y<-.60 and d<.25) and (y<-.62 or x<.36 and y<-.50 or x>.36+.0 and y<-.42-.55*max(0,.75-d)) and not(d>.45 and y<-1.12)
BEARD=pick('body',beard);STACHE=[i for i in BEARD if rel(FC[i])[0]<.36 and rel(FC[i])[1]>-.66];BROW=pick('body',lambda c,b:.05<rel(c)[1]<.40 and .05<rel(c)[0]<.66 and rel(c)[2]<.45)
SK={'west':['#d69a74','#cb8c66'],'slav':['#d8a07b','#cf936d'],'nord':['#dda683','#d69b78'],'celt':['#dda481','#d29672'],'rus':['#d79d77','#cd906a'],'byz':['#c98f69','#bd835d'],'ital':['#cf9670','#c48a64'],'isl':['#b07a52','#a36d46']}
HR={'west':['#6b4526','#3a2415','#8a6236'],'slav':['#8f6a3c','#5c3f22','#b08a52'],'nord':['#c79a55','#a8703a','#d9b878'],'celt':['#a3501f','#7a3c18','#5a3a20'],'rus':['#9c7440','#6a4a28','#c09a5c'],'byz':['#2a1a12','#1a120e','#3e2818'],'ital':['#33211a','#20150f','#54381f'],'isl':['#17110e','#1d1511','#2a1c14']}
HF={'west':['#c79a55','#9a4f24'],'slav':['#d2ad68','#7a3f20'],'nord':['#e0c284','#b5622c'],'celt':['#c4672a','#c9a05a'],'rus':['#d0a860','#4a2f1c'],'byz':['#5a3018','#7a4a26'],'ital':['#8a4a22','#6b4526'],'isl':['#3a1f12','#54301a']}
CL={'west':('#274a86','#8c1f2b'),'slav':('#9c1f2d','#e7dcc4'),'nord':('#2f5d6b','#7a2a24'),'celt':('#3f6a3a','#a5672a'),'rus':('#7a2136','#2f5b52'),'byz':('#5b2060','#a3202e'),'ital':('#8e1f2c','#c99b3a'),'isl':('#1f6a4f','#e9e0c8')}
def ring(z0,h,rx,ry,c,mat,tilt=0.,seg=96,thick=.0028,top=None,name='ring'):
    """Obręcz: top(kąt)->dodatkowa wysokość."""
    vs=[];fs=[]
    for i in range(seg):
        a=i/seg*2*math.pi;t=top(a) if top else 0;ca,sa=math.cos(a),math.sin(a)
        for k,(z,e) in enumerate(((0,0),(h*.5,.0015),(h+t,.004*(1+t*40)))):vs.append((c[0]+ca*(rx+e),c[1]+sa*(ry+e)+math.tan(tilt)*0,z0+z+math.sin(tilt)*(sa*ry)))
        j=(i+1)%seg
        for k in range(2):fs.append((i*3+k,j*3+k,j*3+k+1,i*3+k+1))
    o=mesh(name,vs,fs,mat);q=o.modifiers.new('t','SOLIDIFY');q.thickness=thick;q.offset=1;b=o.modifiers.new('b','BEVEL');b.width=.0006;b.segments=2;return o
def ball(p,r,mat,sq=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=r,location=p);o=bpy.context.object;o.scale=sq;o.data.materials.append(mat);bpy.ops.object.shade_smooth();return o
def crown(cu,c,rx,ry,z,rng,rich=1.):
    gd=m.gold();red=m.flat('#a3121f',.08);blu=m.flat('#1d4fa0',.08);grn=m.flat('#136b45',.08);pearl=m.flat('#f3ebdc',.25);T=-.10
    def gem(a,dz,r,mt,out=.004):ball((c[0]+math.cos(a)*(rx+out),c[1]+math.sin(a)*(ry+out),z+dz+math.sin(T)*(math.sin(a)*ry)),r,mt,(1,1,1.25))
    if cu in('byz','rus'):
        ring(z,.036,rx,ry,c,gd,T)
        for k in range(28):a=k/28*6.2832;gem(a,.003,.0026,pearl);gem(a,.033,.0026,pearl)
        for k in range(8):a=k/8*6.2832-math.pi/2;gem(a,.018,.0068,[red,blu,grn,red][k%4])
        if cu=='rus':
            fur=ring(z-.016,.026,rx+.004,ry+.004,c,m.hair('#4a2f1c'),T,thick=.012);dome(c,rx*.98,ry*.98,z+.03,.085,m.cloth('#8a1f2c'),T);ball((c[0],c[1],z+.122),.010,gd)
        else:
            for s in(-1,1):
                for k in range(9):ball((c[0]+s*(rx+.003),c[1]+.0-.012,z-.006-k*.0068),.0031,pearl if k<8 else red)
            for k in range(12):a=k/24*2*math.pi*1;pass
            for tx in(0,1):hem([(c[0]+rx*math.cos(q)*tx,c[1]+ry*math.cos(q)*(1-tx),z+.034+.050*math.sin(q)) for q in np.linspace(0,math.pi,24)],.0045,gd)
            ball((c[0],c[1],z+.090),.008,gd);ball((c[0],c[1],z+.104),.0045,pearl)
    elif cu=='isl':turban(c,rx,ry,z,'#efe8d6',rng,True)
    else:
        n={'west':8,'slav':8,'nord':12,'celt':6,'ital':8}[cu]
        def top(a):
            q=(a+math.pi/2)/(2*math.pi)*n;u=abs((q+.5)%1-.5)*2
            if cu in('west','slav'):return .034*max(0,1-u*2.1)**.75+.010*max(0,1-abs(u-1)*4)+(.012*max(0,1-abs(u-.32)*6) if cu=='west' else 0)
            if cu=='nord':return .018*(1-u)
            if cu=='celt':return .024*max(0,1-u*1.3)**2
            return .012*(1-u)**.5
        ring(z,.024,rx,ry,c,gd,T,192,top=top);ring(z-.001,.004,rx+.002,ry+.002,c,gd,T);ring(z+.020,.004,rx+.002,ry+.002,c,gd,T)
        for k in range(n):a=k/n*2*math.pi-math.pi/2;gem(a,.012,.0062,[red,blu,red,grn][k%4]);gem(a+math.pi/n,.012,.0034,pearl)
def dome(c,rx,ry,z,h,mat,tilt=0.,seg=48,n=12,bul=1.,wob=0.,rng=None):
    vs=[];fs=[]
    for k in range(n+1):
        t=k/n*math.pi/2;r=math.cos(t)*(1+(bul-1)*math.sin(2*t));zz=math.sin(t)*h
        for i in range(seg):a=i/seg*2*math.pi;w=1+wob*math.sin(a*7+k*1.9)*math.cos(t);vs.append((c[0]+math.cos(a)*rx*max(r,.001)*w,c[1]+math.sin(a)*ry*max(r,.001)*w,z+zz+math.sin(tilt)*math.sin(a)*ry*math.cos(t)))
    for k in range(n):
        for i in range(seg):j=(i+1)%seg;fs.append((k*seg+i,k*seg+j,(k+1)*seg+j,(k+1)*seg+i))
    return mesh('dome',vs,fs,mat)
def turban(c,rx,ry,z,col,rng,jewel=False):
    mt=m.cloth(col,rough=.8);dome(c,rx*.98,ry*.98,z+.028,.075,m.cloth('#8c1f2b' if jewel else '#6b2a2a'))
    for k in range(9):
        t=k/8;tl=rng.uniform(-.16,.16);n=64;cu=bpy.data.curves.new('tu','CURVE');cu.dimensions='3D';cu.bevel_depth=.0145-.004*t;cu.bevel_resolution=5;sp=cu.splines.new('NURBS');sp.points.add(n-1);R=1.05-.30*t**1.8+.05*math.sin(t*math.pi)
        for i in range(n):a=i/n*2*math.pi;sp.points[i].co=(c[0]+math.cos(a)*rx*R,c[1]+math.sin(a)*ry*R,z+.004+.066*t+math.sin(a+k)*rx*tl*.35+.001*math.sin(a*11+k),1)
        sp.use_cyclic_u=True;cu.materials.append(mt);o=bpy.data.objects.new('tu',cu);bpy.context.scene.collection.objects.link(o)
    if jewel:
        ball((c[0],c[1]-ry*1.17,z+.045),.0095,m.flat('#12734a',.06),(1,.6,1.3));ring(z+.026,.0,.0,.0,c,m.gold()) if False else None
        for k in range(10):a=k/10*6.283;ball((c[0]+math.cos(a)*.013,c[1]-ry*1.165,z+.045+math.sin(a)*.0165),.0025,m.gold())
def drape(pts,c,z0,z1,gap,off,mat,folds=16,amp=.012,nz=34,na=150,rng=None,close=False,thick=.004,flare=.0,gap2=None,name='drape',amp0=0.):
    """Tkanina opadająca z ciała: promień to największy obrys powyżej, więc materiał zwisa z ramion. gap: rozcięcie z przodu w radianach."""
    A=np.arctan2(pts[:,1]-c[1],pts[:,0]-c[0]);Rr=np.hypot(pts[:,0]-c[0],pts[:,1]-c[1]);zs=np.linspace(z0,z1,nz);g2=gap2 if gap2 is not None else gap;G_=np.zeros((nz,72));bins=((A+math.pi)/(2*math.pi)*72).astype(int)%72
    for k,z in enumerate(zs):
        q=np.abs(pts[:,2]-z)<abs(z1-z0)/nz*1.4+.004;np.maximum.at(G_[k],bins[q],Rr[q])
    for k in range(nz):
        g=G_[k];bad=g<=0
        if bad.all():continue
        x=np.arange(72)[~bad];g[bad]=np.interp(np.arange(72)[bad],np.r_[x-72,x,x+72],np.r_[g[~bad]]*1 if False else np.tile(g[~bad],3))
    G_=np.maximum.accumulate(G_,0);ker=np.exp(-np.linspace(-2,2,9)**2);ker/=ker.sum();G_=np.stack([np.convolve(np.r_[g[-4:],g,g[:4]],ker,'valid') for g in G_]);k2=np.array([.2,.6,.2]);G2=G_.copy();G2[1:-1]=k2[0]*G_[:-2]+k2[1]*G_[1:-1]+k2[2]*G_[2:];G_=G2
    ph=(rng.random(5)*6.28) if rng is not None else np.zeros(5);vs=[];fs=[];uv=[]
    for k,z in enumerate(zs):
        t=k/(nz-1);gp=gap(t) if callable(gap) else gap+(g2-gap)*t
        for i in range(na+1):
            a=-math.pi/2+gp/2+(2*math.pi-gp)*i/na;b=((a+math.pi)/(2*math.pi)*72)%72;j=int(b);u=b-j;rr=G_[k,j]*(1-u)+G_[k,(j+1)%72]*u;w=math.sin(a*folds+ph[0]+1.3*math.sin(a*3+ph[1]))+.5*math.sin(a*folds*1.7+ph[2]+t*2);rr+=off+(amp0+amp*t**1.1)*w+flare*t;vs.append((c[0]+math.cos(a)*rr,c[1]+math.sin(a)*rr,z+.004*math.sin(a*5+ph[3])))
    n=na+1
    for k in range(nz-1):
        for i in range(na):fs.append((k*n+i,(k+1)*n+i,(k+1)*n+i+1,k*n+i+1))
    if close:
        vs.append((c[0],c[1],z0+close));q=len(vs)-1
        for i in range(na):fs.append((i,i+1,q))
    o=mesh(name,vs,fs,mat);m_=o.modifiers.new('t','SOLIDIFY');m_.thickness=thick;m_.offset=1;x=o.modifiers.new('s','SUBSURF');x.levels=x.render_levels=1;return o,np.array(vs[:nz*n]).reshape(nz,n,3)
def hem(line,w,mat,out=.003):
    """Lamówka wzdłuż krawędzi tkaniny."""
    cu=bpy.data.curves.new('hem','CURVE');cu.dimensions='3D';cu.bevel_depth=w;cu.bevel_resolution=3;sp=cu.splines.new('POLY');sp.points.add(len(line)-1)
    for q,p in zip(sp.points,line):q.co=(*p,1)
    cu.materials.append(mat);o=bpy.data.objects.new('hem',cu);bpy.context.scene.collection.objects.link(o);return o
BID=np.unique(np.concatenate([F[k] for k in pick('body')]))
def blush(o,age,sex,stub=.5):
    p=V[BID];x=abs(p[:,0]);y=p[:,1]-EC[1];d=EC[2]-p[:,2];lip=np.exp(-(((x)/.24)**4+((y+.735)/.075)**4))*(d<.3);ck=np.exp(-(((x-.42)/.22)**2+((y+.38)/.22)**2))*(d<.7);no=np.exp(-((x/.16)**2+((y+.40)/.13)**2))*(d<.1);ear=((x>.72)&(abs(y+.1)<.45)&(d>.6)&(d<1.3))*.5;a=np.clip(lip*(1. if sex else .75)+ck*.42+no*.35+ear,0,1);at=o.data.attributes.new('red','FLOAT','POINT');at.data.foreach_set('value',a.astype(np.float32));so=np.exp(-(((x-.32)/.24)**2+((y+.02)/.17)**2))*(d<.5);a2=o.data.attributes.new('sock','FLOAT','POINT');a2.data.foreach_set('value',so.astype(np.float32))
    wr=np.exp(-((y-.62)/.24)**4)*np.exp(-(x/.62)**4)*(d<.6);cr=np.clip(np.exp(-(((x-.72)/.14)**2+((y+.02)/.20)**2))*(d<.75)+np.exp(-(((x-.34)/.20)**2+((y+.24)/.07)**2))*(d<.5)*.8,0,1)
    sm=lambda q,a,b:np.clip((q-a)/(b-a),0,1);st=sm(-y,.42,.62)*sm(1.5+y,0,.25)*(1-sm(d,.75,1.0))*(1-lip)*(1-np.exp(-((x/.30)**4+((y+.52)/.05)**2))*.3)*(0 if sex or age<18 else stub)
    hl=np.interp(d,[-.2,.25,.6,.85,1.0,1.15,1.6],[.60,.58,.42,.02,.02,-.35,-.78]);sp=sm(y-hl,-.03,.07)*(d>-.3) if sex else y*0
    for nm,q in(('scp',sp),('wr',wr),('cr',cr),('stub',st)):z_=o.data.attributes.new(nm,'FLOAT','POINT');z_.data.foreach_set('value',q.astype(np.float32))
def front(P,lift):
    """Kładzie punkty na wierzchu stroju: promień z przodu, najbliższa napotkana powierzchnia."""
    dg=bpy.context.evaluated_depsgraph_get();sc=bpy.context.scene;R_=[]
    for p in P:
        h,q,*_=sc.ray_cast(dg,(p[0],p[1]-1.2,p[2]),(0,1,0));R_.append((p[0],(q[1] if h and q[1]<p[1]+.12 else p[1])-lift,p[2]))
    return R_
def portrait(job,out):
    cu,age,sex,seed,hat=job['cu'],job['age'],job['sex'],job['seed'],job['hat'];rng=np.random.default_rng(seed*97+len(cu)*7+ord(cu[0])*3+int(sex)*1000);s=reset(job.get('w',320),job.get('h',360),job.get('spp',56),True,.12);world((.22,.21,.23),.55)
    fs=job.get('fs',None if age>=13 else 'kid') if sex else None;sx='female' if sex else 'male';ex_={};U=lambda a,b:float(rng.uniform(a,b))
    ex_=fc.features(rng,seed,sex,age)
    if age<5:base,mix='baby',('child',(age/5)*.6)
    elif age<13:base,mix='child',None
    elif age<19:base,mix='child',('young',(age-12)/7)
    else:base,mix='young',('old',min(1,max(0,(age-24)/44))*(.62 if sex else 1))
    if age>30:ex_['head/head-age-incr']=min(1.,(age-28)/38);ex_['*eyes/@-eye-bag-incr']=ex_.get('*eyes/@-eye-bag-incr',0)+min(.6,(age-30)/60);ex_['mouth/mouth-laugh-lines-in']=min(.8,(age-28)/40)
    v0=shape(sx,base,'min' if sex and age>=13 else 'average','max' if seed%5==0 and age>24 else 'average',ex_,mix);turn=(-10 if seed%2 else 12)+U(-3,3);v,E=pose(v0,{'upperarm01.L':(0,40,0),'upperarm01.R':(0,-40,0),'head':(U(-2,4),U(-2,2),turn),'neck02':(0,0,turn*.5)});R=E['head'][2]
    hc=(HR[cu]+HF[cu])[(seed//2)%5] if sex else HR[cu][seed%3];gray=max(0,min(1,(age-42)/24));mixc=lambda a,b,k:'#'+''.join('%02x'%round(int(a[i:i+2],16)*(1-k)+int(b[i:i+2],16)*k) for i in(1,3,5));hc=mixc(hc,'#d3cec4',gray);hm=m.hair(hc)
    sk=SK[cu][seed%2] if not sex else mixc(SK[cu][seed%2],'#f0cdb0',[.38,.18,.50,.28][seed%4]*(.6 if cu=='isl' else 1));bo=part(v,pick('body'),fc.skin(sk,age,sc=mixc(hc,'#1a100a',.45) if sex else None),name='body',sub=3);blush(bo,age,sex,.35+.55*float(rng.random()))
    ec=['#5f7f8c','#6d5a3a','#4d6a50'][int(rng.integers(3))] if cu not in('byz','ital','isl') else '#4a3220'
    for sd in 'lr':
        ids=np.unique(np.concatenate([F[k] for k in range(len(F)) if G[k]==f'helper-{sd}-eye']));w=v[ids];r=(w.max(0)-w.min(0)).max()/2;bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=24,radius=1,location=(w.max(0)+w.min(0))/2);o=bpy.context.object;o.scale=(r,)*3;o.rotation_euler=(0,0,math.radians(turn*1.5-turn*.8));o.data.materials.append(m.eye(ec));bpy.ops.object.shade_smooth()
    up=R@np.array([0,0,1.]);fw=R@np.array([0,-1.,0])
    # włosy
    cover=hat in('veil','turban','hood') and not(sex and fs in('open','braids','loose','cap','crownbraid'));P0,Nn=scatter(v,SCALP,34000 if not cover else 2500,rng);HB=v[np.unique(np.concatenate([F[k] for k in SCALP]))];hc_=(HB.max(0)+HB.min(0))/2;top=HB[:,2].max();rx=(HB[:,0].max()-HB[:,0].min())/2;ry=(HB[:,1].max()-HB[:,1].min())/2
    bald=not sex and age>52 and seed%3==0
    if bald:keep=P0[:,2]<top-.055;P0,Nn=P0[keep],Nn[keep]
    if age<2:ln=.012
    elif sex:ln=(.012 if cover else .17 if fs not in('loose','wreath') else .30 if age>=13 else .20)
    else:ln={'west':.13,'slav':.12,'nord':.20,'celt':.21,'rus':.13,'byz':.10,'ital':.075,'isl':.05}[cu]*U(.8,1.2)*(.6 if age<13 else 1)
    rz=max(rx,ry)*1.02;cs=np.array([hc_[0],hc_[1],top-rz]);RR=np.array([rx,ry,rz]);hatz=top-.075 if hat not in('none',) and not(sex and fs in('braids','loose','crownbraid','wreath','bun')) else 9.;tied=sex and fs in('braids','crownbraid','kid','cap','open','bun');sty=seed%4 if not sex else 1
    closed=hat in('fur','cap','tiara','corno','turban')
    if closed and not cover:q_=P0[:,2]<top-.078;P0,Nn=P0[q_],Nn[q_]          # pod czapką nie ma włosów, wystają tylko boki i tył
    if not cover and age>=2:
        ng=520;gi=rng.choice(len(P0),min(ng,len(P0)),replace=False);G0,GN=P0[gi],Nn[gi];sx_=np.sign(G0[:,0]-hc_[0]+(.012 if seed%3 else -.012)*(seed%2*2-1));fy=np.clip((hc_[1]-G0[:,1])/ry,-1,1);hi=np.clip((G0[:,2]-cs[2])/rz,0,1)
        short=ln<.09
        if tied:                                                    # przedziałek, gładko do karku
            D0=GN*.10+np.c_[sx_*.85,.75*np.ones(len(G0)),-.35*np.ones(len(G0))];Lg=.135*rng.uniform(.85,1.05,len(G0));kw=dict(grav=.34,wave=.002,curl=0,clump=.45,frizz=.0009)
            if fs in('crownbraid','bun'):D0=GN*.12+np.c_[sx_*.15,np.ones(len(G0)),.10*np.ones(len(G0))];Lg=Lg*.9
        elif short or sty==3 and cu in('west','ital','byz','isl'):   # krótko przycięte, grzywka na czoło
            D0=GN*.5+np.c_[(G0[:,0]-hc_[0])*3,-fy*.9-.15,-np.ones(len(G0))*.25];Lg=np.where(fy>.25,.050,.062)*rng.uniform(.85,1.15,len(G0));kw=dict(grav=.10,wave=.003,curl=.0035 if cu in('byz','ital','isl') else .001,clump=.62,frizz=.0022)
            if hat!='none':D0=GN*.12+np.c_[sx_*.25,.55*np.ones(len(G0)),-.8*np.ones(len(G0))];Lg=Lg*np.where(G0[:,2]>top-.085,.42,.8);kw=dict(grav=.30,wave=.002,curl=.0012,clump=.5,frizz=.0010)
        elif sty==2 or bald:                                        # zaczesane do tyłu
            D0=GN*.45+np.c_[sx_*.25,np.ones(len(G0))*1.0,hi*.15];Lg=ln*1.15*rng.uniform(.85,1.1,len(G0));kw=dict(grav=.38,wave=.006,curl=0,clump=.72,frizz=.0016)
        else:                                                       # przedziałek i pasma na boki
            D0=GN*.20+np.c_[sx_*1.0,.42*np.ones(len(G0))+fy*.25,-.05*np.ones(len(G0))];Lg=ln*1.1*rng.uniform(.82,1.1,len(G0));kw=dict(grav=.52,wave={'celt':.012,'byz':.010,'ital':.009,'west':.007}.get(cu,.005)*(1.3 if seed%2 else .6),curl=.004 if cu in('celt','byz') and seed%2 else 0,clump=.70,frizz=.0018)
        if fs in('loose','wreath'):D0=GN*.12+np.c_[sx_*.55,.55*np.ones(len(G0)),-.35*np.ones(len(G0))];kw=dict(grav=.85,wave=.009 if seed%2 else .004,curl=.0,clump=.62,frizz=.0014)
        fc.locks('hair',P0+Nn*.0004,G0,D0,Lg,hm,rng,.00036,14,skull=(cs,RR,(hatz,1.015,1.04 if short or tied else 1.055)+((1,) if short or sty==3 and cu in('west','ital','byz','isl') else ())),**kw)
    rngw=float(rng.uniform(-.2,.45))*(1 if not sex else .5)
    def bk(q):
        x=(abs(q[:,0])-.12)/.44;y=q[:,1]-EC[1];w=(.043 if not sex else .024)*(.95+rngw)*(1.1-.72*np.clip(x,0,1)**1.5);yc=(.150+.060*np.sin(np.clip(x,0,1)*2.2)) if not sex else (.222+.030*np.sin(np.clip(x,0,1)*3.0)-.045*np.clip(x,0,1)**3);return (x>0)&(x<1)&(np.abs(y-yc+rng.normal(0,.010 if not sex else .004,len(x)))<w)
    P1,N1,_=scatter2(v,BROW,1500 if not sex else 1700,rng,bk);mid=(v[np.unique(np.concatenate([F[k] for k in BROW]))][:,0]).mean();strands('brow',P1+N1*.0002,N1*.22+np.c_[np.sign(P1[:,0]-mid)*1.,np.zeros(len(P1)),np.full(len(P1),.28 if not sex else .02)],rng.uniform(.005,  .0095 if not sex else .0055,len(P1)),m.hair(mixc(hc,'#2a1c12',.55-.35*gray)),.00030 if not sex else .00020,5,.05,.02 if not sex else .005,.25,rng);fc.lashes(v,{q:v[np.unique(np.concatenate([F[k] for k in range(len(F)) if G[k]==f'helper-{q}-eye']))].mean(0) for q in 'lr'},m.hair(mixc(hc,'#1c120d',.75)),rng,1.15 if sex else .8)
    if not sex and age>=19:
        st=rng.integers(4);bl={'west':[.012,.03,0,.045],'slav':[.014,0,.03,0],'nord':[.07,.10,.045,.08],'celt':[.05,.03,.07,.02],'rus':[.08,.06,.10,.05],'byz':[.06,.045,.075,.05],'ital':[0,.014,.03,.02],'isl':[.05,.035,.06,.045]}[cu][st]*(.5 if age<27 else 1)*(1.35 if age>58 else 1)
        if bl:
            P2,N2=scatter(v,BEARD,17000,rng);cz=np.clip((P2[:,2]-P2[:,2].min())/(P2[:,2].max()-P2[:,2].min()),0,1);gi=rng.choice(len(P2),420,replace=False);fc.locks('beard',P2,P2[gi],N2[gi]*.8+np.array([0,-.2,-.75]),bl*1.1*(1-cz[gi]*.72)*rng.uniform(.8,1.12,420),hm,rng,.00034,10,grav=.16,wave=.004 if bl>.03 else .001,curl=.0028 if cu in('byz','celt','isl','ital') and bl>.025 else .0008,clump=.60 if bl>.03 else .3,frizz=.0022 if bl>.03 else .0010)
        if bl or cu=='slav':P3,N3=scatter(v,STACHE,2200,rng);strands('mous',P3,N3*.45+np.c_[np.sign(P3[:,0]-P3[:,0].mean())*1.,np.zeros(len(P3)),np.full(len(P3),-.45)],rng.uniform(.016,.03 if cu!='slav' else .042,len(P3)),hm,.0004,6,.18,.03,.4,rng)
    # strój
    c1,c2=job.get('col') or CL[cu];lux=job.get('lux',1);nk=E['neck01'][0];tun=pick('helper-tights',lambda c,b:'finger' not in b)
    if sex and age>=13:TY0=FC[tun].max(0)[1];tun=[i for i in tun if FC[i][1]<TY0-.50]      # niższy dekolt odsłania szyję
    part(v,tun,m.cloth(c1 if cu in('byz','rus','isl') else c2),.007,'tun',2)
    TY=FC[tun].max(0)[1];trim=m.brocade('#c99a3a',{'byz':'#5b2060','rus':'#7a2136','isl':'#1f4a3a'}.get(cu,c1));fur_c={'slav':'#6e4a2c','nord':'#8d7a66','rus':'#3b281c','west':'#efe9dc','celt':'#7a5a3a'}
    if lux:
        part(v,pick('helper-tights',lambda c,b:TY-.62<c[1]<TY+(.02 if sex and age>=13 else 9) and abs(c[0])<1.0),trim,.0085,'band',2,.002)
        part(v,pick('helper-tights',lambda c,b:abs(c[0])<(.30 if cu in('byz','rus') else .17) and c[2]>0 and TY-4<c[1]<TY+(.02 if sex and age>=13 else 9)),trim,.0095,'front',2,.002)
        fz=v[np.unique(np.concatenate([F[k] for k in pick('helper-tights',lambda c,b:abs(c[0])<.12 and c[2]>0 and TY-3.4<c[1]<TY-.55)]))]
        for k,zz in enumerate(np.linspace(fz[:,2].max(),fz[:,2].min(),7)):
            q=fz[np.argmin(abs(fz[:,2]-zz))];ball(q+np.array([0,-.013,0]),.0052 if k%2 else .0075,m.flat(['#a3121f','#1d4fa0','#136b45'][k%3],.08) if k%2==0 else m.flat('#f3ebdc',.25),(1,.5,1))
    if lux and age>=5:
        arm=v[np.unique(np.concatenate([F[k] for k in tun]))];cc=(nk[0],nk[1]+.015);zt=nk[2]+.028;arm=arm[(arm[:,2]<zt+.05)]
        o,g=drape(arm,cc,zt,zt-.52,.75 if cu!='isl' else .62,.020,m.cloth(c2 if cu in('byz','rus','isl') else c1,sheen=.7),13,.020,30,170,rng,gap2=1.25 if cu!='isl' else .75,thick=.005)
        for e in(0,-1):hem(g[:,e],.0052,m.gold('#c9983a',.4) if cu in('byz','isl','west') else trim)
        if cu in fur_c and not(sex and cu=='celt'):
            _,h=drape(arm,cc,zt+.002,zt-.150,.75,.026,m.leather(fur_c[cu],.9),13,.012,16,150,rng,gap2=.88,thick=.004,amp0=.002)
            A,B,C_,D_=h[:-1,:-1].reshape(-1,3),h[:-1,1:].reshape(-1,3),h[1:,1:].reshape(-1,3),h[1:,:-1].reshape(-1,3);nq=np.cross(D_-A,B-A);ar=np.linalg.norm(nq,axis=1);k=rng.choice(len(A),46000,p=ar/ar.sum());u,w_=rng.random((2,46000,1));q4=(A[k]*(1-u)+B[k]*u)*(1-w_)+(D_[k]*(1-u)+C_[k]*u)*w_;N4=nq[k]/ar[k][:,None];strands('fur',q4+N4*.003,N4*.55+np.c_[N4[:,:2]*.5,np.full(len(N4),-.75)]+rng.normal(0,.12,N4.shape),rng.uniform(.026,.044,len(q4)),m.hair(fur_c[cu],.6),.0005,5,.12,.07,.22,rng)
        w0=(g[7,0]+g[7,-1])/2;ball(w0+np.array([0,-.030,0]),.019,m.gold(),(1,.4,1));ball(w0+np.array([0,-.038,0]),.0085,m.flat('#a3121f',.06),(1,.5,1));hem([g[7,0]+np.array([0,-.018,0]),w0+np.array([0,-.026,-.004]),g[7,-1]+np.array([0,-.018,0])],.0035,m.gold())
    c=(hc_[0],hc_[1],0);z=top-.062
    if hat=='crown':crown(cu,c,rx*1.10,ry*1.06,top-.066,rng)
    elif hat=='circlet':ring(top-.060,.007,rx*1.09,ry*1.05,c,m.gold(),-.10);ball((c[0],c[1]-ry*1.07,top-.060+.006+ry*.1),.006,m.flat('#1d4fa0',.06),(1,.6,1.2))
    elif hat=='turban':turban(c,rx,ry,top-.066,['#e9e2d0','#c9b58a','#7d2430'][seed%3],rng)
    elif hat=='fur':
        dome(c,rx*1.05,ry*1.05,top-.045,.080,m.cloth(c1));q=ring(top-.072,.038,rx*1.08,ry*1.05,c,m.leather('#3b281c'),-.1,thick=.010);me=q.data;n=len(me.vertices);vv=np.array([p.co for p in me.vertices]);k=rng.integers(0,n,22000);nn=vv[k]-np.array([c[0],c[1],0]);nn[:,2]=0;nn/=np.linalg.norm(nn,axis=1,keepdims=True);pp=vv[k]+rng.normal(0,.006,(22000,3))+nn*.008;strands('furh',pp,nn+rng.normal(0,.35,nn.shape),rng.uniform(.012,.022,22000),m.hair({'slav':'#6e4a2c','rus':'#3b281c'}.get(cu,'#8d7a66'),.6),.0005,4,.1,.08,.2,rng)
    elif hat=='tiara':
        dome(c,rx*1.09,ry*1.05,top-.062,.165,m.cloth('#f3ecdc',sheen=.6),-.10,n=18,bul=.93);ring(top-.064,.022,rx*1.12,ry*1.08,c,m.gold(),-.10)
        for k in range(12):a_=k/12*6.2832-math.pi/2;ball((c[0]+math.cos(a_)*rx*1.15,c[1]+math.sin(a_)*ry*1.11,top-.053-.10*math.sin(a_)*ry),.0055,m.flat(['#a3121f','#1d4fa0','#f3ebdc'][k%3],.08))
        hem([(c[0]+.0,c[1]-ry*1.07*math.cos(q)**.8,top-.045+.150*math.sin(q)) for q in np.linspace(.05,1.5,16)],.0042,m.gold())
    elif hat=='corno':
        dome(c,rx*1.08,ry*1.06,top-.058,.100,m.brocade('#c99a3a','#8e1f2c',48.),-.10,bul=1.06);ring(top-.062,.017,rx*1.10,ry*1.07,c,m.gold(),-.10);dome((c[0],c[1]+.012,0),rx*.55,ry*.55,top+.016,.050,m.brocade('#c99a3a','#8e1f2c',48.),.12)
        for k in range(10):a_=k/10*6.2832-math.pi/2;ball((c[0]+math.cos(a_)*rx*1.12,c[1]+math.sin(a_)*ry*1.09,top-.053-.10*math.sin(a_)*ry),.0048,m.flat(['#136b45','#f3ebdc'][k%2],.08))
    elif hat=='cap':dome(c,rx*1.06,ry*1.04,top-.058,.072,m.cloth(c1),-.1,wob=.012);ring(top-.062,.014,rx*1.07,ry*1.05,c,m.cloth(c2),-.1,thick=.005)
    elif hat in('veil','hood') and fs not in('braids','crownbraid','loose','cap'):
        col={'veil':(['#efe7d6','#dcc294','#b9c7d2','#c98f86','#a9b592'] if cu!='isl' else ['#d9c08a','#6f9f8f','#b5603f','#6a5a8f','#efe7d6'])[(seed//3)%5],'hood':c1}[hat];hp=np.r_[HB,v[np.unique(np.concatenate([F[k] for k in pick('body',lambda c,b:c[1]>EC[1]-2.3)]))],v[np.unique(np.concatenate([F[k] for k in pick('helper-tights',lambda c,b:c[1]>TY-1.7)]))]];cv=(hc_[0],hc_[1]+.004)
        o,g=drape(hp,cv,top-.004,top-.40,(lambda t:.004+1.50*min(1,max(0,(t-.115)/.07))**.6) if fs!='open' else (lambda t:.10+2.05*min(1,max(0,(t-.02)/.10))**.55),.013,m.cloth(col,sheen=.5),11,.013,34,150,rng,close=.016,thick=.003);hem(g[2:,0],.0032,trim);hem(g[2:,-1],.0032,trim)
        if fs=='wimple':          # podwika: płótno wokół brody i szyi
            q_=[i for i in pick('body',lambda c_,b:EC[1]-2.4<c_[1]<EC[1]+.75) if not(((rel(FC[i])[0]/.64)**2+((rel(FC[i])[1]+.12)/.84)**2)<1 and rel(FC[i])[2]<.95)];w_=part(v,q_,m.cloth('#efe7d6',k=.5),.0125,'podwika',2,.002);z_=w_.modifiers.new('w','SMOOTH');z_.factor=.6;z_.iterations=16;w_.modifiers.move(len(w_.modifiers)-1,0)
        if job.get('rule'):crown(cu if cu!='isl' else 'ital',c,rx*1.24,ry*1.18,top-.050,rng)
        elif fs=='wimple' or seed%3==0:hem([(c[0]+rx*1.125*math.cos(q),c[1]+ry*1.10*math.sin(q),top-.050+math.sin(-.10)*math.sin(q)*ry) for q in np.linspace(0,6.283,50)],.0055,m.cloth(c1))
        else:ring(top-.050,.008,rx*1.20,ry*1.15,c,m.gold(),-.10)
    if sex and age>=13 and fs not in('wimple','veil') and lux:       # naszyjnik
        nn_=np.linspace(math.pi*.02,math.pi*.98,27);q_=front([(nk[0]+.062*math.cos(e),nk[1],nk[2]+.030-.050*math.sin(e)) for e in nn_],.002);mt_=m.flat('#f3ebdc',.2) if seed%2 else m.gold();[ball(p_,.0042,mt_) for p_ in q_];ball(np.array(q_[13])-np.array([0,.002,.010]),.0072,m.flat(['#a3121f','#136b45','#1d4fa0'][seed%3],.06),(1,.6,1.3))
    if sex and age>=5 and not cover:
        hd_=E['head'][0];bk_=np.array([hc_[0],hc_[1],top]);side=lambda q,x,y,z:bk_+R@np.array([q*x,y,z]);rib=m.cloth(c1)
        if fs in('braids','cap','kid') or fs=='open' and seed%2:
            for q in(-1,1):
                x0=nk[0];lo=front([(x0+q*(.088-.010*k),nk[1],nk[2]-.035-.045*k) for k in range(6)],.013 if cu not in fur_c or cu=='celt' else .026);C=fc.braid([side(q,rx*.93,.030,-.120),side(q,rx*1.0,.018,-.165),side(q,rx*.98,-.005,-.205),*lo],hm,rng,.0165 if age>=13 else .0125);rib_=C[-9];hem([rib_+np.array([math.cos(e)*.012,math.sin(e)*.012-.002,0]) for e in np.linspace(0,6.283,14)],.0035,rib)
        if fs=='crownbraid':fc.braid([side(1,rx*1.04*math.cos(e),ry*1.02*math.sin(e),-.050-.012*math.sin(e)) for e in np.linspace(-1.2,5.2,50)],hm,rng,.0185,taper=.95);[ball(side(1,rx*1.17*math.cos(e),ry*1.15*math.sin(e),-.050-.012*math.sin(e)),.0042,m.flat('#f3ebdc',.2)) for e in np.linspace(-2.9,-.25,9)]
        if fs=='bun':
            for q in(-1,1):fc.braid([side(q,rx*.86+.021*math.cos(e)*(1-e/40),.030+.030*math.sin(e)*(1-e/40),-.055+.030*math.cos(e)) for e in np.linspace(0,15,60)],hm,rng,.012,taper=.8);hem([side(q,rx*.86+.012*math.cos(e),.030,-.055+.036*math.sin(e)) for e in np.linspace(0,6.283,20)],.0032,rib)
        if fs=='wreath' and not job.get('rule'):      # wianek
            gr=m.cloth('#4d7a35');[hem([(c[0]+rx*1.09*math.cos(e)+.003*math.cos(e*9+k),c[1]+ry*1.06*math.sin(e)+.003*math.sin(e*9+k),top-.052-.10*math.sin(e)*ry+.005*math.sin(e*7+k*2)) for e in np.linspace(0,6.283,90)],.0034,gr) for k in range(3)]
            for k in range(17):
                e=k/17*6.283-math.pi/2;o_=np.array([c[0]+rx*1.13*math.cos(e),c[1]+ry*1.10*math.sin(e),top-.052-.10*math.sin(e)*ry]);fl_=m.flat([['#f3ead2','#d8484a','#5f7fc8'],['#e9c24a','#f3ead2','#c06a9a'],['#d8484a','#e9c24a','#f3ead2']][seed%3][k%3],.6);u_=np.array([-math.sin(e),math.cos(e),0]);[ball(o_+u_*.0062*math.cos(a_)+np.array([0,0,.0062*math.sin(a_)]),.0046,fl_) for a_ in np.linspace(0,6.283,6)[:-1]];ball(o_+np.array([math.cos(e),math.sin(e),0])*.003,.0034,m.flat('#e0a52c',.5))
        if fs in('braids','loose') and not job.get('rule'):
            if seed%2:ring(top-.058,.006,rx*1.08,ry*1.05,c,m.gold(),-.10);ball((c[0],c[1]-ry*1.07,top-.052+ry*.1),.0062,m.flat(['#a3121f','#1d4fa0','#136b45'][seed%3],.06),(1,.6,1.2))
            else:ring(top-.060,.015,rx*1.08,ry*1.05,c,trim,-.10)
        if fs=='cap':          # toczek z opaską pod brodą
            ring(top-.060,.046,rx*1.07,ry*1.04,c,m.brocade('#c99a3a',c2 if cu!='slav' else c1),-.10,thick=.004);dome(c,rx*1.05,ry*1.02,top-.018,.014,m.cloth(c1),-.10)
            for k in range(14):a_=k/14*6.2832-math.pi/2;ball((c[0]+math.cos(a_)*rx*1.10,c[1]+math.sin(a_)*ry*1.07,top-.056-.10*math.sin(a_)*ry),.0036,m.flat('#f3ebdc',.2))
        if job.get('rule') and fs in('braids','crownbraid','loose','cap'):crown(cu if cu!='isl' else 'ital',c,rx*1.10,ry*1.06,top-.066 if fs!='cap' else top-.045,rng)
    if sex and age>=13 and fs in('braids','cap','loose','crownbraid'):   # kolczyki
        for q in(-1,1):
            o_=np.array([hc_[0],hc_[1],top])+R@np.array([q*rx*1.04,-.002,-.150])
            if fs!='loose':ball(o_,.0058,m.gold());ball(o_-np.array([0,0,.012]),.0048,m.flat('#f3ebdc',.2),(1,1,1.4))
    hd=E['head'][0];zc=(v[SCALP and np.unique(np.concatenate([F[k] for k in SCALP]))][:,2].max()+hd[2])/2;k=(top-hd[2])/.148;f=(hd[0],hd[1],zc-.030*k);camera((f[0]+.10,f[1]-1.75*k,f[2]+.05*k),(f[0],f[1],f[2]-.012*k),128)
    light('AREA',(f[0]-1.1,f[1]-1.4,f[2]+1.0),f,46*k*k,.55,(1,.84,.66));light('AREA',(f[0]+1.4,f[1]-.9,f[2]+.2),f,9*k*k,1.2,(.62,.76,1));light('AREA',(f[0]+.9,f[1]+1.1,f[2]+.7),f,60*k*k,.5,(1,.88,.70));light('AREA',(f[0]-1.0,f[1]+.9,f[2]+.4),f,22*k*k,.5,(.7,.82,1));render(out)
if __name__=='__main__':
    J=json.load(open(sys.argv[2]));st=int(sys.argv[3]) if len(sys.argv)>3 else 1;o=int(sys.argv[4]) if len(sys.argv)>4 else 0
    for j in J[o::st]:
        f=f"{sys.argv[1]}/{j['id']}.png"
        if os.path.exists(f):continue
        t=time.time();portrait(j,f);print(j['id'],round(time.time()-t,1),flush=True)
