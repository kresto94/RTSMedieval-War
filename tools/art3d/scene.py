# Widoki 20 stolic: python scene.py <katalog> [id,...]. Układ własny, oparty na ogólnie znanej topografii miast.
import sys,os,time;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from build3 import *;import build3;from stage import *
W_,H_=960,528
_ship=build3.ship
def ship(B,x,y,z,s,*a,**k):_ship(B,x*1.15,y+4,z,s*.62,*a,**k)
S=None
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
class Sc:
    def __init__(s,seed,hz='#d8cdb8',D=1100.,sun=(-.75,-.35,.42),scol=(1,.80,.55),sp=4.6,top='#4f86c0',hor='#ecd9b4',cloud=.5,amb=.75,exp=.25,ccol='#fff2dc',cdark='#9f9ba6',px=(W_,H_),spp=int(os.environ.get('SPP','30'))):
        s.sc=reset(*px,spp,False,exp);build3._tree.clear();s.rng=np.random.default_rng(seed);s.B=Batch();s.seed=seed;s.hz,s.D=hz,D;d=sky(sun,top,hor,cloud,ccol,cdark,amb,seed*.37);light('SUN',tuple(d*100),(0,0,0),sp,c=scol,angle=.012);s.sun=d
    def ter(s,fn,mat,x=(-260,260),y=(-6,420),n=(300,260),p=2.):s.fn=fn;return terrain(fn,x[0],x[1],y[0],y[1],n[0],n[1],mat,p)
    def z(s,x,y):return float(s.fn(np.array([float(x)]),np.array([float(y)]))[0])
    def water(s,c='#1f4a52',z=0.,w=.35,r=.07):
        v=[(-3000,-60,z),(3000,-60,z),(3000,6000,z),(-3000,6000,z)];me=mesh_(v,[(0,1,2,3)],water(c,w,r))
    def mount(s,y0,h,seed,snow=None,c='#7f7a72',w=2600,depth=900,base=-20,sc=.0016):
        terrain(lambda x,y:base+h*(noise2(x*sc,y*sc,seed,7,True)**2.0)*ss(0,.35,(y-y0)/depth)*1.6,-w,w,y0,y0+depth,420,150,rockm(c,snow))
    def hills(s,y0,h,seed,mat,w=1600,depth=700,sc=.0024,base=-6):
        return terrain(lambda x,y:base+h*noise2(x*sc,y*sc,seed,4)*ss(0,.4,(y-y0)/depth),-w,w,y0,y0+depth,300,90,mat)
    def wood(s,kind,n,x,y,h,cond=None,c=None):
        for _ in range(n):
            X,Y=s.rng.uniform(*x),s.rng.uniform(*y);z=s.z(X,Y)
            if z<.6 or cond and not cond(X,Y,z):continue
            plant(kind if isinstance(kind,str) else kind[int(s.rng.integers(len(kind)))],X,Y,z-.2,s.rng.uniform(*h),s.rng,c)
    def grass(s,n=16000,h=.42,c='#7d8c3e',x=(-26,26),y=(1,60),mask=None):grass(s.fn,x[0],x[1],y[0],y[1],n,s.rng,h,c,mask)
    def cam(s,p,t,lens=34):camera((p[0],p[1]-36,p[2]+13),(t[0],t[1],t[2]-5),lens*.98)
    def dress(s):
        """Krzewy, kępy i kamienie: teren ma wyglądać na zarośnięty, nie wykoszony."""
        H=[(o.location.x,o.location.y) for o in ()];tr=getattr(s,'bush',('oak',420,'#5d6f34'))
        if tr:s.wood(tr[0],tr[1],(-150,150),(12,175),(1.1,3.4),None,tr[2])
        rk=rockm('#8b8478')
        for _ in range(90):
            x,y=s.rng.uniform(-90,90),s.rng.uniform(5,110);z=s.z(x,y);k=s.rng.uniform(.3,1.1)
            if z>.2:lathe(s.B,rk,x,y,[(k,z-.4),(k*.9,z+k*.35),(k*.45,z+k*.7),(.01,z+k*.75)],7,s.rng.random()*3)
    def go(s,out):s.dress();s.B.done();haze(s.hz,s.D*1.7);render(out)
def mesh_(v,f,mt):
    me=bpy.data.meshes.new('q');me.from_pydata(v,[],f);me.materials.append(mt);o=bpy.data.objects.new('q',me);bpy.context.scene.collection.objects.link(o);return o
def quarter(s,pts,wall,roof,k=1.,kind='h',a=None,glow=None,frame=None):
    r=s.rng
    for x,y in pts:
        z=min(s.z(x-2,y-2),s.z(x+2,y-2),s.z(x,y));w=r.uniform(4.4,6.6)*k;d=r.uniform(6,9)*k;q=(r.uniform(-.45,.45)+(1.57 if r.random()<.4 else 0)) if a is None else a+r.uniform(-.12,.12);wl=wall[int(r.integers(len(wall)))];rf=roof[int(r.integers(len(roof)))]
        if kind=='f':flathouse(s.B,x,y,w*1.1,d*.9,r.uniform(3.2,6.4)*k,z,wl,q,r.random()<.7,frame,glow if r.random()<.4 else None)
        else:house(s.B,x,y,w,d,r.uniform(2.9,4.8)*k*(1 if kind=='h' else .72),z,wl,rf,q,w*(.62 if kind=='h' else .85),True,kind=='h' and r.random()<.6,glow if r.random()<.35 else None,frame)
def cluster(s,cx,cy,rx,ry,n,sep=7.4,cond=None):
    P=[]
    for _ in range(n*30):
        if len(P)>=n:break
        a=s.rng.random()*6.283;q=math.sqrt(s.rng.random());x,y=cx+math.cos(a)*rx*q,cy+math.sin(a)*ry*q
        if s.z(x,y)<.8 or cond and not cond(x,y) or any(math.dist((x,y),p)<sep for p in P):continue
        P.append((x,y))
    return sorted(P,key=lambda p:-p[1])
def curtain(s,mat,P,h=6,tw=2.6,th=10,roof=None,n=14,t=1.6,mer=True,pt=False,skip=()):
    for i in range(len(P)-1):
        if i in skip:continue
        p,q=P[i],P[i+1];k=max(1,int(math.dist(p,q)/9))
        for j in range(k):a=(p[0]+(q[0]-p[0])*j/k,p[1]+(q[1]-p[1])*j/k);b=(p[0]+(q[0]-p[0])*(j+1)/k,p[1]+(q[1]-p[1])*(j+1)/k);z=min(s.z(*a),s.z(*b));wallseg(s.B,mat,a,b,z-4,h+4,t,mer,pt)
    for p in P:z=s.z(*p);tower(s.B,mat,*p,tw,z-3,th+3,roof,n,tw*2.2,mer,2)
def gate(s,mat,x,y,w,h,a=0.,roof=None):
    z=s.z(x,y);box(s.B,mat,x,y,w*1.9,5,z-2,z+h,a);window(s.B,x,y-2.5,z,w,h*.66,a,(x,y),True,m.wood('#5e3f24'),m.wood('#4a2f1a',.6));merlons(s.B,mat,rot((x-w*.95,y-2.3),a,(x,y)),rot((x+w*.95,y-2.3),a,(x,y)),z+h,.8,.95,.4)
G1=lambda:ground('#76843d','#53632c','#94835a');GD=lambda:ground('#a38a58','#8a7446','#b99d6a',rock='#a48f70');GN=lambda:ground('#6d7844','#4c5a34','#857a5c',rock='#77736c')
def pol(o):
    s=Sc(3);f=lambda x,y:-3.2+3.8*ss(26,40,y+6*np.sin(x*.03))+24*np.exp(-(((x-8)/62)**4+((y-120)/46)**4))+2.2*noise2(x*.03,y*.03,1)+ (3.6*ss(9,1,y-.12*np.abs(x)))
    s.ter(f,G1());s.water('#234a4f');s.hills(420,60,3,G1());st=stone('#d2c6aa',.8);T=tiles('#9a4a33');lg=logs();th=thatch();lp=logs('#8d6540');S_=lambda x,y:s.z(x,y)
    church(s.B,-6,128,8.2,S_(-6,120),st,T,.42,2,True,True,True,2.6,None,stone('#e6dcc4',.6));church(s.B,34,120,4.4,S_(34,116),st,T,-.3,1);lathe(s.B,st,56,112,[(5.2,S_(56,112)-3),(5.2,S_(56,112)+7)],24);cone(s.B,T,56,112,5.2,S_(56,112)+7,5);tower(s.B,st,-46,112,4,S_(-46,112)-4,20,T,0,8,True,3)
    quarter(s,cluster(s,10,112,44,14,14),[lp,plaster('#e2d6bc')],[T,thatch('#a08048')],1.);P=[(-62,100),(-46,86),(-22,80),(6,78),(34,80),(58,86),(72,102)];curtain(s,st,P[:3],5,2.8,10,T);curtain(s,st,P[4:],5,2.8,10,T)
    for i in(2,3):palis(s.B,m.wood('#6e4e30'),P[i],P[i+1],S_(6,78)-3,6.5,.42,s.rng)
    quarter(s,cluster(s,-62,58,44,11,13,8)+cluster(s,62,58,40,10,12,8),[lg],[th,thatch('#9a7c42')],1.,'t');[ship(s.B,x,y,.0,k,a,None,kind='kog') for x,y,k,a in((-14,24,6,.2),(24,29,5,-.2))];ship(s.B,-34,30,0,9,.15,'#e6d8b8','#a3202e','kog')
    s.wood(['oak','birch'],150,(-240,240),(50,330),(8,14),lambda x,y,z:abs(x)>78 or y>170);s.wood(['oak','birch'],26,(-76,76),(44,78),(6,10));s.wood('oak',9,(-60,60),(84,150),(6,9));s.grass(26000,.55);s.wood('birch',5,(-40,-18),(6,14),(9,12));banner(s.B,-46,112,S_(-46,112)+27,7,'#b3202f',5,3);s.cam((0,-4,9.),(0,100,19.5),30);s.go(o)
def hre(o):
    s=Sc(5,sun=(.7,-.4,.4));f=lambda x,y:-3+6.5*ss(38,52,y-5*np.sin(x*.025))+3*noise2(x*.02,y*.02,2)+6*ss(12,1,y+.18*x)+10*ss(80,170,y)
    s.ter(f,G1());s.water('#28484a');s.hills(420,130,7,ground('#5c7040','#425531','#7d7a50'));st=stone('#b4715a',.8);s2=stone('#c9bda0',.8);T=tiles('#5f6670',.4,.5);R=tiles('#9c4b34');pl=plaster('#e6dcc4')
    church(s.B,-34,112,8.6,s.z(-34,104),s2,T,.35,2,True,True,True,2.7);x,y=26,96;z=s.z(x,y-6);box(s.B,s2,x,y,46,15,z-3,z+12);gable(s.B,T,s2,x,y,15,46,z+12,9,math.pi/2);arcade(s.B,s2,x,y-7.5,42,z+6.2,11,3.8,.6,0,None,st);arcade(s.B,s2,x,y-7.5,42,z+1,7,3.2,.4,0,None,st);tower(s.B,s2,x+30,y,5.4,z-3,25,T,0,10,True,4);tower(s.B,s2,x-26,y-2,3.8,z-3,17,T,14,9)
    curtain(s,s2,[(-86,72),(-60,62),(-30,59),(0,58),(30,59),(62,62),(90,74)],5.6,2.9,11,R);quarter(s,cluster(s,0,76,70,9,16,8),[pl,plaster('#d9c39c')],[R],1.);quarter(s,cluster(s,60,132,60,30,16,9),[pl],[R],1.1);[ship(s.B,x,30,.0,k,a,c,kind='kog') for x,k,a,c in((-30,8,.1,'#e8d9b0'),(20,9,-.1,'#d9b450'))]
    s.wood('oak',110,(-240,240),(110,330),(9,15),lambda x,y,z:abs(x)>92 or y>180);s.grass(24000,.55);banner(s.B,56,96,s.z(56,96)+38,7,'#e2b53c',5.5,3.4);s.cam((0,-4,11.5),(0,92,17),30);s.go(o)
def fra(o):
    s=Sc(8,sun=(-.6,-.4,.36),scol=(1,.78,.52));isl_=lambda x,y:np.exp(-(((x)/74)**6+((y-74)/26)**4));f=lambda x,y:-4+8.4*isl_(x,y)+7*ss(128,146,y)+2.4*noise2(x*.03,y*.03,4)+6.5*ss(11,1,y-.14*x)+30*ss(300,420,y)*np.exp(-((x-90)/90)**2)
    s.ter(f,G1());s.water('#2c5154');s.hills(420,70,5,G1());st=stone('#dccfae',.8);T=tiles('#5c6672',.4,.5);R=tiles('#a5563c');pl=plaster('#ece0c6')
    church(s.B,34,82,7.4,s.z(34,76),st,T,.5,2,True,True,True,2.8,None,stone('#efe5cc',.6));x,y=-34,80;z=s.z(x,y);tower(s.B,st,x,y,7,z-3,27,T,18,14,True,4);box(s.B,st,x-19,y+2,20,12,z-3,z+11);gable(s.B,T,st,x-19,y+2,12,20,z+11,8,math.pi/2);arcade(s.B,st,x-19,y-4,17,z+5,5,3.6)
    curtain(s,st,[(-70,70),(-58,58),(-34,53),(-7,52)],5,2.6,10,T);curtain(s,st,[(9,52),(36,53),(60,58),(72,70)],5,2.6,10,T);gate(s,st,1,52.5,5,11);quarter(s,cluster(s,4,70,62,12,18,7.6,lambda x,y:abs(x-1)>5),[pl,plaster('#dcc49c')],[R,T],1.)
    for i in range(7):yb=45-i*6.6;zz=5.6;box(s.B,st,1,yb,6,6.8,zz-1.1,zz+.1);[wallseg(s.B,st,(1+q*2.8,yb-3.4),(1+q*2.8,yb+3.4),zz,1.,.4,False) for q in(-1,1)];box(s.B,st,1,yb+3.3,6.6,1.9,-5,zz-.8)
    quarter(s,cluster(s,0,152,150,14,30,9),[pl],[R,T],1.1);church(s.B,92,330,7,s.z(92,322),st,T,.2,1);ship(s.B,-34,30,0,9,.2,'#e8dcc0','#2c4f9e','kog');ship(s.B,40,27,0,6,-.1,None,kind='kog')
    s.wood(['oak','oak','cyp'],70,(-240,240),(150,330),(9,14));s.grass(24000,.55);banner(s.B,-34,80,z+40,7,'#2c4f9e',5.5,3.4);s.cam((-6,-4,12.5),(0,84,15),29);s.go(o)
def eng(o):
    s=Sc(9,hz='#cfcfca',D=900,sun=(-.6,-.5,.40),scol=(1,.86,.68),hor='#dcd8c8',cloud=.75);f=lambda x,y:-3.4+7*ss(42,54,y-4*np.sin(x*.03))+2.4*noise2(x*.02,y*.02,4)+5.5*ss(10,1,y+.16*x)
    s.ter(f,G1());s.water('#3a5452');s.hills(420,50,6,G1());st=stone('#e4dcc6',.9);s2=stone('#bdb49c',.7);T=tiles('#6a5a48');th=thatch();fr=plaster('#e4d8bc');x,y=16,88;z=s.z(x,y)
    prism(s.B,st,[(x-17,y-15),(x+17,y-15),(x+17,y+15),(x-17,y+15)],z-3,z+25)
    for u,v in((-17,-15),(17,-15),(17,15),(-17,15)):tower(s.B,st,x+u,y+v,3.4,z-3,33,m.steel('#7f8a90',.5),0,3.4,True,4)
    for q in range(6):box(s.B,st,x-14+q*5.6,y-15.3,1.2,1,z-3,z+24)
    for r_,h in((4,2.6),(11,3.4),(18,3.4)):arcade(s.B,st,x,y-15.2,30,z+r_,5,h,.36)
    [merlons(s.B,st,(x-14,y+q*14.6),(x+14,y+q*14.6),z+25,1.2,1.4,.7) for q in(-1,1)];curtain(s,s2,[(-42,74),(-20,62),(12,59),(44,61),(62,74)],5,2.8,9,None);quarter(s,cluster(s,-78,78,44,16,18,8)+cluster(s,-20,122,90,22,16,9),[fr,logs()],[th,T],1.,'t');church(s.B,-68,128,7,s.z(-68,120),s2,T,.5,1,spire=5)
    for i in range(16):box(s.B,m.wood('#6e4e30',.4),-150+i*7,51-i*.0,7,4,2.4,2.9);[lathe(s.B,m.wood('#5a3f26'),-150+i*7+q,50,[(.35,-4),(.3,2.6)],8) for q in(-2,2)]
    ship(s.B,-26,33,0,10,.12,'#e6dcc0','#b03a2a');ship(s.B,46,39,0,8,-.2,None);ship(s.B,-70,42,0,7,.05,'#d9c890','#6b7f86','kog');s.wood('oak',80,(-240,240),(110,330),(9,14),lambda x,y,z:abs(x)>70 or y>150);s.grass(24000,.55);banner(s.B,33,73,z+36,7,'#b3202f',5.5,3.4);s.cam((0,-4,10.5),(0,86,17),30);s.go(o)
def sco(o):
    s=Sc(12,hz='#c4c8c8',D=850,sun=(-.8,-.2,.30),scol=(1,.78,.55),hor='#e6d3b6',top='#5b7f9e',cloud=.8);f=lambda x,y:1+4*noise2(x*.02,y*.02,3)+44*np.exp(-(((x-18)/42)**6+((y-150)/34)**6))*(.92+.12*noise2(x*.08,y*.08,5))+22*ss(-120,40,-(x-60)*.0+x)*0+18*np.exp(-(((x-86)/60)**2+((y-160)/40)**2))
    s.ter(f,ground('#75793f','#5a5f33','#8d6f4a',rock='#6f6a62',slope=.70),n=(420,340),p=1.6);s.mount(500,340,4,None,'#6f7368');st=stone('#a59c8a',.8);T=tiles('#5e5a54',.4,.5);th=thatch('#94804c');Z=s.z;x,y=18,150;z=Z(x,y)
    P=[(-14,136),(0,126),(18,122),(38,124),(50,136)];curtain(s,st,P,6,3.2,10,None);tower(s.B,st,24,152,7,z-2,24,T,0,9,True,4);box(s.B,st,4,150,20,11,z-2,z+9);gable(s.B,T,st,4,150,11,20,z+9,7,math.pi/2);arcade(s.B,st,4,144.5,17,z+4,4,3);church(s.B,42,152,3.4,Z(42,150),st,T,.4,0,True,False,False)
    quarter(s,cluster(s,62,74,40,16,13,9)+cluster(s,-56,66,42,14,13,9),[stone('#8f877a',.5),plaster('#c9bda0')],[th],1.,'t');s.wood('pine',130,(-240,240),(100,330),(9,17),lambda x,y,z:abs(x-20)>66);s.wood('birch',14,(-80,90),(34,100),(8,11),c='#a8a044')
    for _ in range(26):a,b=s.rng.uniform(-30,30),s.rng.uniform(8,60);r_=s.rng.uniform(.5,1.6);lathe(s.B,rockm('#7c766c'),a,b,[(r_,Z(a,b)-.5),(r_*.9,Z(a,b)+r_*.4),(r_*.4,Z(a,b)+r_*.8),(.01,Z(a,b)+r_*.85)],9)
    s.grass(34000,.6,'#8c8044');banner(s.B,24,152,z+33,7,'#e0a33a',5.5,3.4);s.cam((0,-4,7.5),(6,140,34),30);s.go(o)
def den(o):
    s=Sc(14,hz='#cfd4d0',D=1000,sun=(.7,-.3,.32),scol=(1,.80,.56),hor='#eedcb8');f=lambda x,y:-3+7*ss(58,74,y+8*np.sin(x*.022))+3*noise2(x*.02,y*.02,4)+6*ss(9,1,y-.2*x)+8*ss(90,200,y)
    s.ter(f,GN());s.water('#2a5560',w=.5);s.hills(420,46,5,G1());st=stone('#c3b496',.7);wd=logs('#7a5636');T=tiles('#5b4634',.3,.4);th=thatch();church(s.B,18,112,7,s.z(18,104),st,T,.45,2,True,True,False,3.6)
    for x,y,a in((-52,92,.35),(-88,106,-.3),(72,96,-.35)):z=s.z(x,y);house(s.B,x,y,9,30,4,z,wd,th,a+1.2,8)
    quarter(s,cluster(s,-20,86,90,8,14,8.6),[wd,logs('#8a6a48')],[th,T],1.,'t')
    for i in range(12):box(s.B,m.wood('#6e4e30',.4),-6+i*.0,70-i*3.4,4,3.4,1.2,1.7);[lathe(s.B,m.wood('#5a3f26'),-6+q,70-i*3.4,[(.3,-4),(.26,2.3)],8) for q in(-2,2)]
    ship(s.B,-32,30,0,14,.35,'#e8dcc0','#a8232c');ship(s.B,24,40,0,12,-.25,None);ship(s.B,46,30,0,12,.5,'#c94a4a','#efe6d2');ship(s.B,-78,52,0,10,.1,None);s.wood(['oak','birch'],100,(-240,240),(110,330),(8,14),lambda x,y,z:abs(x)>50 or y>150);s.grass(20000,.6);banner(s.B,-52,92,s.z(-52,92)+10,9,'#a8232c',5,3.2);s.cam((0,-4,9.5),(0,90,13),30);s.go(o)
def nor(o):
    s=Sc(15,hz='#c2ccd4',D=1500,sun=(-.7,-.3,.30),scol=(1,.80,.58),hor='#ecd8bc',top='#4b7fae',cloud=.55);f=lambda x,y:-4+8*ss(66,84,y+10*np.sin(x*.02+1))*(1-.0*x)+3*noise2(x*.02,y*.02,4)+6.5*ss(9,1,y+.2*x)+70*ss(110,260,np.abs(x)+.35*(y-80))*ss(60,140,y)
    s.ter(f,GN(),n=(340,300));s.water('#1f4656',w=.5);s.mount(480,620,9,190,'#62645f');st=stone('#8f9088',.8);wd=logs('#5e4630');T=tiles('#4e4238',.3,.4);sod=m.cloth('#66753a',rough=.95);church(s.B,14,118,6.4,s.z(14,110),st,T,.35,1,True,True,False,4.4);quarter(s,cluster(s,-14,96,70,12,20,8.6),[wd,logs('#7a5636')],[ground('#66753a','#4d5e2a','#7d7a48'),T],1.,'t')
    for x,y,a in((-50,104,.5),(52,102,-.5)):house(s.B,x,y,9,28,4,s.z(x,y),wd,T,a+1.2,8)
    for q in range(10):box(s.B,m.wood('#6e4e30',.4),4,80-q*3.4,4,3.4,1.2,1.7);[lathe(s.B,m.wood('#5a3f26'),4+u,80-q*3.4,[(.3,-4),(.26,2.3)],8) for u in(-2,2)]
    ship(s.B,-28,32,0,15,.3,'#e8dcc0','#2b6476');ship(s.B,40,44,0,12,-.3,'#2b6476','#e8dcc0');ship(s.B,-70,58,0,11,.1,None);s.wood('pine',190,(-240,240),(84,330),(9,18),lambda x,y,z:z>9);s.grass(18000,.6);banner(s.B,-50,104,s.z(-50,104)+10,9,'#2b6476',5,3.2);s.cam((0,-4,9.5),(0,100,20),29);s.go(o)
def swe(o):
    s=Sc(16,hz='#cdd2cc',D=1000,sun=(-.75,-.3,.26),scol=(1,.74,.46),hor='#f0d3a0',top='#5583ac');mb=lambda x,y,a,b,r,h:h*np.exp(-((((x-a)**2+(y-b)**2))/r**2)**1.5);f=lambda x,y:1.6+3*noise2(x*.015,y*.015,4)+mb(x,y,-58,96,17,12)+mb(x,y,-22,104,17,13)+mb(x,y,16,112,18,13)
    s.ter(f,ground('#7b8a40','#5c6c30','#978652'));s.hills(420,60,5,ground('#4a5c36','#3c4c2e','#66693f'));wd=logs('#6a4a2e');T=tiles('#594434',.3,.4);gd=m.gold();x,y=62,92;z=s.z(x,y)
    for i in range(4):w=22-i*5.4;zz=(0,10,18,24.5)[i];a=.35;box(s.B,wd,x,y,w,w*1.35,z+zz-1,z+zz+(7 if not i else 5),a);gable(s.B,T,wd,x,y,w,w*1.35,z+zz+(6.6 if not i else 4.6),w*.42,a,(x,y),o=1.);[window(s.B,x+u*w,y-w*.675,z+zz+1.4,1.2,2.6,a,(x,y),True,gd) for u in(-.28,0,.28)]
    cone(s.B,T,x,y,2.4,z+31,9,8);cross(s.B,x,y,z+39.6,1.6);house(s.B,-86,74,11,38,4.4,s.z(-86,74),wd,thatch(),1.2,9);quarter(s,cluster(s,6,74,48,11,11,9)+cluster(s,-60,134,70,14,12,9),[wd,logs('#7d5a3a')],[thatch(),T],1.,'t')
    for q in range(9):a=q*13-60;b=44+4*math.sin(q);h=s.rng.uniform(2.6,4.2);box(s.B,rockm('#8a857a'),a,b,1.5,.6,s.z(a,b)-1,s.z(a,b)+h,.2)
    s.wood(['pine','birch'],170,(-240,240),(110,330),(9,17),lambda x,y,z:abs(x)>110 or y>160);s.grass(38000,.6);banner(s.B,-86,74,s.z(-86,74)+13,8,'#4f97cc',5,3.2);s.cam((0,-4,7.5),(0,96,15),30);s.go(o)
def hun(o):
    s=Sc(17,sun=(.7,-.35,.36),scol=(1,.80,.52));f=lambda x,y:-3.6+6.5*ss(58,74,y-6*np.sin(x*.02))+34*np.exp(-(((x-12)/62)**4+((y-150)/38)**4))+3*noise2(x*.03,y*.03,3)+6.5*ss(9,1,y-.16*x)
    s.ter(f,ground('#83883f','#5f6d30','#a08c58',rock='#a59a84',slope=.72),n=(360,300));s.water('#2f5a58');s.hills(420,170,8,ground('#64753f','#4b5d33','#878153'));st=stone('#dccbA4'.lower(),.8);T=tiles('#a3502f');pl=plaster('#ece0c4');Z=s.z
    church(s.B,-14,154,8,Z(-14,146),st,T,.35,2,True,True,True,2.6);x,y=40,146;z=Z(x,y);box(s.B,st,x,y,28,13,z-4,z+13);gable(s.B,T,st,x,y,13,28,z+13,8,math.pi/2);arcade(s.B,st,x,y-6.5,24,z+6,7,4,.6);tower(s.B,st,62,142,5,Z(62,142)-5,24,T,0,9,True,3);curtain(s,st,[(-54,140),(-38,122),(-10,114),(20,113),(48,118),(74,136)],6,3,11,T);quarter(s,cluster(s,-40,86,80,9,18,8.4)+cluster(s,72,88,40,10,10,8.6),[pl,plaster('#dcc49c')],[T,thatch()],1.)
    ship(s.B,-26,32,0,9,.1,'#e8dcc0','#4d7a3a','kog');ship(s.B,36,42,0,7,-.2,None,kind='kog');s.wood(['oak','oak','cyp'],90,(-240,240),(84,330),(8,14),lambda x,y,z:abs(x-10)>84);s.grass(24000,.55);banner(s.B,62,142,Z(62,142)+31,7,'#b3202f',5.5,3.4);s.cam((0,-4,9.5),(0,120,25),30);s.go(o)
def ruscath(s,x,y,k,z,st,gd,a=0.):
    B=s.B;c=(x,y);box(B,st,x,y,30*k,24*k,z-3,z+15*k,a)
    for i in range(5):px,py=rot((x-12*k+i*6*k,y-12*k),a,c);lathe(B,st,px,py,[(3*k,z+14.8*k),(2.3*k,z+16.6*k),(1.1*k,z+17.7*k),(.05,z+18*k)],16)
    arcade(B,st,x,y-12*k,29*k,z+8.5*k,5,4.4*k,.36,a,c);arcade(B,st,x,y-12*k,29*k,z+1,5,5*k,.44,a,c)
    for i in range(6):px,py=rot((x-15*k+i*6*k,y-12*k),a,c);box(B,st,px,py,.8*k,.8*k,z-2,z+14.6*k,a)
    for u,v,r,h in((0,0,4.1,29),(-8,-4.6,2.5,23.6),(8,-4.6,2.5,23.6),(-8,5,2.4,24),(8,5,2.4,24),(-13,-8,1.7,20),(13,-8,1.7,20),(-13,8,1.7,20),(13,8,1.7,20),(0,-9,1.8,21)):
        px,py=rot((x+u*k,y+v*k),a,c);prism(B,st,ngon(px,py,r*k,16),z+14*k,z+h*k);[window(B,px,py-r*k*.985,z+(h-5.2 if r>2 else h-3.6)*k,r*.24*k,(4 if r>2 else 2.6)*k,i*math.pi/4,(px,py)) for i in range(8)];dome(B,gd,px,py,r*1.12*k,z+h*k,.82,onion=True);cross(B,px,py,z+(h+r*1.6)*k,1.5*k)
def rus(o):
    s=Sc(18,hz='#dccfb8',D=1200,sun=(-.7,-.35,.32),scol=(1,.78,.48),hor='#f2d8a4');f=lambda x,y:-3+5*ss(48,60,y+5*np.sin(x*.03))+27*ss(80,112,y+.0006*x*x)+3*noise2(x*.03,y*.03,4)+6*ss(9,1,y+.2*x)
    s.ter(f,ground('#7b8840','#586a30','#a08d5c',slope=.6),n=(340,300));s.water('#2b5054');s.hills(420,60,8,G1());wh=plaster('#efe6d4');gd=m.gold('#e6b040',.2);wd=logs();T=tiles('#6b4a30',.3,.4);Z=s.z;ruscath(s,-8,150,1.15,Z(-8,140),wh,gd,.18);ruscath(s,60,148,.55,Z(60,144),wh,gd,-.2)
    P=[(-104,124),(-70,118),(-36,115),(0,114),(36,115),(72,118),(106,124)]
    for i in range(6):p,q=P[i],P[i+1];z=min(Z(*p),Z(*q));wallseg(s.B,logs('#7a5636'),p,q,z-5,10.5,2.4,False);gable(s.B,T,wd,(p[0]+q[0])/2,(p[1]+q[1])/2,3.4,math.dist(p,q),z+5.5,1.6,math.atan2(q[1]-p[1],q[0]-p[0])+math.pi/2)
    for p in P:tower(s.B,logs('#8a6240'),*p,3.4,Z(*p)-4,14,T,0,8,False,2)
    tower(s.B,wh,18,113,4.6,Z(18,113)-5,18,None,0,8,True,2);dome(s.B,gd,18,113,2.6,Z(18,113)+15,1.,onion=True);window(s.B,18,108.2,Z(18,113)-1,4,7,0,None,True,None,m.gold('#c9983a',.4));quarter(s,cluster(s,0,68,110,9,28,8)+cluster(s,-60,140,34,14,8,9),[wd,logs('#6e4e30')],[T,thatch()],1.);ship(s.B,-30,30,0,11,.3,'#e8dcc0','#8c2b3a');ship(s.B,28,36,0,9,-.3,None);s.wood(['oak','birch','pine'],90,(-240,240),(60,330),(8,14),lambda x,y,z:abs(x)>112 or 76<y<108);s.grass(24000,.55);banner(s.B,-36,115,Z(-36,115)+19,8,'#2f7a66',5.5,3.4);s.cam((0,-4,9.),(0,120,26),30);s.go(o)
def byz(o):
    s=Sc(19,hz='#e2cdb0',D=1300,sun=(-.75,-.25,.24),scol=(1,.72,.42),hor='#f6cf94',top='#4f86bc',cloud=.4);f=lambda x,y:-4+7*ss(62,72,y+.0012*x*x)+20*ss(74,130,y)*np.exp(-((x-6)/130)**4)+2*noise2(x*.03,y*.03,4)+6*ss(8,1,y+.2*x)
    s.ter(f,ground('#8f8a52','#6f7444','#b39a68'),n=(320,280));s.water('#1c5668',w=.5);s.hills(700,90,8,ground('#8a8a5a','#6d754a','#a8966a'),2600,900,.0016);st=stone('#d8b48c',.8);br=stone('#c98a66',.5);ld=m.steel('#8fa0a6',.42);T=tiles('#b0583a');pl=plaster('#efdcbc');gd=m.gold();x,y=8,128;z=s.z(x,y-14);B=s.B
    box(B,br,x,y,46,46,z-4,z+15);box(B,br,x,y,30,52,z-4,z+19)
    for q in(-1,1):box(B,br,x+q*17,y,5,34,z,z+27);lathe(B,br,x,y+q*19,[(13,z),(13,z+18)],28);dome(B,ld,x,y+q*18,13,z+18,.72);[dome(B,ld,x+q*19,y+v,4.6,z+15,.6) for v in(-15,15)]
    prism(B,br,ngon(x,y,17.4,4,math.pi/4),z+15,z+27);lathe(B,br,x,y,[(14.6,z+26),(14.6,z+31)],40);[window(B,x,y-14.5,z+27.4,1.3,3,i*2*math.pi/28,(x,y)) for i in range(28)];dome(B,ld,x,y,14.8,z+31,.72,ribs=40);cross(B,x,y,z+41.4,2.6);arcade(B,br,x,y-26,28,z+10,7,5,.6);arcade(B,br,x,y-26,28,z+1,5,6,.5)
    P=[(-150,96),(-118,82),(-84,74),(-48,70),(-12,69),(26,69),(62,72),(98,79),(132,92)];curtain(s,st,P,8,4,14,None,0,2.4)
    quarter(s,cluster(s,-62,104,54,20,22,8.6)+cluster(s,78,106,44,18,20,8.6),[pl,plaster('#e2bc90'),br],[T],1.1);x2,y2=-72,132;z2=s.z(x2,y2);box(B,br,x2,y2,14,14,z2-3,z2+9);prism(B,br,ngon(x2,y2,5,14),z2+9,z2+14);dome(B,ld,x2,y2,5.2,z2+14,.8);cross(B,x2,y2,z2+18,1.6)
    for q in range(3):lathe(B,stone('#e8dcc4',1.2),66+q*0+(q*22-10),92+q*3,[(1.5,s.z(66,92)),(1.2,s.z(66,92)+22),(2,s.z(66,92)+23)],16)
    ship(B,-34,30,0,12,.15,'#efe4cc','#7a3f9a','kog');ship(B,30,38,0,11,-.12,'#e8dcc0','#b03a2a','kog');ship(B,84,48,0,9,.3,None,kind='kog');s.wood('cyp',60,(-150,150),(80,170),(9,15));s.grass(16000,.5,'#9a9450');banner(B,-12,69,s.z(-12,69)+16,9,'#7a3f9a',6,3.8);s.cam((0,-4,10),(2,120,24),31);s.go(o)
def ven(o):
    s=Sc(20,hz='#dfd2c0',D=1100,sun=(.75,-.3,.24),scol=(1,.76,.50),hor='#f4d2a4',top='#5b8fc0',cloud=.45);f=lambda x,y:-3+4.4*ss(52,56,y)+6.5*ss(7,1,y-.25*x)*(x>-60)
    s.bush=None;s.ter(f,ground('#b0a184','#9a8b70','#c4b698'),n=(200,220));s.water('#2c6468',w=.45);s.mount(900,220,6,120,'#8f94a4',3200,900);st=stone('#ead9bc',.7);br=stone('#bb6a4c',.42);T=tiles('#b4573a');ld=m.steel('#93a2a8',.42);gd=m.gold();B=s.B;W=[plaster('#e6b48c'),plaster('#ecd3a8'),plaster('#d08a68'),plaster('#efe2c8'),br];x,y,z=20,92,1.6
    box(B,st,x,y,34,30,z-3,z+13);[window(B,x+i*6.4,y-15,z,4.4,8.6,0,None,True,gd) for i in range(-2,3)];[lathe(B,st,x+i*6.4,y-15,[(3.1,z+12.8),(2.5,z+15.4),(1.,z+17.4),(.05,z+18.4)],18) for i in range(-2,3)]
    for u,v,r in((0,0,5.2),(-10.5,0,4),(10.5,0,4),(0,-9,4),(0,9.6,4)):prism(B,st,ngon(x+u,y+v,r,18),z+13,z+16.4);dome(B,ld,x+u,y+v,r*1.06,z+16.4,1.05);cross(B,x+u,y+v,z+16.4+r*1.1,1.3)
    tower(B,br,-14,78,5,z-3,44,None,0,0,False,0);box(B,st,-14,78,9.6,9.6,z+41,z+49);[window(B,-14+u*2.2,73.2,z+42.4,1.4,5) for u in(-1.3,0,1.3)];[B.add(tiles('#6f8a7a'),[(-19,73,z+49),(-9,73,z+49),(-9,83,z+49),(-19,83,z+49),(-14,78,z+64)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)])]
    box(B,plaster('#f0dcc4'),62,74,40,20,z-3,z+16);arcade(B,plaster('#f0dcc4'),62,64,39,z,11,5.4,.66,0,None,st);arcade(B,plaster('#f0dcc4'),62,64,39,z+7,14,4,.5,0,None,st);merlons(B,st,(42,64.4),(82,64.4),z+16,1.1,1.7,.5,True)
    for i in range(13):
        for d in range(2):
            xx=-150+i*10.4+s.rng.uniform(-1,1)
            if -24<xx<90 and d==0 and xx>-26:continue
            h=s.rng.uniform(8,14);yy=64+d*15;w=s.rng.uniform(8.6,10.2);wl=W[int(s.rng.integers(5))];box(B,wl,xx,yy,w,12,z-3,z+h);gable(B,T,wl,xx,yy,12,w,z+h,2.6,math.pi/2,hip=.9);arcade(B,wl,xx,yy-6,w*.8,z,3,3.,.5,0,None,st);arcade(B,wl,xx,yy-6,w*.8,z+4.4,4,2.6,.5,0,None,st)
    quarter(s,cluster(s,40,122,150,14,34,9.4),W[:4],[T],1.2)
    for q in range(12):
        xx=-60+q*10+s.rng.uniform(-2,2);lathe(B,m.wood('#5a3f26'),xx,s.rng.uniform(47,51),[(.3,-3),(.25,3.4)],8)
    for x_,y_,k,a,c,d in((-34,26,13,.16,'#e8dcc0','#96214f'),(30,34,12,-.12,'#96214f','#e8dcc0'),(74,44,8,.2,None,None),(-84,40,10,.05,'#efe4cc','#c99b3a'),(6,24,5,.9,None,None)):ship(B,x_,y_,0,k,a,c,d,'kog')
    banner(B,2,58,z,17,'#96214f',6,3.8);s.cam((0,-3,8.5),(0,84,19),30);s.go(o)
def cas(o):
    s=Sc(21,hz='#e4cfa8',D=1200,sun=(-.7,-.35,.40),scol=(1,.84,.58),hor='#f2dcb0',cloud=.3);f=lambda x,y:1+10*ss(60,110,y)+3*noise2(x*.02,y*.02,3)
    s.ter(f,GD(),n=(260,260));s.mount(700,360,7,230,'#9a8a78');st=stone('#d9bf90',.9);s2=stone('#e2cda2',.8);T=tiles('#b0623c');pl=plaster('#efdfbe');Z=s.z;P=[(-118,92),(-94,80),(-70,74),(-46,71),(-22,70)];Q=[(16,70),(40,71),(64,74),(88,80),(112,92)];curtain(s,st,P,9,4.4,13,None,20,2.6);curtain(s,st,Q,9,4.4,13,None,20,2.6);gate(s,st,-3,70,8,16);tower(s.B,st,-14,70,4.6,Z(-14,70)-3,20,None,20,0,True,3);tower(s.B,st,8,70,4.6,Z(8,70)-3,20,None,20,0,True,3)
    church(s.B,26,116,8.4,Z(26,108),s2,T,.4,2,True,True,True,2.);tower(s.B,st,-50,112,6.4,Z(-50,112)-3,30,None,0,0,True,4);quarter(s,cluster(s,-20,100,76,18,32,8.4),[pl,plaster('#dcb98a')],[T],1.1);s.wood(['olive','cyp','oak'],70,(-240,240),(26,330),(6,12),lambda x,y,z:y<62 and abs(x)>14 or y>150);s.grass(30000,.5,'#b8a05a')
    for q in range(7):box(s.B,rockm('#a8957a'),s.rng.uniform(-26,26),s.rng.uniform(8,30),1.4,1.,Z(0,15)-1,Z(0,15)+.7,s.rng.random())
    banner(s.B,-50,112,Z(-50,112)+29,9,'#d9a92e',6,3.8);s.cam((0,-4,7),(0,92,20),30);s.go(o)
def mosque(s,x,y,k,z,wl,dm,tow='q',a=0.,cb=None):
    B=s.B;c=(x,y);box(B,wl,x,y,34*k,24*k,z-3,z+9*k,a);[merlons(B,wl,rot((x-17*k,y+q*12*k),a,c),rot((x+17*k,y+q*12*k),a,c),z+9*k,.9*k+.3,1.3*k,.5,True) for q in(-1,1)];arcade(B,wl,x,y-12*k,32*k,z+1,9,5.6*k,.6,a,c);box(B,wl,*rot((x,y-12.2*k),a,c),8*k,3*k,z-3,z+13*k,a);window(B,x,y-13.8*k,z,4.6*k,9.6*k,a,c,True,cb);px,py=rot((x,y+3*k),a,c);prism(B,wl,ngon(px,py,6.6*k,8,.39+a),z+9*k,z+13*k);dome(B,dm,px,py,6.4*k,z+13*k,1.,point=True,ribs=24);crescent(B,px,py,z+22*k,2*k+.4)
def minaret(s,x,y,h,z,wl,dm,r=2.4):
    B=s.B;prism(B,wl,ngon(x,y,r*1.42,4,math.pi/4),z-3,z+h*.46);prism(B,wl,ngon(x,y,r*1.75,4,math.pi/4),z+h*.46,z+h*.48);prism(B,wl,ngon(x,y,r*1.0,8,.39),z+h*.48,z+h*.76);prism(B,wl,ngon(x,y,r*1.4,8,.39),z+h*.76,z+h*.78);lathe(B,wl,x,y,[(r*.62,z+h*.78),(r*.62,z+h*.92)],14);dome(B,dm,x,y,r*.72,z+h*.92,1.2,point=True);crescent(B,x,y,z+h*.92+r*1.2,.9)
    for i in range(3):window(B,x,y-r,z+h*(.08+.13*i),r*.32,h*.06)
    [window(B,x,y-r*.93,z+h*.58,r*.3,h*.08,i*math.pi/4,(x,y)) for i in range(8)]
def egy(o):
    s=Sc(22,hz='#ecd2a0',D=1000,sun=(.75,-.3,.30),scol=(1,.80,.50),hor='#f8dca4',top='#6f9fc4',cloud=.15);f=lambda x,y:-3+5*ss(40,50,y+4*np.sin(x*.03))+5*ss(80,200,y)+2*noise2(x*.02,y*.02,3)+6*ss(8,1,y-.2*x)
    s.bush=('palm',60,'#6f8038');s.ter(f,ground('#c4a468','#a88a54','#d8bc82',rock='#b89a6c'));s.water('#3a6a60',w=.4);s.hills(420,40,4,ground('#d2b078','#bd9a62','#e0c48c'));mu=plaster('#e2bf88');m2=plaster('#cfa468');wh=plaster('#efdfc0');gd=m.gold();tq=m.flat('#2f8f86',.3);Z=s.z
    for x,y,k in((-190,560,86),(-60,640,74),(40,700,44)):
        q=[(x-k,y-k,-4),(x+k,y-k,-4),(x+k,y+k,-4),(x-k,y+k,-4),(x,y,k*1.25)];s.B.add(stone('#d8b880',5.),q,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)])
    mosque(s,20,104,1.15,Z(20,92),wh,gd,cb=tq);minaret(s,-8,96,46,Z(-8,96),wh,gd,2.8);minaret(s,48,98,38,Z(48,98),wh,tq,2.4);minaret(s,-74,110,34,Z(-74,110),mu,tq,2.2);minaret(s,96,120,32,Z(96,120),mu,gd,2.2);mosque(s,-66,122,.6,Z(-66,116),mu,tq);curtain(s,mu,[(-130,74),(-96,66),(-62,62),(-26,60)],7,3.6,12,None,0,2,True,True);curtain(s,mu,[(8,60),(44,62),(80,66),(116,74)],7,3.6,12,None,0,2,True,True);gate(s,mu,-9,60,7,14);quarter(s,cluster(s,-10,82,110,12,40,8.4)+cluster(s,0,140,140,18,34,9.4),[mu,m2,wh],[mu],1.15,'f')
    s.wood('palm',46,(-140,140),(46,60),(8,13));s.wood('palm',18,(-120,120),(78,150),(9,14));s.wood('palm',4,(-38,-22),(4,10),(9,12));ship(s.B,-30,24,0,8,.2,'#f0e4c8','#3d8a34','kog');ship(s.B,36,30,0,7,-.2,'#f0e4c8','#d8c49a','kog');s.grass(12000,.6,'#8f9a4a');banner(s.B,-26,60,Z(-26,60)+13,9,'#2f7a34',6,3.8);s.cam((0,-4,9.5),(0,96,17),30);s.go(o)
def rum(o):
    s=Sc(23,hz='#dccfb4',D=1200,sun=(-.7,-.35,.34),scol=(1,.80,.52),hor='#f2d8a8');f=lambda x,y:-3+6*ss(48,58,y+.0008*x*x)+16*ss(80,190,y)+2*noise2(x*.03,y*.03,3)+6.5*ss(9,1,y+.2*x)
    s.ter(f,ground('#8c8c4e','#6c7440','#b09a66'));s.water('#2a6670',w=.45);s.mount(480,330,5,260,'#8a8474');st=stone('#cfa884',.8);pl=plaster('#ead4ac');T=tiles('#a8583c');tq=tiles('#2f9a96',.3,.3);gd=m.gold();Z=s.z;mosque(s,16,116,.95,Z(16,104),pl,tq,cb=m.flat('#2f9a96',.3));minaret(s,42,108,40,Z(42,108),stone('#b8704e',.4),tq,2.3);minaret(s,-84,122,30,Z(-84,122),stone('#b8704e',.4),tq,2.)
    curtain(s,st,[(-124,82),(-92,69),(-58,62),(-24,60)],8,4,13,None,18,2.2);curtain(s,st,[(10,60),(44,62),(78,69),(110,82)],8,4,13,None,18,2.2);gate(s,st,-7,60,7,14);quarter(s,cluster(s,-10,86,100,14,36,8.6),[pl,plaster('#d8b080')],[T],1.05);x,y=-52,112;z=Z(x,y);box(s.B,stone('#c98a66',.5),x,y,14,18,z-3,z+8);dome(s.B,tq,x,y,5.6,z+8,.9)
    for x,y in((-34,14),(-27,20),(30,13)):lathe(s.B,m.cloth('#e6d8b8'),x,y,[(3.,Z(x,y)-.3),(3.,Z(x,y)+1.8),(1.4,Z(x,y)+3.),(.3,Z(x,y)+3.3)],20);lathe(s.B,m.cloth('#2f9a96'),x,y,[(3.06,Z(x,y)+1.5),(3.06,Z(x,y)+1.8)],20)
    ship(s.B,-10,34,0,9,.1,'#f0e4c8','#2f9a96','kog');s.wood(['cyp','olive','oak'],90,(-240,240),(64,330),(7,13),lambda x,y,z:abs(x)>112 or y>130);s.grass(24000,.5,'#9a9450');banner(s.B,-24,60,Z(-24,60)+14,9,'#2f9a96',6,3.8);s.cam((0,-4,9.),(0,96,18),30);s.go(o)
def pap(o):
    s=Sc(24,hz='#e6d2b4',D=1100,sun=(.75,-.28,.26),scol=(1,.74,.44),hor='#f8d49c',top='#5a8cc0',cloud=.4);f=lambda x,y:2+9*ss(70,150,y)+3*noise2(x*.02,y*.02,3)+6*np.exp(-(((x+70)/44)**2+((y-110)/26)**2))
    s.ter(f,ground('#8f8c4c','#6d763e','#b59c66'));s.hills(420,110,8,ground('#7d8650','#646f44','#9c9060'));st=stone('#e2cfa8',.9);tr=stone('#d9c09a',1.1);T=tiles('#b4613e');pl=plaster('#eccfa0');ld=m.steel('#93a2a8',.45);B=s.B;Z=s.z;x,y=22,112;z=Z(x,y-18)
    church(B,x,y,12,z,plaster('#efe0c2'),T,.32,0,True,True,False,2.);tower(B,stone('#b8704e',.4),44,92,3.8,Z(44,92)-3,38,T,0,5,False,6);[arcade(B,st,44,88.2,6,Z(44,92)+q,3,3,.6) for q in(12,19,26)]
    x,y=-62,104;z=Z(x,y);R=26 # ruina amfiteatru
    for lv in range(4):
        n=40
        for i in range(n):
            a=i/n*6.283;top=[4,4,3.4,2.4][lv]
            if lv>=2 and not(1.0<a<4.3) or lv==1 and 5.0<a<5.7:continue
            p=(x+math.cos(a)*R,y+math.sin(a)*R*.72);q=(x+math.cos(a+.157)*R,y+math.sin(a+.157)*R*.72);z0=z-2+lv*8;an=math.atan2(q[1]-p[1],q[0]-p[0]);wallseg(B,tr,p,q,z0,8,2.4,False);mid=((p[0]+q[0])/2,(p[1]+q[1])/2);L=math.dist(p,q);window(B,mid[0],mid[1]-1.25,z0+1.2,L*.52,5.2,an,mid);window(B,mid[0],mid[1]-1.25,z0+1.2,L*.52,5.2,an+math.pi,mid)
    for i in range(7):a=-22+i*7.2;h=[13,13,9,13,4,13,13][i];b=52;lathe(B,stone('#e8dcc6',2.),a,b,[(1.25,Z(a,b)-.5),(1.05,Z(a,b)+.8),(.95,Z(a,b)+h-1),(1.45,Z(a,b)+h)],16)
    for a,b in((-22,-7.6),(6.8,21.2)):box(B,stone('#e8dcc6',2.),(a+b)/2 if a<0 else 17.6,52,(b-a) if a<0 else 9.6,2.6,Z(0,52)+13,Z(0,52)+15.4)
    quarter(s,cluster(s,84,92,48,22,24,8.8)+cluster(s,-6,82,34,10,9,8.8)+cluster(s,0,170,150,20,30,10),[pl,plaster('#e2b080'),plaster('#f0e2c6')],[T],1.15);tower(B,stone('#b8704e',.4),96,112,4,Z(96,112)-3,30,None,0,0,True,3);s.wood(['cyp','cyp','olive'],80,(-240,240),(30,330),(8,16),lambda x,y,z:abs(x)>34 or y>150);s.wood('cyp',5,(24,34),(14,24),(11,15));s.grass(32000,.5,'#9a9450');banner(B,96,112,Z(96,112)+30,9,'#f0e2b0',6,3.8);s.cam((0,-4,8.5),(0,96,18),30);s.go(o)
def sic(o):
    s=Sc(25,hz='#dcd2be',D=1200,sun=(-.75,-.3,.34),scol=(1,.82,.55),hor='#f4d8a8',top='#4f8cc4',cloud=.35);f=lambda x,y:-3.4+6*ss(56,66,y+.001*x*x)+74*ss(80,230,y+.35*x)+4*noise2(x*.03,y*.03,3)+6.5*ss(9,1,y-.2*x)
    s.ter(f,ground('#83884a','#66723e','#aa9462',rock='#a89c84',slope=.66),n=(340,300));s.water('#1d6078',w=.5);s.mount(420,520,6,None,'#7f8468');st=stone('#d4c09a',.8);pl=plaster('#f0dcb8');T=tiles('#b86040');Z=s.z;x,y=74,176;z=Z(x,y);tower(s.B,st,x,y,7,z-6,24,None,0,0,True,3);curtain(s,st,[(44,168),(58,154),(80,150),(100,160)],7,3.4,11,None,0)
    church(s.B,-6,94,7,Z(-6,86),stone('#e8d8b6',.8),T,.3,1,True,True,True,3.);curtain(s,st,[(-120,76),(-86,67),(-50,63)],6,3,11,None,0);curtain(s,st,[(60,63),(92,68),(122,78)],6,3,11,None,0);quarter(s,cluster(s,-20,82,90,16,34,8.4)+cluster(s,10,120,70,18,20,9),[pl,plaster('#e6bc8c'),plaster('#f4e8d0')],[T],1.1);box(s.B,st,6,52,60,7,-4,2.2)
    ship(s.B,-28,30,0,14,.2,'#e8dcc0','#5563a4');ship(s.B,30,34,0,12,-.2,'#5563a4','#e8dcc0','kog');ship(s.B,-72,46,0,9,.1,None,kind='kog');s.wood(['cyp','olive','olive'],110,(-240,240),(66,330),(6,12));s.grass(20000,.5,'#9a9450');banner(s.B,x,y,z+20,10,'#5563a4',6.5,4);s.cam((0,-4,9),(4,110,26),30);s.go(o)
def alm(o):
    s=Sc(26,hz='#eccfa8',D=1500,sun=(.7,-.3,.32),scol=(1,.80,.52),hor='#f8dcb0',top='#5f98c8',cloud=.2);f=lambda x,y:1.5+2.4*noise2(x*.02,y*.02,3)+2*ss(60,140,y)
    s.bush=('palm',60,'#6f8038');s.ter(f,ground('#bf8f5c','#a87848','#d4aa74',rock='#a87850'));s.mount(900,640,8,190,'#8a7a78',3400,1000);rd=plaster('#c47a50');r2=plaster('#d8986c');wh=plaster('#f0dcc0');gr=tiles('#3f8f62',.3,.3);gd=m.gold();Z=s.z;mosque(s,22,112,1.,Z(22,100),r2,gr,cb=m.flat('#3f8f62',.3));x,y=-14,104;z=Z(x,y);prism(s.B,r2,ngon(x,y,6,4,math.pi/4),z-2,z+38);prism(s.B,r2,ngon(x,y,3.2,4,math.pi/4),z+38,z+47);[arcade(s.B,r2,x,y-4.25,7,z+q,3,4.4,.5,0,None,wh) for q in(12,21,30)];merlons(s.B,r2,(x-4.2,y-4),(x+4.2,y-4),z+38,1.,1.5,.5,True);dome(s.B,gr,x,y,2.4,z+47,1.1,point=True);crescent(s.B,x,y,z+50,1.6)
    curtain(s,rd,[(-130,84),(-100,72),(-66,66),(-28,64)],8,3.8,12,None,0,2,True,True);curtain(s,rd,[(6,64),(44,66),(80,72),(112,84)],8,3.8,12,None,0,2,True,True);gate(s,rd,-11,64,7.4,15);quarter(s,cluster(s,-8,86,110,12,40,8.6)+cluster(s,0,140,130,16,30,9.6),[rd,r2,plaster('#e0a67a')],[rd],1.1,'f');s.wood('palm',80,(-150,150),(26,60),(8,14),lambda x,y,z:abs(x+4)>12);s.wood('palm',26,(-120,120),(78,150),(10,15));s.wood('palm',4,(-34,-20),(10,16),(10,13));s.wood('palm',3,(22,32),(10,16),(9,12))
    for x,y in((18,20),(27,27),(-19,30)):lathe(s.B,m.cloth('#3a2c24'),x,y,[(4.,Z(x,y)-.3),(3.4,Z(x,y)+1.4),(1.2,Z(x,y)+2.8),(.05,Z(x,y)+3.2)],7,smooth=False)
    s.grass(12000,.5,'#a39a50');banner(s.B,-28,64,Z(-28,64)+13,9,'#2c4070',6,3.8);s.cam((0,-4,8),(0,96,18),30);s.go(o)
def wal(o):
    s=Sc(27,hz='#c2cacb',D=900,sun=(-.75,-.25,.28),scol=(1,.80,.55),hor='#e8d4b0',top='#5a86a4',cloud=.8);f=lambda x,y:-3+5.4*ss(40,54,y+6*np.sin(x*.03))+20*np.exp(-(((x-10)/46)**4+((y-112)/32)**4))+3*noise2(x*.03,y*.03,3)+6.5*ss(9,1,y+.2*x)+26*ss(90,220,np.abs(x-10))*ss(60,130,y)
    s.ter(f,ground('#6c8040','#4e6230','#837850',rock='#7a7670',slope=.7),n=(340,300));s.water('#2f5458',w=.4);s.mount(420,520,3,None,'#68705e');st=stone('#948f84',.7);wd=logs('#6a4c32');th=thatch('#a08a50');Z=s.z;P=[(-34,104),(-20,92),(2,86),(26,87),(46,96),(54,110)]
    for i in range(5):palis(s.B,m.wood('#6e4e30'),P[i],P[i+1],min(Z(*P[i]),Z(*P[i+1]))-1.4,5.6,.34,s.rng)
    [tower(s.B,wd,*p,2.4,Z(*p)-2,9,th,0,4.6,False,1) for p in P[1:5:3]];house(s.B,8,116,13,34,5.4,Z(8,110),wd,th,1.35,11);church(s.B,-16,112,3.,Z(-16,110),st,tiles('#5e5a54',.4,.5),.4,1,True,False);quarter(s,cluster(s,14,102,28,7,5,8.4)+cluster(s,-60,64,40,8,10,8.6)+cluster(s,66,66,36,8,9,8.6),[wd,st],[th],1.,'t');s.wood(['oak','birch','oak'],130,(-240,240),(56,330),(7,13),lambda x,y,z:abs(x-10)>64)
    for q in range(20):x,y=s.rng.uniform(-50,60),s.rng.uniform(56,84);z=Z(x,y);lathe(s.B,m.cloth('#efe8da',rough=1.),x,y,[(.0,z+.3),(.55,z+.5),(.6,z+.85),(.3,z+1.2),(.01,z+1.25)],10)
    s.grass(30000,.6,'#7d9044');banner(s.B,8,116,Z(8,110)+15,9,'#a8232c',5.5,3.4);s.cam((0,-4,8.5),(4,100,22),30);s.go(o)
def ire(o):
    s=Sc(28,hz='#c8d0c6',D=950,sun=(.7,-.3,.30),scol=(1,.82,.56),hor='#ecdab0',top='#5e90b0',cloud=.7);f=lambda x,y:-3+6*ss(46,60,y+5*np.sin(x*.025+1))+3.4*noise2(x*.025,y*.025,3)+6.5*ss(9,1,y-.2*x)+8*ss(80,170,y)
    s.ter(f,ground('#5f8a38','#466f2a','#7f8a4a',rock='#7f7b74'));s.water('#2f5a5c',w=.4);s.hills(420,110,4,ground('#5c8440','#466a34','#7a8a50'));st=stone('#a09a8c',.7);sl=tiles('#5f605e',.4,.5);wd=logs('#6a4c32');th=thatch('#b09a5a');Z=s.z;x,y=-22,96;z=Z(x,y);lathe(s.B,st,x,y,[(3.4,z-2),(2.6,z+34)],26);cone(s.B,st,x,y,2.7,z+34,6.4,26);[window(s.B,x,y-2.9,z+q,.8,1.8) for q in(4,13,22)];[window(s.B,x,y-2.62,z+30,.9,2,i*math.pi/2,(x,y)) for i in range(4)]
    church(s.B,12,102,6,Z(12,94),st,sl,.4,0,True,False);x,y=56,104;lathe(s.B,ground('#5f8a38','#466f2a','#7f8a4a'),x,y,[(22,Z(x,y)-2),(18,Z(x,y)+5),(13,Z(x,y)+5.4)],40);a=[(x+math.cos(t)*16,y+math.sin(t)*16) for t in np.linspace(2.6,6.9,15)];[palis(s.B,m.wood('#6e4e30'),a[i],a[i+1],Z(x,y)+4.6,4.,.3,s.rng) for i in range(14)];house(s.B,x,y,11,22,4.6,Z(x,y)+5,wd,th,.9,9.5)
    quarter(s,cluster(s,-66,82,48,12,13,9)+cluster(s,16,76,44,7,9,9),[st,wd,plaster('#dcd0b4')],[th],1.,'t')
    for a,b in((-34,22),(-24,34)):
        z=max(0,Z(a,b))
    for q in((26,15),):
        z=Z(*q);g=stone('#9a958a',1.2);box(s.B,g,*q,1.1,.6,z-1,z+4.6,.2);box(s.B,g,*q,3.,.55,z+3.,z+3.9,.2);R=[(q[0]+math.cos(t)*1.15,q[1]-.02,z+3.45+math.sin(t)*1.15) for t in np.linspace(0,6.283,25)]
        cu=bpy.data.curves.new('r','CURVE');cu.dimensions='3D';cu.bevel_depth=.2;sp=cu.splines.new('POLY');sp.points.add(24);[setattr(p,'co',(*c_,1)) for p,c_ in zip(sp.points,R)];cu.materials.append(g);bpy.context.scene.collection.objects.link(bpy.data.objects.new('r',cu))
    ship(s.B,-32,32,0,12,.25,'#e8dcc0','#2f9a58');ship(s.B,34,40,0,9,-.2,None);s.wood(['oak','birch','oak'],120,(-240,240),(62,330),(7,14),lambda x,y,z:abs(x)>84 or y>130);s.grass(30000,.6,'#6d9a3e');banner(s.B,56,104,Z(56,104)+19,9,'#2f9a58',5.5,3.4);s.cam((0,-4,9.),(0,94,17),30);s.go(o)
def zak(o):
    s=Sc(41,sun=(-.65,-.4,.38),scol=(1,.82,.58),cloud=.8);f=lambda x,y:-3+13*ss(44,58,y+3*np.sin(x*.04))+2.4*noise2(x*.03,y*.03,3)+5*ss(9,1,y-.16*x);s.ter(f,ground('#6f8444','#4f6330','#94835a'));s.water('#28484c');s.hills(420,40,5,G1());br=stone('#a8523a',.42);T=tiles('#8a3c2a',.35,.4);wt=plaster('#e8dcc4');Z=s.z;B=s.B
    curtain(s,br,[(-96,82),(-62,66),(-28,61),(4,60),(38,62),(72,68),(102,84)],7.5,3.,12,T,14,2.6);x,y=-6,102;z=Z(x,y-12);box(B,br,x,y,58,26,z-4,z+20);gable(B,T,br,x,y,26,58,z+20,14,math.pi/2);arcade(B,wt,x,y-13,54,z+10,12,6,.55,0,None,br);arcade(B,wt,x,y-13,54,z+2,10,4,.4,0,None,br)
    for q in(-1,1):tower(B,br,x+q*31,y-10,4.2,z-4,32,T,0,12,True,4)
    tower(B,br,48,104,6.4,Z(48,100)-3,44,T,16,14,True,5);tower(B,br,-62,104,5,Z(-62,100)-3,26,T,14,11,True,3);quarter(s,cluster(s,78,104,40,18,10,8),[wt,br],[T],1.);[ship(B,x,28,0,k,a,c,kind='kog') for x,k,a,c in((-34,9,.1,'#efe6d2'),(26,8,-.2,'#efe6d2'))]
    s.wood(['pine','oak'],110,(-240,240),(110,330),(9,15),lambda x,y,z:abs(x)>104 or y>150);s.grass(24000,.5);banner(B,48,104,Z(48,100)+58,7,'#f2efe6',6,3.8);s.cam((0,-4,10),(0,92,18),30);s.go(o)
def mon(o):
    s=Sc(42,hz='#dccba4',D=1500,sun=(.7,-.35,.26),scol=(1,.74,.44),hor='#f6cf90',top='#5f92c4',cloud=.7);f=lambda x,y:3*noise2(x*.02,y*.02,4)+10*ss(120,330,y)*noise2(x*.008,y*.008,3);s.ter(f,ground('#a89a50','#8a8040','#bfa668'));Z=s.z;B=s.B;fe=m.cloth('#e8dfcc',rough=.95);bl=m.cloth('#2c4f9e');gd=m.gold();dk=m.wood('#7a3a22')
    def yurt(x,y,r,c=fe,t=bl):
        z=Z(x,y);lathe(B,c,x,y,[(r,z-.4),(r*1.02,z+r*.55),(r*.98,z+r*.6),(r*.62,z+r*.92),(r*.2,z+r*1.08),(.02,z+r*1.1)],30);[lathe(B,t,x,y,[(r*1.035,z+r*q),(r*1.035,z+r*(q+.05))],30) for q in(.12,.47)];lathe(B,dk,x,y,[(r*.22,z+r*1.05),(r*.22,z+r*1.14),(.02,z+r*1.16)],14);box(B,dk,x,y-r*.99,r*.42,.16,z,z+r*.5)
    yurt(0,84,13,m.cloth('#f2ead6'),gd);[banner(B,q*17,76,Z(q*17,76),13,'#23407e',4.6,3) for q in(-1,1)]
    r=s.rng
    for i in range(46):
        x,y=r.uniform(-120,120),r.uniform(40,190)
        if abs(x)<20 and y<112:continue
        yurt(x,y,r.uniform(3.6,6.2),[fe,m.cloth('#d8ccb4'),m.cloth('#c9bca4')][i%3],[bl,m.cloth('#a8232c'),m.cloth('#b98a35')][i%3])
    s.grass(60000,.7,'#b0a050');s.cam((0,0,10),(0,92,12),30);s.go(o)
if __name__=='__main__':
    L=(sys.argv[2] if len(sys.argv)>2 and sys.argv[2]!='all' else 'pol,hre,fra,eng,sco,den,nor,swe,hun,rus,byz,ven,cas,egy,rum,pap,sic,alm,wal,ire').split(',')
    for i in L:
        f=f'{sys.argv[1]}/{i}.png'
        if os.path.exists(f):continue
        t=time.time()
        try:globals()[i](f);print(i,round(time.time()-t,1),flush=True)
        except Exception as e:
            import traceback;traceback.print_exc()
