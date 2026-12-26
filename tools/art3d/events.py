# Obrazy wydarzeń, oblężeń, krucjat i nauki: python events.py <katalog> [nazwa,...]
import sys,os,time;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from scene import *;import scene as SCN;import build3;import soldier as SO;from soldier import figure,tube,rev,plate,weapon
from houses import house,flathouse,tiles,thatch,litter
ship_=build3.ship;_fig={}
def put(s,t,cu,fr,x,y,a=0.,col='#a8232c',z=None,k=1.,**K):
    """a: obrót w stopniach; 0 patrzy w stronę kamery. Powtórki używają tych samych siatek."""
    key=(t,cu,fr,col,repr(sorted((q,v) for q,v in K.items() if q!='prop')),id(K.get('prop')))
    if key not in _fig:
        SO.TC[0]=col;b=set(bpy.data.objects);figure(t,cu,fr,K);_fig[key]=[o for o in bpy.data.objects if o not in b];src=_fig[key]
    else:src=[];[ (lambda q:(bpy.context.scene.collection.objects.link(q),src.append(q)))(o.copy()) for o in _fig[key]]
    from mathutils import Matrix
    z=s.z(x,y) if z is None else z;M=Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(a),4,'Z')@Matrix.Scale(k,4)
    if key in _fig and src is _fig[key]:
        for o in src:o['base']=1
    bpy.context.view_layer.update()
    for o in src:B0=o.get('mw');b0=Matrix([B0[i*4:i*4+4] for i in range(4)]) if B0 else o.matrix_world.copy();o['mw']=[q for r in b0 for q in r];o.matrix_world=M@b0
CIV=['#8a5a34','#5f6f3a','#7a3a2c','#46607a','#a5823e','#6b5a78','#8f8468','#7f3f46','#4f6a5a','#a5673a']
def folk(s,x,y,a,i,cu='slav',**K):
    """i wybiera wygląd i zajęcie; bez podanej pozy postać coś niesie, idzie albo rozmawia."""
    fem=K.get('sex')=='female' or 'sex' not in K and i%2==1;act=None if K.get('aim') else (['kosz','dzban','mowa','wiadro','kosz','bochen'][(i//2)%6] if fem else ['worek','kij','mowa','chrust','bochen','kij'][(i//2)%6])
    k=dict(tunic=CIV[i%10],act=act,sex='female' if fem else 'male',seed=i,long=.88 if fem else [.46,.40,.60][i%3],old=(i*.23)%.8)
    if cu=='isl':k['head']='wimple' if fem else 'turban'
    if i%5==3 and not fem:k['cape']=['#5b4632','#46503a'][i%2]
    k.update({q:w for q,w in K.items() if w is not None or q=='cape'});fr=0 if k.get('aim') or act in('mowa','bochen') else 1+i%2
    put(s,'civ',cu,fr,x,y,a,'#a8232c',**k)
def tent(B,x,y,z,r,c,c2,h=None,gold=True):
    h=h or r*1.25;n=24;A=m.cloth(c,sheen=.2,k=.4);C=m.cloth(c2,sheen=.2,k=.4)
    for i in range(n):
        a,b=i/n*6.2832,(i+1)/n*6.2832;q=lambda t,R,zz:(x+math.cos(t)*R,y+math.sin(t)*R,z+zz);mt=A if i%4<2 else C
        if abs((a+b)/2-4.712)>.16:B.add(mt,[q(a,r,-.3),q(b,r,-.3),q(b,r*1.02,h*.62),q(a,r*1.02,h*.62)],[(0,1,2,3)])
        B.add(mt,[q(a,r*1.1,h*.58),q(b,r*1.1,h*.58),q(b,r*.45,h*1.05),q(a,r*.45,h*1.05),q(b,.05,h*1.62),q(a,.05,h*1.62)],[(0,1,2,3),(3,2,4,5)])
    B.add(DARK(),[(x-r*.2,y-r*.96,z),(x+r*.2,y-r*.96,z),(x+r*.06,y-r*1.,z+h*.6),(x-r*.06,y-r*1.,z+h*.6)],[(0,1,2,3)]);banner(B,x,y,z+h*1.6,1.3,c,1.2,.7)
FX=[]
def fire(s,x,y,z,h,power=300,n=26):
    """Duży ogień powstaje w fx.py, mały (świeca, pochodnia) to bryła."""
    light('POINT',(x,y-h*.2,z+h*.5),(0,0,0),power,h*.3,(1,.50,.16))
    if h>=1:FX.append(('f',(x,y,z),h,1 if z>2 else 0,None));return
    r=s.rng;hot=m.flat('#ffa030',.5,0.,5.);org=m.flat('#ff5a10',.5,0.,3.);red=m.flat('#c82c06',.5,0.,1.6)
    for i in range(n):
        k=r.random();a=r.random()*6.28;q=r.random()**.6*h*.36;hh=h*(1-q/(h*.42))*r.uniform(.5,1);px,py=x+math.cos(a)*q,y+math.sin(a)*q;w=hh*.15;pts=[(px+math.sin(t*5+a)*w*.7*t,py,z+hh*t) for t in np.linspace(0,1,8)];tube(pts,[w*(1.05-t)**.8*(.6+1.3*t*(1-t)*2) +.004 for t in np.linspace(0,1,8)],[hot,org,red][int(k*3)] if q>h*.10 else hot,'fl',7)
def smoke(s,x,y,z,h,r0,c='#4a4440',n=26):FX.append(('s',(x,y,z),h,r0,c))
def paint_fx(out):
    """Przelicza położenia z przestrzeni na piksele i nakłada efekty, od najdalszych."""
    from bpy_extras.object_utils import world_to_camera_view as wv
    from mathutils import Vector
    import fx;sc=bpy.context.scene;cam=sc.camera;W,H=sc.render.resolution_x,sc.render.resolution_y;L=[]
    for k,(x,y,z),h,r,c in FX:
        a=wv(sc,cam,Vector((x,y,z)));b=wv(sc,cam,Vector((x,y,z+1)))
        if a.z<=0:continue
        u=abs(b.y-a.y)*H;L.append((a.z,(k,a.x*W,(1-a.y)*H,h*u*(1.25 if k=='f' else 1),max(4,r*u*.62),[int(c[i:i+2],16)/255 for i in(1,3,5)] if c else None)))
    L.sort(key=lambda q:(-q[0],q[1][0]=='f'));FX.clear();fx.apply(out,[q[1] for q in L]) if L else None
def barrel(B,x,y,z,k=1.):
    lathe(B,m.wood('#7a5232',.8),x,y,[(.30*k,z),(.38*k,z+.45*k),(.30*k,z+.9*k),(.01,z+.9*k)],16);[lathe(B,m.steel('#4a4e54',.5),x,y,[(r*k,z+q*k-.03),(r*k,z+q*k+.03)],16) for q,r in((.18,.352),(.72,.352))]
def crate(B,x,y,z,k=.8,a=0.):box(B,m.wood('#8a6238',.7),x,y,k,k,z,z+k*.8,a);[box(B,m.wood('#5e3f24',.7),x,y,k*1.05,k*1.05,z+k*q,z+k*(q+.09),a) for q in(.02,.68)]
def sack(B,x,y,z,k=.45,c='#b59a6a'):lathe(B,m.cloth(c,k=.6),x,y,[(.01,z),(k*.8,z+.03),(k,z+k*.6),(k*.7,z+k*1.4),(k*.2,z+k*1.7),(k*.35,z+k*2.)],14)
def stall(s,x,y,a,c,c2,goods):
    B=s.B;z=s.z(x,y);R=lambda u,v:rot((x+u,y+v),a,(x,y));wd=m.wood('#7a5232',.8)
    for u in(-1.5,1.5):
        for v,h in((-1.,2.2),(1.,2.7)):p=R(u,v);box(B,wd,*p,.11,.11,z-.2,z+h,a)
    n=10
    for i in range(n):
        u0,u1=-1.75+3.5*i/n,-1.75+3.5*(i+1)/n;p=[R(u0,-1.4),R(u1,-1.4),R(u1,1.2),R(u0,1.2)];B.add(m.cloth(c if i%2 else c2,k=.4),[(*p[0],z+2.05),(*p[1],z+2.05),(*p[2],z+2.8),(*p[3],z+2.8)],[(0,1,2,3)]);B.add(m.cloth(c if i%2 else c2,k=.4),[(*p[0],z+2.05),(*p[1],z+2.05),(*p[1],z+1.8),(*p[0],z+1.8)],[(3,2,1,0)])
    box(B,wd,x,y,3.,1.1,z+.75,z+.85,a);box(B,wd,x,y,2.8,.95,z,z+.75,a)
    for i in range(16):
        u,v=s.rng.uniform(-1.3,1.3),s.rng.uniform(-.4,.4);p=R(u,v);k=s.rng.uniform(.09,.17)
        if goods=='pots':lathe(B,m.leather(['#a5603a','#8a4a2c','#c08a5a'][i%3],.4),*p,[(k*.5,z+.85),(k,z+.85+k),(k*.45,z+.85+k*1.9),(k*.6,z+.85+k*2.2)],14)
        elif goods=='cloth':box(B,m.cloth(['#a8232c','#2c4f9e','#3f7a4a','#d9a336','#7a3f9a'][i%5]),*p,.5,.26,z+.85+(i//6)*.12,z+.96+(i//6)*.12,a+s.rng.uniform(-.2,.2))
        else:[lathe(B,m.leather(['#b03a24','#c98a2c','#6f8a34'][i%3],.4),p[0]+q*.1,p[1]+.05*q,[(.01,z+.85),(.075,z+.91),(.07,z+.97),(.01,z+1.)],10) for q in range(-1,2)]
def cart(s,x,y,a,load='sack'):
    B=s.B;z=s.z(x,y);wd=m.wood('#7a5232',.7);dk=m.wood('#5a3a20',.7);R=lambda u,v:rot((x+u,y+v),a,(x,y));box(B,wd,x,y,1.4,2.8,z+.75,z+.87,a);[box(B,wd,*R(u,0),.08,2.8,z+.85,z+1.35,a) for u in(-.7,.7)];[box(B,wd,*R(0,v),1.4,.08,z+.85,z+1.3,a) for v in(-1.4,1.4)];[box(B,dk,*R(u,-2.4),.09,2.2,z+.72,z+.82,a) for u in(-.45,.45)]
    for u in(-.85,.85):
        for v in(-.75,.85):
            c=np.array([*R(u,v),z+.55]);ax=np.array([math.cos(a),math.sin(a),0]);t2=np.array([-ax[1],ax[0],0]);w=lambda q,r:c+(t2*math.cos(q)+np.array([0,0,1.])*math.sin(q))*r;tube([w(q,.52) for q in np.linspace(0,6.283,29)],.055,wd,n=6);[tube([c,w(q,.5)],.03,dk,n=5) for q in np.linspace(0,6.283,9)[:-1]]
    for i in range(7):p=R(s.rng.uniform(-.4,.4),-1+i*.33);sack(B,*p,z+.87,.36) if load=='sack' else lathe(B,rockm('#5a5650'),*p,[(.3,z+.85),(.33,z+1.1),(.2,z+1.4),(.01,z+1.45)],7)
def start(seed,f,mat,sun=(-.6,-.45,.45),**k):
    global _fig;_fig.clear();s=Sc(seed,sun=sun,spp=int(os.environ.get('SPP','30')),**{'D':260.,**k});s.ter(f,mat,(-90,90),(-14,240),(320,300),1.8);s.bush=None;return s
def fin(s,out,p,t,lens=36):camera(p,t,lens);s.B.done();haze(s.hz,s.D);render(out);paint_fx(out)
fl=lambda k=.3,q=.12:(lambda x,y:k*noise2(x*q,y*q,3)+.10*noise2(x*.9,y*.9,6))
DIRT=lambda:ground('#a08a62','#84704c','#b8a078',rock='#8b8478',slope=.3)
def street(s,wall,roof,n=7,y0=18,gap=6.5,cu='h',glow=None):
    for sd in(-1,1):
        for i in range(n):
            x=sd*(gap+3+i*.35)+sd*1.;y=y0+i*8.2;a=(1.57 if sd<0 else -1.57)+s.rng.uniform(-.09,.09)
            if cu=='f':flathouse(s.B,x,y,7,7.4,5+s.rng.random()*2,0,wall[i%len(wall)],a,True,None,glow)
            else:house(s.B,x,y,6.8,7.4,4.5+s.rng.random()*1.3 if wall[(i+(sd>0))%len(wall)].name.startswith('pl') else 3.2+s.rng.random()*.8,0,wall[(i+(sd>0))%len(wall)],roof[i%len(roof)],a,4.2,True,(i+(sd>0))%2==0,glow,m.wood('#5e3f24'))
    litter(s,gap=gap,y=(3,y0+n*5))
TB=lambda:m.wood('#5e3f24')
def dwor(o):
    s=Sc(31,hz='#4a3222',D=140,spp=int(os.environ.get('SPP','34')),amb=.0,sp=.0,exp=.5);f=lambda x,y:0*x;s.fn=f;B=s.B;st=stone('#b09c7c',.6);fl_=stone('#8a7860',.9);_fig.clear();wd=m.wood('#5e3f24',.4);gd=m.gold()
    B.add(fl_,[(-9,-12,0),(9,-12,0),(9,26,0),(-9,26,0)],[(0,1,2,3)],[(-9,-12),(9,-12),(9,26),(-9,26)]);box(B,st,0,26.5,19,1,0,11);[box(B,st,q*9.5,7,1,40,0,9) for q in(-1,1)]
    for y in range(-6,26,6):
        for q in(-1,1):lathe(B,st,q*6.,y,[(.75,0),(.75,.5),(.5,.7),(.48,4.6),(.8,5.2),(.8,5.5)],16);tube([(q*6*math.cos(t),y,5.4+4.2*math.sin(t)) for t in np.linspace(0,1.571,12)],.22,wd,n=6)
        box(B,wd,0,y,.3,.3,9.4,9.8);box(B,wd,0,y,18,.35,8.8,9.2)
    [box(B,wd,x,8,.25,40,9.2,9.5) for x in range(-8,9,2)];B.add(m.wood('#3a2616',.4),[(-9.4,-12,9.8),(9.4,-12,9.8),(9.4,27,9.8),(-9.4,27,9.8)],[(3,2,1,0)])
    [box(B,stone('#a08c6c',.6),0,21+i*.6,9-i*1.4,6-i*1.,i*.28,(i+1)*.28) for i in range(3)];th=(0,22.6);box(B,wd,*th,1.9,1.5,.84,1.5);box(B,wd,0,23.3,1.9,.25,.8,4.);[box(B,wd,q*.9,22.7,.2,1.4,1.4,2.1) for q in(-1,1)];B.add(gd,[(-.95,23.1,4.),(.95,23.1,4.),(0,23.1,5.)],[(0,1,2)])
    carpet=m.brocade('#c99a3a','#8c1f2b',5.);B.add(carpet,[(-1.3,-12,.02),(1.3,-12,.02),(1.3,19.4,.02),(-1.3,19.4,.02)],[(0,1,2,3)])
    for q,c in((-1,'#9b1f2c'),(1,'#2c4f9e')):
        for y in(3,9,15):B.add(m.cloth(c),[(q*8.95,y-1.1,8),(q*8.95,y+1.1,8),(q*8.95,y+1.1,4.2),(q*8.95,y,3.3),(q*8.95,y-1.1,4.2)],[(0,1,2,3,4)])
    [window(B,x,26,3.6,1.5,4.4,0,None,True,stone('#d2c0a0',.4),m.flat('#ffe2ae',.5,0.,7.)) for x in(-5.4,-2.7,2.7,5.4)]
    sit={'upperleg01.L':(.18,-1,-.05),'lowerleg01.L':(.05,-.05,-1),'upperleg01.R':(-.18,-1,-.05),'lowerleg01.R':(-.05,-.05,-1),'upperarm01.L':(.4,-.25,-1),'lowerarm01.L':(.1,-1,.05),'upperarm01.R':(-.4,-.25,-1),'lowerarm01.R':(-.1,-1,.05)}
    put(s,'civ','slav',0,0,22.4,0,z=1.02,tunic='#8c1f2b',head='bare',beard='#6d4424',cape='#e8dcc4',aim=sit,long=.7);z=3.02;rev([(.115,0),(.125,.0),(.15,.12),(.13,.10),(.115,0)],(0,22.36,z-.13),(0,.0,1),gd,24)
    for i,(x,y,a) in enumerate(((-3.4,16,120),(3.3,16.5,-120),(-3.7,12.5,115),(3.8,12.6,-115),(-4.2,8.6,110),(4.3,8.4,-118),(-2.5,18.4,140),(2.7,18.8,-135))):folk(s,x,y,a,i,cape=['#46607a',None,'#6b2a3a','#3f6b46'][i%4],tunic=['#7a2430','#d9b56a','#2f5b52','#5b4a7a','#a5672a','#46607a','#7a3f2c','#3f5b3a'][i])
    put(s,'civ','west',0,.0,13.5,180,tunic='#3f6b46',head='bare',cape='#5b3a22');put(s,'spear','west',0,-5,20.2,15,'#9b1f2c');put(s,'spear','west',0,5,20.2,-15,'#9b1f2c')
    for y in(1,8,15):
        for q in(-1,1):rev([(.03,-.4),(.12,0),(.02,.02)],(q*5.4,y,3.2),(0,0,1),m.steel('#4a4e54',.5),10);fire(s,q*5.4,y,3.2,.55,110,7)
    light('AREA',(0,24,7),(0,8,0),420,6,(1,.86,.62));light('AREA',(0,-8,8),(0,14,1),420,7,(1,.72,.46));light('AREA',(-4,12,8.6),(0,18,0),260,5,(.75,.82,1.))
    fin(s,o,(1.6,-4.5,2.7),(0,18,2.7),30)
def targ(o):
    s=start(32,fl(.2),DIRT(),(-.55,-.4,.5));pl=plaster('#e6d8bc');p2=plaster('#d6b98c');T=tiles('#a5533a');street(s,[pl,p2,logs('#8a6240')],[T,thatch(),T],7,20,10);church(s.B,2,74,7,0,stone('#d2c6aa',.7),T,.1,1);z=0
    for x,y,a,c,g in((-6.4,11,.5,'#a8232c','pots'),(6.6,12,-.5,'#2c4f9e','cloth'),(-7,20,.35,'#3f7a4a','fruit'),(7.4,21,-.4,'#c98a2c','pots'),(-6.4,30,.3,'#8c4a8a','cloth'),(6.6,31,-.3,'#a8232c','fruit')):stall(s,x,y,a,c,'#efe4cc',g)
    for i,(x,y,a) in enumerate(((-3.2,9,-60),(-2.2,10.5,110),(3.4,10,70),(1.,15,20),(-1.4,17,-160),(3.2,18,60),(-3.6,18.5,-70),(.5,23,170),(2.8,26,-20),(-2.6,27,30),(-7.2,12.9,20),(7.8,14,-20),(1.6,8.2,150))):folk(s,x,y,a,i)
    [barrel(s.B,x,y,s.z(x,y)) for x,y in((-4.5,6.2),(-5.2,6.8),(9.2,9.6))];[crate(s.B,x,y,s.z(x,y),.8,a) for x,y,a in((4.7,6.4,.3),(5.5,7,.1),(5,7.9,.6))];[sack(s.B,x,y,s.z(x,y)) for x,y in((3.6,6.9),(4,6.2),(-6.2,6))];cart(s,.4,33,.5);fin(s,o,(-.4,-2.4,3.1),(0,18,1.9),32)
def pole(o):
    s=start(33,lambda x,y:.5*noise2(x*.05,y*.05,3)+2*ss(60,200,y),ground('#b39a52','#97803e','#c4ad68'),(.6,-.4,.38),D=420.);s.bush=None;grass(s.fn,-30,30,2,60,110000,s.rng,.75,'#d9b04a',lambda x,y,z:(x>1.5+.12*y)|(x<-7-.35*y));grass(s.fn,-14,14,1,40,14000,s.rng,.14,'#c9a552')
    for x,y in((-3.4,9),(-1.2,13),(-5.4,15),(-2.6,20),(.6,24),(-7,25),(-3,31)):
        z=s.z(x,y);P0=np.c_[s.rng.normal(0,.10,1100)+x,s.rng.normal(0,.10,1100)+y,np.full(1100,z)];from human import strands;strands('snop',P0,np.c_[s.rng.normal(0,.22,1100),s.rng.normal(0,.22,1100),np.ones(1100)],s.rng.uniform(.9,1.3,1100),gmat('#dcb658'),.010,5,.10,.03,0,s.rng);rev([(.14,-.04),(.15,.04)],(x,y,z+.5),(0,0,1),m.leather('#a5823e'),12)
    bend={'upperarm01.L':(.2,-.9,-.6),'lowerarm01.L':(-.2,-1,-.6),'upperarm01.R':(-.4,-.8,-.6),'lowerarm01.R':(.2,-.9,-.7)}
    for i,(x,y,a) in enumerate(((2.4,9.6,70),(4,15,95),(-6.6,11.4,-100),(-.8,17,30),(5.4,22,80))):folk(s,x,y,a,i*2+(i%2),aim=bend if i!=3 else None) if i!=3 else folk(s,x,y,a,4)
    cart(s,-9,26,.7);quarter(s,[(-22,58),(-12,66),(12,70),(24,62)],[logs()],[thatch()],1.,'t');s.wood(['oak','birch'],70,(-90,90),(74,200),(8,14));s.wood('oak',2,(14,20),(26,40),(9,11));fin(s,o,(-.5,-2.6,2.8),(-.4,20,1.7),32)
def pozar(o):
    s=start(34,fl(.2),DIRT(),(.4,.3,.35),hz='#3a2420',D=170.,top='#141c34',hor='#5a2c1c',cloud=.6,ccol='#8a4428',cdark='#1c1a24',amb=1.3,sp=1.6,scol=(.6,.7,1),exp=1.);wd=logs('#7a5636');gl=m.flat('#ffb050',.5,0.,9.);street(s,[wd,plaster('#cbb48c')],[thatch(),thatch('#8a7040')],6,17,8.4,'h',gl)
    for x,y,h,p in((-9.4,18,5.,900),(10.2,26,6.,1500),(-10.4,34,6,1300),(9.8,42,5,900)):fire(s,x,y,5.2,h,p,26);smoke(s,x,y,9,26,2.4,'#5a4a42',14)
    run={'upperarm01.L':(.7,-.4,.8),'lowerarm01.L':(.1,-.2,1),'upperarm01.R':(-.5,-.7,-.4),'lowerarm01.R':(.2,-1,.4)}
    for i,(x,y,a) in enumerate(((-2.4,10,-25),(1.6,12,30),(3.4,9,-60),(-.6,17,10),(2.4,21,-15),(-3.4,20,70))):folk(s,x,y,a,i,aim=run if i%2==0 else None)
    [barrel(s.B,x,y,s.z(x,y),.9) for x,y in((-4.4,8),(-5,8.8))];[box(s.B,m.wood('#2a1a10'),x,y,.25,3.,s.z(x,y)+.05,s.z(x,y)+.3,a) for x,y,a in((4.6,13,.9),(5,14,.3))];fin(s,o,(-.2,-2.6,2.9),(0,19,3.),32)
def klasztor(o):
    s=start(35,lambda x,y:.6*noise2(x*.06,y*.06,3)+3*ss(20,60,y),ground(),(-.6,-.4,.4),D=420.);st=stone('#d8caa8',.6);T=tiles('#9a4a33');church(s.B,-6,52,8,s.z(-6,40),st,T,.35,2,True,True,True,2.7);x,y=17,46;z=s.z(x,y-5);box(s.B,st,x,y,24,8,z-2,z+6);gable(s.B,T,st,x,y,8,24,z+6,4.4,math.pi/2);arcade(s.B,st,x,y-4,23,z,9,3.4,.66);curtain(s,st,[(-34,40),(-22,30)],3,1.6,5,T);monk={'upperarm01.L':(.25,-.45,-1),'lowerarm01.L':(-.9,-.7,.2),'upperarm01.R':(-.25,-.45,-1),'lowerarm01.R':(.9,-.7,.15)}
    for i,(x,y,a) in enumerate(((-2.2,10,-150),(-.9,12.4,-155),(.4,14.8,-158),(1.7,17.2,-160),(3.6,9.8,-40),(5.2,11.6,140))):folk(s,x,y,a,[0,2,3,5,2,6][i],tunic='#4a3a30' if i!=4 else '#e6dcc4',aim=monk,cape=None,apron=False,long=.84,head='bare',sex='male',beard=['#7d7468','#5a3a22','#b9b3a8'][i%3])
    for i in range(5):
        for j in range(4):box(s.B,ground('#6d5438','#59442c','#7d6448'),-13+i*1.8,11+j*2.6,1.2,2.2,s.z(-13+i*1.8,11+j*2.6)-.3,s.z(-13+i*1.8,11+j*2.6)+.2);[plant('oak',-13+i*1.8+q*.4,11+j*2.6+w,s.z(-13,11)+.2,.7,s.rng,'#6d9a3e') for q in(-1,1) for w in(-.7,0,.7)]
    s.wood(['oak','cyp'],60,(-80,80),(64,200),(9,14));s.wood('oak',3,(8,16),(18,28),(6,8));s.grass(26000,.32,x=(-30,30),y=(1,50),mask=lambda x,y,z:np.abs(x+3-y*.27)>1.6);fin(s,o,(1,-3,3.6),(-.5,26,5),30)
def sztorm(o):
    s=Sc(36,hz='#56646e',D=230,sun=(.3,.5,.4),scol=(.8,.88,1),sp=1.4,top='#27323e',hor='#8a969a',cloud=1.1,ccol='#77828a',cdark='#252c36',amb=.8,exp=.45,spp=int(os.environ.get('SPP','34')));f=lambda x,y:3.4*np.sin(y*.17+x*.05+1.6*noise2(x*.03,y*.03,3))+2.6*noise2(x*.08,y*.10,5,5)-1.2;s.fn=f
    w=N('sea');g=w.n('ShaderNodeNewGeometry');p=w.n('ShaderNodeSeparateXYZ');w.l(g,'Position',p,0);n=w.noise(.55,10,.74);ad=w.n('ShaderNodeMath',operation='MULTIPLY_ADD');ad.inputs[1].default_value=.085;w.l(p,2,ad,0);w.l(n,0,ad,2);r=w.ramp(ad,0,[(.44,'#0f2a34'),(.66,'#2c5a62'),(.80,'#dfe9ea')]);w.l(r,0,w.b,'Base Color');w.set(Roughness=.12,IOR=1.33);n2=w.noise(1.4,8,.7);w.bump(n2,0,.8,.5);terrain(f,-160,160,-14,420,620,620,w.m,1.8);ship_(s.B,1,26,f(np.array([1.]),np.array([26.]))[0]+2.6,11,-.35,'#e8dcc0','#a3202e','kog');ship_(s.B,-26,60,f(np.array([-26.]),np.array([60.]))[0]+.4,9,.3,None);ship_(s.B,34,84,.8,9,-.2,'#d9c890','#6b7f86','kog');objs=s.B.done()
    rn=m.flat('#dfe8ee',.5,0.,.35);r_=s.rng
    v=[];fc=[]
    for i in range(900):x,y,z=r_.uniform(-26,26),r_.uniform(3,40),r_.uniform(0,22);L=r_.uniform(.7,1.6);k=.007+.0006*y;q=len(v);v+=[(x-k,y,z),(x+k,y,z),(x+k+L*.28,y,z+L),(x-k+L*.28,y,z+L)];fc.append((q,q+1,q+2,q+3))
    mesh_(v,fc,rn);camera((0,-9,10.5),(1,26,7.6),30);haze(s.hz,s.D);render(o)
def las(o):
    s=start(37,lambda x,y:1.*noise2(x*.08,y*.08,3)+.2*noise2(x*.5,y*.5,4),ground('#5f6a34','#3f4a26','#6f5a3a'),(.5,.35,.42),D=95.,hz='#b9c49a',scol=(1,.88,.6),sp=6.5)
    for _ in range(150):
        x,y=s.rng.uniform(-46,46),s.rng.uniform(9,95)
        if abs(x-1-.05*y)<3.2:continue
        plant(['oak','pine','oak','birch'][int(s.rng.integers(4))],x,y,s.z(x,y)-.2,s.rng.uniform(10,17),s.rng)
    [plant('oak',x,y,s.z(x,y)-.1,s.rng.uniform(.8,1.9),s.rng,'#5d7a34') for x,y in zip(s.rng.uniform(-24,24,70),s.rng.uniform(5,50,70)) if abs(x-1)>2.6];s.grass(30000,.34,'#6d8a3a',x=(-24,24),y=(1,40),mask=lambda x,y,z:np.abs(x-1-.05*y)>1.2)
    for x,y,a in((-5,9,.5),(6.6,13,-.8)):tube([(x-2.4*math.cos(a),y-2.4*math.sin(a),s.z(x,y)+.3),(x+2.4*math.cos(a),y+2.4*math.sin(a),s.z(x,y)+.4)],.34,m.wood('#5a4632',.5),n=14)
    put(s,'light','slav',1,2,16,20,'#7a5a2c');put(s,'bow','west',0,-1.6,12,-35,'#4d6b34');put(s,'bow','west',3,4.6,10.5,-70,'#5f6b34');folk(s,-3.2,15,-20,2);fin(s,o,(.4,-2.6,2.5),(.8,18,3.2),30)
def zima(o):
    s=start(38,lambda x,y:.9*noise2(x*.06,y*.06,3)+.2*noise2(x*.3,y*.3,4)+3*ss(50,200,y),plaster('#eef2f8'),(-.6,-.35,.22),hz='#b9c6d8',D=230.,top='#6f8db4',hor='#f0d0b8',cloud=.8,ccol='#f4ece8',cdark='#8f9ab0',scol=(1,.78,.58),sp=3.2);snow=m.cloth('#f2f5fa',rough=.9,sheen=.6);wd=logs('#5e4630');gl=m.flat('#ffb457',.5,0.,10.)
    for x,y,a in((-9,18,.5),(8,20,-.5),(-12,34,.2),(12,38,-.3),(-2,46,.1),(20,28,-.6),(-22,28,.6)):house(s.B,x,y,6.6,9,3.,s.z(x,y),wd,snow,a,5,True,False,gl,TB())
    _=[plant('bare' if i%3 else 'pine',x,y,s.z(x,y)-.1,s.rng.uniform(6,12),s.rng,None if i%3 else '#5b7470') for i,(x,y) in enumerate(zip(s.rng.uniform(-60,60,60),s.rng.uniform(26,120,60))) if abs(x)>6]
    [lathe(s.B,plaster('#eef2f8'),x,y,[(r,s.z(x,y)-.3),(r*.7,s.z(x,y)+r*.35),(.01,s.z(x,y)+r*.5)],16) for x,y,r in((-4.6,7,1.4),(5.6,9,1.7),(-7,11,1.6))];wrap={'upperarm01.L':(.25,-.4,-1),'lowerarm01.L':(-1,-.55,.3),'upperarm01.R':(-.25,-.4,-1),'lowerarm01.R':(1,-.55,.25)}
    for i,(x,y,a) in enumerate(((-1.6,10,-160),(.2,11.4,-165),(2.6,9.4,25),(1.2,18,170),(-3.4,16,30))):folk(s,x,y,a,i,aim=wrap,cape=['#5b3a22','#6b5a48','#4a3a30'][i%3],head='fur' if i%3==1 else 'hood',long=.8)
    cart(s,4.2,14.6,1.2);v=[];fc=[]
    for i in range(1200):x,y,z=s.rng.uniform(-22,22),s.rng.uniform(1.5,40),s.rng.uniform(0,16);k=.010+.0009*y;q=len(v);v+=[(x-k,y,z-k),(x+k,y,z-k),(x+k,y,z+k),(x-k,y,z+k)];fc.append((q,q+1,q+2,q+3))
    mesh_(v,fc,m.flat('#ffffff',.6,0.,.7));fin(s,o,(0,-2.8,2.8),(0,20,2.6),32)
def droga(o):
    s=start(39,lambda x,y:1.2*noise2(x*.05,y*.05,3)+5*ss(40,200,y)-.25*np.exp(-((x-3*np.sin(y*.05))/1.8)**2),ground(),(.6,-.4,.36),D=420.);s.mount(300,150,5,None,'#8a8a80',900,400);cart(s,-1.2,14,.25);cart(s,1.4,24,.15);put(s,'light','west',1,2.6,11.5,18,'#46607a',shield='none');put(s,'light','slav',1,-3,20,14,'#7a3a2c');put(s,'spear','west',1,-3.6,10.6,22,'#7a5a2c')
    for i,(x,y,a) in enumerate(((.9,13,15),(-2.8,16.4,18),(3.2,18,12),(.2,29,10))):folk(s,x,y,a,i)
    s.wood(['oak','birch'],60,(-80,80),(26,200),(8,14),lambda x,y,z:abs(x-3*math.sin(y*.05))>5);house(s.B,-14,34,7,10,3.6,s.z(-14,34),plaster('#e2d4b4'),thatch(),.5,5.5);s.grass(42000,.34,x=(-30,30),y=(1,60),mask=lambda x,y,z:np.abs(x-3*np.sin(y*.05))>2.6);fin(s,o,(-.4,-3,3.),(0,20,2.6),32)
def zaraza(o):
    s=start(40,fl(.2),DIRT(),(.4,-.3,.3),hz='#7f8a80',D=80.,top='#66767c',hor='#b9b89c',cloud=1.,ccol='#c4c4b4',cdark='#7a7f80',scol=(.95,.95,.8),sp=1.5,amb=.85);street(s,[plaster('#c4b698'),logs('#6a5038'),plaster('#a89878')],[tiles('#6f4a3a'),thatch('#8a7a4c')],7,15,6.4);cart(s,.6,14,.2,'body')
    lie={'upperarm01.L':(.5,-.1,-1),'lowerarm01.L':(.2,-.2,-1),'upperarm01.R':(-.5,-.1,-1),'lowerarm01.R':(-.2,-.2,-1)};hood={'upperarm01.L':(.25,-.6,-1),'lowerarm01.L':(-.4,-1,.6),'upperarm01.R':(-.5,-.8,.1),'lowerarm01.R':(.1,-.5,1)}
    for i,(x,y,a) in enumerate(((-1.8,10.5,25),(2.7,12.4,-40),(-2.6,17,60),(2.2,21,-20))):folk(s,x,y,a,i*3,tunic=['#2c2a30','#4a4038','#3a3430','#5a5248'][i],head='hood' if i==0 else 'bare',aim=hood if i==0 else None,long=.86)
    for x,y in((-3.6,8.6),(3.7,16.5)):fire(s,x,y,s.z(x,y),1.1,60,10);smoke(s,x,y,1.4,12,.7,'#8a8a80',14)
    for sd,y in((-1,15.6),(1,24)):
        x=sd*5.9;red=m.flat('#a3121f',.7);box(s.B,red,x,y,.05,.24,1.2,2.6);box(s.B,red,x,y,.05,1.,1.8,2.04)
    [plant('bare',x,y,0,7,s.rng) for x,y in((-6.2,8),(7.4,10))];fin(s,o,(0,-2.4,2.5),(0,16,2.1),32)
def najazd(o):
    s=start(41,lambda x,y:.7*noise2(x*.06,y*.06,3)+3*ss(40,140,y),ground('#97904a','#7d7638','#ab985c'),(-.5,.3,.25),hz='#c98a5a',D=190.,top='#6a5a6c',hor='#f2a45a',cloud=.7,ccol='#f0a868',cdark='#7a5a60',scol=(1,.62,.32),sp=5.)
    for i,(t,x,y,a,fr) in enumerate((('harch',-3.4,11,14,3),('light',1.6,9.6,-6,1),('harch',4.8,14,-14,4),('light',-1.2,16.5,6,2),('harch',-7.2,18,18,1),('harch',7.6,20,-16,3),('light',2.4,22,-4,1),('harch',-4,26,8,2),('light',9.6,28,-14,2),('harch',-10,29,16,1))):put(s,t,'rus' if i%3 else 'isl',fr,x,y,a,['#6b3f22','#2f4a5a','#7a2a24'][i%3])
    for x,y in((-20,46),(16,52),(26,46),(-8,60)):house(s.B,x,y,7,9,3,s.z(x,y),logs(),thatch(),.3,5.4);fire(s,x,y,s.z(x,y)+4.6,6,700,18);smoke(s,x,y,10,34,3,'#4a3c38',14)
    s.grass(30000,.45,'#a89a4a',x=(-26,26),y=(1,50));fin(s,o,(0,-3,2.2),(0,18,2.6),32)
def oboz(o):
    s=start(42,lambda x,y:.6*noise2(x*.06,y*.06,3)+4*ss(50,160,y),ground(),(.6,-.3,.22),hz='#c9a88a',D=230.,top='#5a6f9a',hor='#f4b878',ccol='#ffd0a0',scol=(1,.70,.42),sp=4.2);C=[('#a8232c','#efe4cc'),('#2c4f9e','#efe4cc'),('#d9a336','#7a2430'),('#3f7a4a','#efe4cc')]
    for i,(x,y,r) in enumerate(((-8,18,2.8),(8.4,19,3.),(-3,30,3.4),(14,34,3),(-15,33,3.),(5,44,3.2),(-9,48,3.),(20,50,3.))):tent(s.B,x,y,s.z(x,y),r,*C[i%4])
    x,y=0,12;z=s.z(x,y);fire(s,x,y,z,1.5,260,16);[tube([(x+math.cos(a)*.6,y+math.sin(a)*.6,z+.05),(x-math.cos(a)*.1,y-math.sin(a)*.1,z+.3)],.09,m.wood('#3a2616'),n=7) for a in np.linspace(0,6.28,7)]
    put(s,'spear','west',0,-3,11.6,65,'#a8232c');put(s,'axe','nord',0,2.8,11.4,-60,'#2c4f9e');put(s,'bow','west',0,-1.8,14.6,30,'#3f7a4a');put(s,'spear','west',0,2.2,15,-25,'#d9a336');folk(s,-3.9,14,60,2);put(s,'knight','west',0,7,12,40,'#a8232c');folk(s,5,10.4,-110,3)
    [barrel(s.B,x,y,s.z(x,y)) for x,y in((-5.6,9),(-6.3,9.7))];crate(s.B,-5.2,10.5,s.z(-5,10),.8,.4);s.wood(['oak','pine'],50,(-90,90),(66,200),(9,14));s.grass(26000,.3,x=(-26,26),y=(1,44));fin(s,o,(0,-2.8,2.7),(0,18,2.5),32)
def port(o):
    s=start(43,lambda x,y:-3+3.6*ss(4,-1,x+.0*y)+0*y,stone('#b0a088',.9),(.62,-.42,.40),D=420.,hor='#f2d8b0');s.water('#24525c');wd=m.wood('#7a5a3a',.5);B=s.B;pl=plaster('#e6d2ac');T=tiles('#a8553a')
    for i in range(7):house(B,-11-i*.4,14+i*8.6,7.4,8,5+s.rng.random()*2.4,.6,[pl,plaster('#d8a878'),plaster('#efe0c2')][i%3],T,1.57,4.4,True,True)
    for i in range(16):
        box(B,wd,4+i*.62,13,.56,3,.95,1.1)
        if i%4==0:[lathe(B,m.wood('#5a3f26'),4+i*.62,13+q,[(.16,-3),(.15,1.7)],10) for q in(-1.5,1.5)]
    ship_(B,9.5,19.5,.1,9,.08,'#e8dcc0','#2c4f9e','kog');ship_(B,15,34,.1,9,-.15,'#d9b450','#a8232c','kog');ship_(B,30,62,.1,9,.4,'#e8dcc0','#3f7a4a','kog');ship_(B,8,46,.1,8,.1,None,kind='kog');s.fn=lambda x,y:0*x+.62
    for i,(x,y,a) in enumerate(((-1.6,9.6,40),(-.6,11.6,-70),(-3.2,14,100),(-1.,15.6,60),(-1.8,19,10),(-4,21,60),(-.4,25,-30))):folk(s,x,y,a,i)
    [barrel(B,x,y,.6) for x,y in((-3.2,7.6),(-3.9,8.2),(-3.4,8.8),(1.2,18.4))];[crate(B,x,y,z,.85,a) for x,y,z,a in((-5.6,8.6,.6,.2),(-6.5,9.1,.6,.5),(-6.,8.8,1.28,.3),(-1.2,13,.6,.1))];[sack(B,x,y,.6) for x,y in((-1.4,7.2),(-.8,7.5),(2.2,20))];s.mount(320,90,4,None,'#8a8c84',900,400);fin(s,o,(-.4,-2.6,3.4),(3,20,2.8),30)
def kopalnia(o):
    """Zbocze z dwiema sztolniami, kołowrót nad szybem, piec dymarski, rusztowanie i hałdy rudy."""
    top=lambda x:7.4+1.9*noise2(x*.09,x*0+3.,3)+1.3*noise2(x*.33,x*0+9.,6)
    g=lambda x,y:.30*noise2(x*.12,y*.12,3)+(top(x)-.5)*ss(23.5,26.5,y)+3.5*ss(30,60,y)
    s=start(44,g,ground('#8a7650','#66583a','#9c8a62',rock='#77695a',slope=.55),(-.55,-.62,.42),D=300.);B=s.B;wd=m.wood('#6e4e30',.6);w2=m.wood('#8a6238',.6);dk=m.wood('#4a3220',.6);ir=m.steel('#5b6066',.5);rk=[rockm(c) for c in('#6d6358','#5a5148','#7d6f5c')];ore=rockm('#7a3f26');r=s.rng
    from houses import beam,rod
    xs=np.linspace(-46,46,420);zs=np.linspace(0,1,84);X,Z=np.meshgrid(xs,zs,indexing='ij');H=top(X)*Z;st=H/.95+.55*noise2(X*.16,H*.10,8);fr=st-np.floor(st);led=.62*(np.floor(st)+ss(.72,1.,fr))      # warstwy skalne z półkami
    rg=1-abs(noise2(X*.42,H*.24,12));Y=20.6+led*.42+.10*H-1.35*rg**2-.55*noise2(X*1.3,H*1.1,14)-1.9*noise2(X*.11,H*.03,21);nz=len(zs);vv=[(a,b,c-.4) for a,b,c in zip(X.ravel(),Y.ravel(),H.ravel())]
    cl=rockm('#85776a');ob=mesh_(vv,[(a*nz+b,(a+1)*nz+b,(a+1)*nz+b+1,a*nz+b+1) for a in range(len(xs)-1) for b in range(nz-1)],cl)
    def stone_(x,y,k,mt,z=None):z=s.z(x,y) if z is None else z;a=r.random()*3;lathe(B,mt,x,y,[(k*.8,z-.25*k),(k,z+k*.25),(k*.72,z+k*.68),(k*.25,z+k*.86),(.01,z+k*.88)],6+int(r.integers(3)),a)
    for x,y,W,Hh in((-4.6,19.2,2.5,2.9),(5.4,20.2,2.2,2.6)):          # sztolnie
        z=s.z(x,y-2.6);prism(B,DARK(),[(x-W*.48,y-1.2),(x+W*.48,y-1.2),(x+W*.48,y+3),(x-W*.48,y+3)],z-.3,z+Hh-.1)
        for d in range(3):
            yy=y-1.9+d*.62;[beam(B,[wd,w2,dk][d],(x+q*W*.60,yy,z-.4),(x+q*W*.50,yy,z+Hh),.32,.32) for q in(-1,1)];beam(B,[wd,w2,dk][d],(x-W*.72,yy,z+Hh+.12),(x+W*.72,yy,z+Hh+.12),.34,.32)
        for k in range(9):beam(B,[wd,w2][k%2],(x-W*.72+k*W*.18,y-2.2,z+Hh+.36),(x-W*.72+k*W*.18,y+1.8,z+Hh+.50),W*.17,.09)
        for q in(-1,1):
            for k in range(6):beam(B,[w2,dk][k%2],(x+q*W*.66,y-1.7,z+.2+k*.46),(x+q*W*.70,y+1.6,z+.2+k*.46),.10,.40)
        for k in range(16):q=[-1,1][k%2];stone_(x+q*(W*.95+r.uniform(0,1.1)),y-1.4+r.uniform(-.5,1.),r.uniform(.25,.62),rk[k%3])
        rod(B,ir,(x-W*.42,y-2.2,z+Hh-.1),(x-W*.42,y-2.2,z+Hh-.55),.02);box(B,m.flat('#ffd070',.5),x-W*.42,y-2.2,.16,.16,z+Hh-.85,z+Hh-.55);light('POINT',(x-W*.2,y-2.6,z+Hh-.8),(x,y,z),260,.15,(1,.62,.28));light('POINT',(x,y+.6,z+1.4),(x,y,z),120,.2,(1,.5,.2))
        for q in(-.42,.42):beam(B,dk,(x+q,y+.6,z+.05),(x*.72+q,y-8.2,s.z(x*.72,y-8.2)+.06),.09,.09)
        for k in range(12):t=k/11;X=x+(x*.72-x)*t;Y=y+.2-8.2*t;beam(B,w2,(X-.72,Y,s.z(X,Y)+.02),(X+.72,Y,s.z(X,Y)+.02),.16,.07)
    x,y=.7,15.4;z=s.z(x,y)                                                 # kołowrót nad szybem
    prism(B,DARK(),[(x-.75,y-.75),(x+.75,y-.75),(x+.75,y+.75),(x-.75,y+.75)],z-.1,z+.34)
    for k in range(3):h=z+.1+k*.17;[beam(B,[wd,w2,dk][k],(x-1.05,y+q*.85,h),(x+1.05,y+q*.85,h),.18,.18) for q in(-1,1)];[beam(B,[w2,dk,wd][k],(x+q*.85,y-1.05,h),(x+q*.85,y+1.05,h),.18,.18) for q in(-1,1)]
    for q in(-1,1):beam(B,wd,(x+q*1.0,y-.75,z),(x+q*1.0,y,z+1.65),.14,.14);beam(B,wd,(x+q*1.0,y+.75,z),(x+q*1.0,y,z+1.65),.14,.14)
    rod(B,w2,(x-1.35,y,z+1.62),(x+1.35,y,z+1.62),.15,12);[rod(B,m.leather('#a8906a',.8),(x-.32+k*.075,y,z+1.62),(x-.26+k*.075,y,z+1.62),.18,12) for k in range(8)];rod(B,m.leather('#a8906a',.8),(x+.02,y-.17,z+1.6),(x+.02,y-.17,z+.75),.022);lathe(B,wd,x+.02,y-.17,[(.18,z+.38),(.24,z+.76),(.20,z+.76)],14)
    for q in(-1,1):X=x+q*1.38;beam(B,ir,(X,y,z+1.62),(X,y-.42,z+1.86),.05,.05);rod(B,w2,(X,y-.42,z+1.86),(X+q*.34,y-.42,z+1.86),.035)
    for q in(-1,1):beam(B,dk,(x+q*1.45,y+1.0,z),(x+q*1.45,y+1.0,z+2.9),.13,.13);beam(B,dk,(x+q*1.45,y-1.0,z),(x+q*1.45,y-1.0,z+2.9),.13,.13)
    th=thatch();B.add(th,[(x-1.9,y-1.6,z+2.7),(x+1.9,y-1.6,z+2.7),(x+1.9,y,z+3.9),(x-1.9,y,z+3.9),(x+1.9,y+1.6,z+2.7),(x-1.9,y+1.6,z+2.7)],[(0,1,2,3),(3,2,4,5)]);[beam(B,wd,(x-1.9,y-1.58+k*.52,z+2.68+k*.40),(x+1.9,y-1.58+k*.52,z+2.68+k*.40),.06,.06) for k in range(4)]
    x,y=8.7,15.6;z=s.z(x,y);cl=m.leather('#7a5a44',.95);lathe(B,cl,x,y,[(1.15,z-.2),(1.1,z+.6),(.88,z+1.6),(.60,z+2.3),(.54,z+2.5),(.42,z+2.5),(.40,z+2.)],22);[lathe(B,dk,x,y,[(1.14-.25*k,z+.5+k*.8),(1.18-.25*k,z+.56+k*.8),(1.12-.25*k,z+.62+k*.8)],22) for k in range(3)];box(B,m.flat('#ffb040',.5),x-1.0,y-.75,.50,.30,z+.05,z+.62,.65);light('POINT',(x-1.5,y-1.5,z+.6),(x,y,z),130,.2,(1,.45,.14));fire(s,x,y,z+2.35,.9,60,10);smoke(s,x,y,z+3.,8,.6)   # piec
    for cx,cy,n,k,mt in((-8.2,13.8,46,1.5,ore),(6.6,11.0,30,1.0,ore),(-1.9,17.4,26,.9,rk[1]),(11.6,16.4,34,1.3,rk[0])):          # hałdy
        for _ in range(n):a=r.uniform(0,6.28);d=k*r.random()**.6;stone_(cx+math.cos(a)*d,cy+math.sin(a)*d*.8,r.uniform(.13,.30),mt if r.random()<.8 else rk[2],s.z(cx,cy)+(k-d)*.62-.05)
    for q in(0,.55):beam(B,w2,(-8.9+q,17.6,s.z(-8.9,17.6)),(-8.7+q,20.4,s.z(-8.7,20.4)+3.6),.08,.08)
    for k in range(9):t=(k+.6)/9.5;a=np.array([-8.9,17.6,s.z(-8.9,17.6)]);b=np.array([-8.7,20.4,s.z(-8.7,20.4)+3.6]);c=a+(b-a)*t;rod(B,wd,c,c+np.array([.55,0,0]),.035)
    for k in range(5):beam(B,[wd,w2][k%2],(-6.6+.0*k,8.2+k*.24,s.z(-6.6,8.6)+.12+.0*k),(-3.9,8.5+k*.24,s.z(-4,8.6)+.12),.20,.18)
    pick_=lambda gR,gL,E:(tube([gR-np.array([0,.0,.5]),gR+np.array([.0,-.1,.55])],.018,m.wood('#8a6238'),n=7),tube([gR+np.array([0,.28,.42]),gR+np.array([0,-.1,.58]),gR+np.array([0,-.48,.42])],[.012,.026,.008],m.steel('#5b6066',.5),n=7))
    up={'upperarm01.R':(-.4,-.5,.8),'lowerarm01.R':(.1,-.2,1),'upperarm01.L':(.3,-.7,.2),'lowerarm01.L':(-.3,-.6,.7)};turn_={'upperarm01.R':(-.2,-1,-.35),'lowerarm01.R':(.1,-1,.1),'upperarm01.L':(.2,-1,-.35),'lowerarm01.L':(-.1,-1,.1)}
    folk(s,-7.3,12.6,140,0,prop=pick_,aim=up,sex='male');folk(s,7.6,16.6,170,4,prop=pick_,aim=up,sex='male');folk(s,-6.6,17.2,-150,14,prop=pick_,aim=up,sex='male')
    folk(s,2.75,15.0,-90,2,aim=turn_,sex='male');folk(s,-1.35,15.,90,8,aim=turn_,sex='male');folk(s,-2.4,11.2,25,12,sex='male',act='worek');folk(s,3.6,9.6,-35,3,act='kosz');folk(s,7.3,12.4,-150,6,sex='male',act='chrust');folk(s,-4.6,14.6,10,10,sex='male',act='wiadro')
    cart(s,.6,10.8,.5,'ore');[barrel(B,x,y,s.z(x,y),.6) for x,y in((-5.6,10.6),(-6.2,11.1))]
    for _ in range(70):
        x,y=r.uniform(-14,14),r.uniform(5,18.6);k=r.uniform(.05,.20)
        if abs(x-.6)>1.6 or y>13:stone_(x,y,k,rk[int(r.integers(3))])
    for _ in range(60):x,y=r.uniform(-24,24),r.uniform(17.6,19.4);(abs(x+4.6)>2.6 and abs(x-5.4)>2.4) and stone_(x,y,r.uniform(.2,.75),rk[int(r.integers(3))])
    s.wood(['pine','pine','oak'],90,(-60,60),(30,90),(7,13));s.wood(['pine'],22,(-30,30),(26.5,30),(4,8));house(B,-15,18,5,6,2.8,s.z(-13,14),logs(),thatch(),.6,4);s.grass(9000,.3,'#8f8a4a',x=(-20,20),y=(2,12));fin(s,o,(-.6,-3.6,4.3),(.8,17,3.0),33)
def _town(s,y,st,T,tw=13):
    P=[(-60,y+10),(-42,y+3),(-24,y),(-8,y-1.5)];Q=[(8,y-1.5),(24,y),(42,y+3),(60,y+10)];curtain(s,st,P,7,3,tw,T,14,2.);curtain(s,st,Q,7,3,tw,T,14,2.);return P,Q
def glod(o):
    s=start(45,lambda x,y:.7*noise2(x*.06,y*.06,3)+4*ss(34,64,y),ground('#8a8a4c','#6f6f3a','#a08c5c'),(.6,-.35,.3),D=300.,hor='#f0cf9c');st=stone('#cdbf9e',.7);T=tiles('#9a4a33');_town(s,66,st,T);gate(s,st,0,65,6,13);church(s.B,6,96,7,s.z(6,88),st,T,.3,2,True,True,True,2.6);quarter(s,cluster(s,-20,86,30,8,10,8),[plaster('#e2d6bc')],[T]);C=[('#2c4f9e','#efe4cc'),('#a8232c','#efe4cc'),('#d9a336','#7a2430')]
    for i,(x,y,r) in enumerate(((-11,17,2.8),(12,20,3),(-20,27,2.8),(22,30,2.8))):tent(s.B,x,y,s.z(x,y),r,*C[i%3])
    for x0,x1,y in((-30,-3.6,34),(3.6,30,34)):palis(s.B,m.wood('#6e4e30'),(x0,y),(x1,y),s.z(0,y)-.2,2.2,.18,s.rng)
    for i,(t,x,y,a,fr) in enumerate((('spear',-3.6,10,170,0),('spear',-2,11,175,0),('axe',2.8,9.8,-160,0),('bow',4.4,11.4,-170,0),('knight',6.6,14,-150,0),('spear',-5.6,20,180,0),('spear',-1.4,24,180,0),('spear',2.6,24,180,0),('bow',0,20,175,0))):put(s,t,'west',fr,x,y,a,'#2c4f9e')
    fire(s,-6.6,13,s.z(-6.6,13),1.1,120,12);s.grass(26000,.32,x=(-28,28),y=(1,40));s.wood('oak',30,(-100,100),(80,200),(9,14),lambda x,y,z:abs(x)>58);fin(s,o,(0,-3,3.4),(0,30,5.6),32)
def podkop(o):
    s=Sc(46,hz='#1a100a',D=60,amb=0.,sp=0.,exp=.6,spp=int(os.environ.get('SPP','36')));_fig.clear();s.fn=lambda x,y:0*x;er=rockm('#7a5e42');n,k=70,56;R=lambda a,y:2.5+.7*noise2(np.cos(a)*1.6+5+y*.0,np.sin(a)*1.6+y*.55,3,5);A,Yy=np.meshgrid(np.linspace(-.35,math.pi+.35,k),np.linspace(-6,17,n));r=R(A,Yy)*(1-.35*ss(12,17,Yy));v=np.stack([np.cos(A)*r*1.15,Yy,np.sin(A)*r*1.15],-1).reshape(-1,3);i=np.arange(n*k).reshape(n,k);f=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4);o_=mesh_([tuple(q) for q in v],[tuple(q) for q in f],er);o_.data.polygons.foreach_set('use_smooth',[True]*len(f))
    terrain(lambda x,y:.22*noise2(x*.7,y*.7,3)-.1,-4,4,-6,18,90,220,er);B=s.B;wd=m.wood('#6e4e30',.8);prism(B,er,[(-3,15.4),(3,15.4),(3,16),(-3,16)],-1,4)
    for y in(1.5,4.6,7.7,10.8):[tube([(q*2.05,y,-.2),(q*1.8,y,2.55)],.14,wd,n=9) for q in(-1,1)];tube([(-2.2,y,2.6),(2.2,y,2.66)],.17,wd,n=9);[box(B,wd,x,y+1.5,.28,3.,2.72,2.8) for x in(-1.2,-.4,.4,1.2)]
    pk=lambda gR,gL,E:(tube([gR-np.array([0,0,.45]),gR+np.array([0,-.1,.5])],.018,m.wood('#8a6238'),n=7),tube([gR+np.array([0,.26,.38]),gR+np.array([0,-.1,.53]),gR+np.array([0,-.46,.38])],[.012,.026,.008],m.steel('#8b9096',.4),n=7));up={'upperarm01.R':(-.4,-.6,.6),'lowerarm01.R':(.1,-.2,1),'upperarm01.L':(.3,-.8,.1),'lowerarm01.L':(-.3,-.6,.7)}
    folk(s,-.7,12.9,175,0,prop=pk,aim=up,sex='male',head='bare');folk(s,.8,12.2,-165,2,prop=pk,aim=up);folk(s,-1.,7.4,-30,3,sex='male');folk(s,1.,9.2,20,5,sex='male');sack(B,-1.5,5.4,0,.34);sack(B,-1.3,6.1,0,.36);barrel(B,1.6,5.6,0,.7)
    for x,y in((1.75,3.2),(-1.75,8.6),(1.75,11.6)):rev([(.02,-.4),(.05,0),(.01,.02)],(x,y,1.75),(0,0,1),wd,8);fire(s,x,y,1.75,.36,55,7)
    light('AREA',(0,-3,2),(0,8,1),60,2,(1,.7,.42));fin(s,o,(.1,-1.4,1.65),(0,10,1.35),26)
def wylom(o):
    s=start(47,lambda x,y:.7*noise2(x*.08,y*.08,3)+2.4*np.exp(-((x/6.5)**2+((y-28)/5)**2)),ground('#978a60','#7d704a','#a8966c'),(-.6,-.45,.4),D=190.,hz='#d0b898');st=stone('#cdbf9e',.7);B=s.B;T=tiles('#9a4a33')
    curtain(s,st,[(-46,34),(-26,30),(-8,29)],8,3.2,13,T,14,2.4);curtain(s,st,[(9,29),(27,30),(47,34)],8,3.2,13,T,14,2.4)
    for i in range(210):x=s.rng.normal(0,4.4);y=26+s.rng.normal(0,3.2);k=s.rng.uniform(.25,.95);z=s.z(x,y);a=s.rng.random()*3;box(B,st,x,y,k*1.3,k,z-.3,z+k*s.rng.uniform(.4,1.),a)
    [wallseg(B,st,(q*7.4,29),(q*5.4,29),0,h,2.4,False) for q,h in((-1,5.6),(1,4.6))];smoke(s,1,31,1,16,1.7,'#a89a84',18);house(B,-9,46,8,9,5,0,plaster('#e2d6bc'),T,.2,5);house(B,8,48,8,9,5,0,plaster('#e2d6bc'),T,-.2,5)
    for i,(t,x,y,a,fr) in enumerate((('spear',-2.2,9,-165,1),('axe',.6,10.2,172,3),('spear',3,8.8,165,1),('axe',-.9,14,-175,4),('spear',2.4,14.6,170,3),('spear',-3.6,15,-160,2),('axe',.4,19.5,178,3),('spear',-2,20.4,-175,4))):put(s,t,'west',fr,x,y,a,'#2c4f9e')
    for x,y,a in((-1.6,27,0),(1.,27.6,5),(2.9,26.6,-8),(-3.2,28,8)):put(s,'spear','west',4,x,y,a,'#a8232c')
    fin(s,o,(0,-2.6,2.7),(0,22,4.2),32)
def holyc(o):
    s=start(48,lambda x,y:.7*noise2(x*.06,y*.06,3)+5*ss(50,120,y),GD(),(.6,-.35,.24),hz='#dcb88c',D=300.,hor='#f8cf94',top='#6f92bc',scol=(1,.74,.44));W='#efe6d2'
    for i,(x,y,r) in enumerate(((-9,20,3.),(10,22,3.2),(-4,34,3.2),(18,36,3),(-18,34,3),(6,46,3.4),(-10,54,3))):tent(s.B,x,y,s.z(x,y),r,W,['#a8232c','#d9b56a','#2c4f9e'][i%3])
    def crossf(x,y,h,c='#a8232c'):
        z=s.z(x,y);lathe(s.B,m.wood('#6e4a2a'),x,y,[(.05,z),(.04,z+h)],8);box(s.B,m.cloth(W),x+.75,y,1.4,.02,z+h-1.7,z+h-.2);[box(s.B,m.cloth(c),x+.75,y-.03,w,.03,z+h-a,z+h-b) for w,a,b in((.26,1.6,.3),(1.1,1.08,.82))]
    crossf(-3.8,12,4.6);crossf(4.4,15,5);crossf(0,26,6);crossf(-8,28,5);crossf(12,30,5.4)
    for i,(t,x,y,a) in enumerate((('knight',-2.2,11.5,24),('knight',3.2,13.4,-20),('spear',-5.2,13,30),('spear',-4.4,15.4,25),('spear',6.6,16,-28),('spear',.4,17,4),('axe',1.8,18.4,-6),('bow',-1.8,19,8),('knight',-6,24,20),('spear',5,22,-15),('spear',3.6,23.6,-12))):put(s,t,'west',0,x,y,a,W if i%2 else '#a8232c')
    folk(s,.2,10.4,10,3,tunic='#e6dcc4',cape='#8c1f2b',head='bare',long=.86);s.wood(['olive','palm'],26,(-70,70),(60,140),(6,10));s.grass(16000,.3,'#b8a05a',x=(-26,26),y=(1,40));fin(s,o,(0,-2.8,2.8),(0,20,2.9),32)
def holyj(o):
    s=start(49,lambda x,y:.9*noise2(x*.05,y*.05,3)+5*ss(50,120,y),ground('#d0aa6c','#b8935a','#e0c088'),(-.6,-.35,.24),hz='#e6c08c',D=280.,hor='#fad49a',top='#6f9ac0',scol=(1,.76,.46));K='#2c6a4a'
    for i,(x,y,r) in enumerate(((-10,20,3.2),(10,21,3.2),(-3,35,3.4),(18,36,3),(-19,36,3),(8,48,3.2))):tent(s.B,x,y,s.z(x,y),r,['#1f5a40','#efe4cc','#7a2430'][i%3],['#efe4cc','#c99a3a','#efe4cc'][i%3],r*1.0)
    for x,y,h,c in((-4,12,4.8,K),(4.6,14,5.2,'#1d1a18'),(0,26,6,K),(-9,28,5,'#efe4cc'),(12,30,5.4,K)):z=s.z(x,y);banner(s.B,x,y,z,h,c,1.9,1.2)
    for i,(t,x,y,a) in enumerate((('harch',-2.4,11.4,24),('light',3.2,13,-20),('spear',-5.6,13,30),('spear',-4.6,15.6,25),('bow',6.8,16,-28),('spear',.4,17,4),('spear',1.9,18.4,-6),('bow',-1.8,19,8),('harch',-6,24,20),('light',6,23,-15),('spear',3.4,23.6,-12))):put(s,t,'isl',0,x,y,a,[K,'#efe4cc','#7a2430'][i%3])
    s.wood('palm',34,(-70,70),(30,110),(8,12),lambda x,y,z:abs(x)>14);mosque(s,-26,84,.5,s.z(-26,80),plaster('#efdcbc'),m.gold());minaret(s,-14,82,20,s.z(-14,82),plaster('#efdcbc'),m.gold(),1.4);fin(s,o,(0,-2.8,2.8),(0,20,2.9),32)
def lore(o):
    s=Sc(50,hz='#3a281a',D=90,amb=0.,sp=0.,exp=.55,spp=int(os.environ.get('SPP','36')));_fig.clear();s.fn=lambda x,y:0*x;B=s.B;st=stone('#b8a484',.5);wd=m.wood('#6b4426',.7);dk=m.wood('#4a2e1a',.7);gd=m.gold()
    B.add(m.wood('#7a5636',.3),[(-6,-6,0),(6,-6,0),(6,12,0),(-6,12,0)],[(0,1,2,3)]);box(B,st,0,12.4,13,.8,0,6);[box(B,st,q*6.4,3,.8,20,0,6) for q in(-1,1)];[tube([(6*math.cos(t),y,3.6+2.1*math.sin(t)) for t in np.linspace(0,math.pi,20)],.22,st,n=6) for y in(1,6,11)];B.add(st,[(-6.4,-6,5.8),(6.4,-6,5.8),(6.4,13,5.8),(-6.4,13,5.8)],[(3,2,1,0)])
    [window(B,x,12,1.7,1.2,2.8,0,None,True,stone('#d2c0a0',.3),m.flat('#ffe8bc',.5,0.,9.)) for x in(-1.1,1.1)]
    for q in(-1,1):
        for lv in range(5):
            box(B,dk,q*4.3,11.5,2.8,.7,.3+lv*.72,.36+lv*.72);x=q*4.3-1.3
            while x<q*4.3+1.25:w=s.rng.uniform(.06,.16);h=s.rng.uniform(.38,.58);box(B,m.leather(['#7a2a24','#4a3a26','#2f4a3a','#8a6a34','#3a3a5a'][int(s.rng.integers(5))],.5),x+w/2,11.4,w*.92,.42,.36+lv*.72,.36+lv*.72+h);x+=w
        [box(B,dk,q*4.3+u,11.5,.09,.75,0,3.9) for u in(-1.4,1.4)]
    box(B,wd,0,5.6,3.8,1.5,.92,1.02);[box(B,dk,x,y,.14,.14,0,.92) for x in(-1.7,1.7) for y in(5.,6.2)];pg=m.flat('#efe2c0',.8)
    for x,y,a in((-.9,5.4,.15),(.5,5.7,-.2)):
        [B.add(pg,[(*rot((x+q*u,y+v),a,(x,y)),1.04+.07*math.sin(u*7.)) for u in np.linspace(0,.42,6) for v in(-.3,.3)],[(i*2,i*2+1,i*2+3,i*2+2) if q<0 else(i*2+2,i*2+3,i*2+1,i*2) for i in range(5)],None,True) for q in(-1,1)];[box(B,m.flat('#4a2e1a',.9),*rot((x+q*.22,y-.22+l*.055),a,(x,y)),.28,.012,1.115,1.118,a) for q in(-1,1) for l in range(8)]
    c=np.array([1.55,5.6,1.62]);[tube([c+(np.array([math.cos(t),0,math.sin(t)]) if k==0 else np.array([0,math.cos(t),math.sin(t)]) if k==1 else np.array([math.cos(t),math.sin(t),.0]) if k==2 else np.array([math.cos(t),math.sin(t)*.92,math.sin(t)*.4]))*.34 for t in np.linspace(0,6.283,40)],.014,gd,n=6) for k in range(4)];rev([(.001,-.06),(.06,0),(.001,.06)],c,(0,0,1),gd,14);rev([(.16,0),(.04,.06),(.03,.22),(.05,.25)],c-np.array([0,0,.6]),(0,0,1),gd,16)
    for x,y in((-1.7,5.7),(.0,6.1),(1.,5.1)):rev([(.045,0),(.045,.22),(.001,.22)],(x,y,1.02),(0,0,1),m.flat('#efe4c8',.6),12);fire(s,x,y,1.25,.13,16,4)
    [lathe(B,m.flat(c_,.1),x,5.2+.1*i,[(.07,1.02),(.10,1.1),(.03,1.24),(.035,1.34)],14) for i,(x,c_) in enumerate(((-1.4,'#2f6a5a'),(-1.18,'#7a2a34'),(1.12,'#2c4f7e')))]
    rd={'upperarm01.L':(.3,-.6,-1),'lowerarm01.L':(-.3,-1,.0),'upperarm01.R':(-.3,-.7,-1),'lowerarm01.R':(.3,-1,-.05)};folk(s,-.9,7.,5,5,tunic='#4a3a30',aim=rd,long=.86,head='bare',beard='#b9b3a8',sex='male',old=.8);folk(s,.7,7.2,-8,2,tunic='#7a2430',aim=rd,long=.86,head='cap',sex='male',beard='#5a3a22');folk(s,2.8,6.6,-70,0,tunic='#2f5b6a',long=.86,head='turban',sex='male',beard='#1d140f');folk(s,-3.2,8.6,60,3,tunic='#8a6a34',long=.86,sex='male',head='bare')
    light('AREA',(0,11.6,3.4),(0,4,1),160,2.4,(1,.88,.66));light('AREA',(-2,-3,4),(0,6,1.2),150,3,(1,.74,.48));light('AREA',(4,2,4),(0,6,1.2),50,2,(.7,.8,1));fin(s,o,(.2,-.9,2.25),(0,6.4,1.45),30)
def tytul(o):
    # Obraz tytułowy: hufiec pod chorągwiami na wzgórzu, świt za plecami.
    s=start(77,lambda x,y:1.5*np.exp(-((y-13)/9)**2)+.4*noise2(x*.08,y*.08,3)+9*ss(70,190,y)*(.6+.5*noise2(x*.012,y*.012,2)),ground('#7d8444','#5c6833','#a89058'),(.45,.5,.26),hz='#e0b088',D=210.,top='#4a6a9c',hor='#ffc878',cloud=.85,ccol='#ffcf98',cdark='#8a6a7a',scol=(1,.72,.42),sp=6.)
    L=(('knight','west',0.2,8.2,8,0,'#a8232c'),('knight','west',3.3,9.4,-14,2,'#2c4f9e'),('knight','rus',-3.0,9.6,16,1,'#2f7a5a'),('spear','west',-5.6,8.6,12,0,'#a8232c'),('spear','rus',5.9,8.8,-14,0,'#d9a336'),('axe','nord',7.6,10.2,-18,0,'#2c4f9e'),('spear','west',-7.4,10.4,14,0,'#6a2f7a'),('knight','west',1.6,12.6,-4,3,'#d9a336'),('knight','rus',-1.6,12.8,6,4,'#a8232c'),('light','isl',6.6,13.4,-10,1,'#2f9a96'),('light','west',-6.2,13.6,10,2,'#3f7a4a'))
    for t,c,x,y,a,fr,col in L:put(s,t,c,fr,x,y,a,col)
    for i in range(16):x=-11+i*1.45+s.rng.uniform(-.3,.3);y=16+s.rng.uniform(0,3);put(s,'spear',['west','rus'][i%2],0,x,y,s.rng.uniform(-10,10),['#a8232c','#2c4f9e','#d9a336','#3f7a4a','#6a2f7a'][i%5])
    for x,y,h,c in((-4.4,10.8,6.4,'#a8232c'),(-1.1,14.6,7.4,'#efe4cc'),(2.4,11.2,6.8,'#2c4f9e'),(5.2,14.2,7.2,'#d9a336'),(-8.2,14.6,6.6,'#2f7a5a'),(9.,15.2,6.8,'#6a2f7a'),(-10.6,18,7.,'#d9a336'),(.8,18.4,8.,'#a8232c')):banner(s.B,x,y,s.z(x,y),h,c,2.3,1.5)
    s.grass(36000,.4,'#b09a50',x=(-22,22),y=(1,40));light('AREA',(-5,-4,6),(0,9,2),900,6,(1,.82,.62));fin(s,o,(-1.6,-3.2,1.5),(-1.6,11,3.5),30)
if __name__=='__main__':
    A='dwor,targ,pole,pozar,klasztor,sztorm,las,zima,droga,zaraza,najazd,oboz,port,kopalnia,glod,podkop,wylom,holyc,holyj,lore'.split(',');L=sys.argv[2].split(',') if len(sys.argv)>2 else A
    for i in L:
        f=f'{sys.argv[1]}/{i}.png'
        if os.path.exists(f):continue
        t=time.time()
        import stage;stage.KEEP=False;stage.reset(*((1440,900) if i=='tytul' else (960,528)));stage.KEEP=True;build3._tree.clear();_fig.clear()
        try:globals()[i](f);print(i,round(time.time()-t,1),flush=True)
        except Exception:
            import traceback;traceback.print_exc();sys.stderr.flush()
