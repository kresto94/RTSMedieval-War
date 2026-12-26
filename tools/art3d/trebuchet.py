# Machina oblężnicza z przeciwwagą i dwoma ludźmi obsługi. Przód w -y, klatki jak u wojska: stoi, krok, krok, zwolnienie, rzut.
from soldier import *
def block(a,b,w,h,mt,bev=.012):
    """Ciosana belka z a do b, z fazowanymi krawędziami."""
    a,b=np.array(a,float),np.array(b,float);d=nrm(b-a);u=np.array([1.,0,0]) if abs(d[0])<.9 else np.array([0,1.,0]);n=nrm(np.cross(d,u));u=np.cross(n,d);vs=[p+u*i*w/2+n*j*h/2 for p in(a,b) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]
    o=mesh('belka',vs,[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],mt,None,False);q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=2;return o
def ring(c,r,t,mt,ax=0,n=34):
    e=np.eye(3)[[i for i in range(3) if i!=ax]];return tube([c+(e[0]*math.cos(a)+e[1]*math.sin(a))*r for a in np.linspace(0,6.283,n)],t,mt,n=8)
def strap(p,d,w,h,mt):block(np.array(p)-nrm(d)*.030,np.array(p)+nrm(d)*.030,w+.018,h+.018,mt,.004)
def stone(p,r,mt,k=0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=r,location=p,rotation=(k,k*2.1,k*.7));o=bpy.context.object;q=np.random.default_rng(k)
    for v in o.data.vertices:v.co*=1+q.uniform(-.09,.09)
    o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));o.data.materials.append(mt)
def crew(fr,x,y,a,var,aim,cu='west'):
    b=set(bpy.data.objects);figure('levy',cu,fr if fr<3 else 0,dict(aim=aim,arm=False,var=var));bpy.context.view_layer.update();M=Matrix.Translation((x,y,0))@Matrix.Rotation(math.radians(a),4,'Z')
    for o in [o for o in bpy.data.objects if o not in b]:o.matrix_world=M@o.matrix_world
def engine(fr):
    wd=m.wood('#94683c',.45);w2=m.wood('#7a5230',.5);dk=m.wood('#553820',.5);ir=m.steel('#4c5157',.5);rp=m.leather('#c4a878',.9);st=m.leather('#8f8a80',.95);PZ=1.62;W=.40;rl={0:0.,1:.35,2:.7,3:0.,4:0.}[fr]
    for x in(-W,W):                                    # rama: podwalina, kozły, zastrzały
        block((x,-1.16,.40),(x,1.12,.40),.13,.15,wd)
        for q in(-1,1):block((x,q*.66,.46),(x*.92,q*.05,PZ+.02),.10,.12,[wd,w2][q>0]);strap((x*.985,q*.58,.56),(0,-q*.61,1.16),.10,.12,ir);block((x*1.0,q*.98,.46),(x*.96,q*.40,.94),.07,.08,dk)
        block((x*.96,-.36,1.00),(x*.96,.36,1.00),.075,.09,dk);block((x*.92,-.15,PZ),(x*.92,.15,PZ),.16,.17,w2);block((x*.92,-.165,PZ+.09),(x*.92,.165,PZ+.09),.175,.025,ir,.004)
        for y in(-1.0,-.34,.34,1.0):strap((x,y,.40),(0,1,0),.13,.15,ir)
        for y in(-.84,.80):                            # pełne koła z desek, żelazna obręcz
            c=np.array([x*1.42,y,.30]);s=1 if x>0 else -1
            for k in range(5):
                zz=-.215+k*.1075;L=math.sqrt(max(.0001,.268**2-min(abs(zz)+.052,.262)**2));rr=np.array([[0,ay*math.cos(rl)-az*math.sin(rl),ay*math.sin(rl)+az*math.cos(rl)] for ay,az in((-L,zz),(L,zz))]);tube([c+rr[0],c+rr[1]],.052,[wd,w2,dk][k%3],n=4,flat=(1.,.62))
            ring(c,.272,.030,w2);ring(c,.298,.016,ir)
            for k in(-1,1):p=np.array([0,-math.sin(rl)*.13*k*0+math.cos(rl)*.13*k,math.sin(rl)*.13*k]);e=np.array([0,-math.sin(rl),math.cos(rl)])*.22;block(c+p-e+np.array([s*.05,0,0]),c+p+e+np.array([s*.05,0,0]),.025,.05,dk,.004)
            rev([(.001,.10),(.050,.10),(.062,.07),(.062,-.05),(.001,-.05)],c,(s,0,0),ir,16)
    for y in(-.84,.80):tube([(-W*1.5,y,.30),(W*1.5,y,.30)],.035,dk,n=10)
    for y in(-1.12,-.60,.60,1.08):block((-W-.07,y,.42),(W+.07,y,.42),.10,.11,w2)
    for k in range(6):block((-W+.02,-.50+k*.19,.50),(W-.02,-.50+k*.19,.50),.17,.03,[wd,w2,dk][k%3],.004)     # pomost
    block((-W*.95,-.33,.62),(W*.95,-.33,1.02),.05,.06,dk)
    tube([(-W*1.18,0,PZ),(W*1.18,0,PZ)],.036,ir,n=12)
    a={0:-.60,1:-.60,2:-.60,3:.45,4:1.38}[fr];p=np.array([0,0,PZ]);d=np.array([0,math.cos(a),math.sin(a)]);u=np.array([0,-math.sin(a),math.cos(a)]);tip=p+d*1.14
    tube([p-d*.50,p-d*.1,p+d*.45,tip],[.078,.080,.056,.034],wd,n=8,flat=(1,1.15));[ring_(p+d*t,d,.086-.036*max(0,t),ir if t<.2 else rp) for t in(-.40,-.12,.12,.40,.44,.48,.80,.84)]
    h=p-d*.45;tube([h-[.17,0,0],h+[.17,0,0]],.022,ir,n=10);b=h-np.array([0,.0,.40])                      # skrzynia z kamieniami
    for x in(-.155,.155):block(h+[x,0,.03],b+[x,0,-.02],.022,.05,ir,.003)
    for k in range(4):
        z=b[2]-.20+k*.10;yy=.20
        for s in(-1,1):block((-.22,b[1]+s*yy,z),(.22,b[1]+s*yy,z),.03,.094,[w2,wd,dk][k%3],.004);block((s*.21,b[1]-yy,z),(s*.21,b[1]+yy,z),.03,.094,[wd,dk,w2][k%3],.004)
    for z in(-.17,.09):
        for s in(-1,1):block((-.235,b[1]+s*.218,b[2]+z),(.235,b[1]+s*.218,b[2]+z),.012,.035,ir,.002);block((s*.228,b[1]-.22,b[2]+z),(s*.228,b[1]+.22,b[2]+z),.012,.035,ir,.002)
    q=np.random.default_rng(3)
    for k in range(12):stone((q.uniform(-.14,.14),b[1]+q.uniform(-.13,.13),b[2]+.14+q.uniform(0,.06)),q.uniform(.055,.08),st,k+1)
    wy,wz=.92,.70                                       # kołowrót z liną
    for x in(-W,W):block((x,wy,.46),(x,wy,.82),.10,.12,w2)
    tube([(-W-.16,wy,wz),(W+.16,wy,wz)],.055,wd,n=14);[ring(np.array([-.12+k*.034,wy,wz]),.062,.017,rp,0,20) for k in range(8)]
    for s in(-1,1):
        for k in range(2):g=k*1.571+.5+rl*2;e=np.array([0,math.cos(g),math.sin(g)])*.25;tube([np.array([s*(W+.12),wy,wz])-e,np.array([s*(W+.12),wy,wz])+e],.017,dk,n=8)
    sl={0:(0,-.52,-.42),1:(0,-.52,-.42),2:(0,-.52,-.42),3:(0,.42,-.16),4:(0,-.18,.40)}[fr];e=tip+np.array(sl)
    if fr<3:tube([tip,tip*.5+np.array([0,wy,wz+.05])*.5+[0,.03,-.01],(0,wy,wz+.05)],.012,rp,n=6);e[2]=.60
    for x in(-.045,.045):tube([tip,(tip+e)/2+[x,0,-.03],e+[x*1.4,0,0]],.008,rp,n=5)
    tube([e+[0,-.09,.02],e+[0,-.05,-.05],e+[0,.05,-.05],e+[0,.09,.02]],[.05,.085,.085,.05],m.leather('#6b4526',.7),n=10,flat=(1.2,.35))
    if fr<4:stone(e+[0,0,.03],.085,st,5)
    for k,(x,y,z) in enumerate(((.74,-1.02,.09),(.92,-.90,.09),(.78,-.80,.09),(.96,-1.10,.09),(.84,-.95,.24))):stone((x,y,z),.105,st,k+20)
    f=np.array([-W,-1.05,.45]);tube([f,f+[0,0,1.75]],.020,dk,n=8);tm_=team_mat();mesh('fl',[f+np.array([.035*math.sin(i*.9),.02+.075*i,1.72-.40*j*(1-(i/8)**2*.55)-.02*i]) for i in range(9) for j in(0,.5,1)],[(i*3+j,i*3+j+1,i*3+j+4,i*3+j+3) for i in range(8) for j in(0,1)],tm_,None,True,1).modifiers.new('t','SOLIDIFY').thickness=.006;stone(f+[0,0,1.78],.030,m.gold(),2)
    tl={'upperarm01.R':(-.25,-.85,-.55),'lowerarm01.R':(.1,-1,.25 if fr in(0,2) else -.1),'upperarm01.L':(.25,-.85,-.55),'lowerarm01.L':(-.1,-1,.25 if fr in(0,1) else -.1)};up={'upperarm01.R':(-.4,-.45,.75),'lowerarm01.R':(.1,-.5,1),'upperarm01.L':(.35,-.35,-1),'lowerarm01.L':(-.35,-1,.2)}
    crew(fr,.12,1.50,0,1,tl);crew(fr,-.98 if fr<3 else -1.02,-.55,-30,2,up if fr>2 else {'upperarm01.R':(-.35,-.2,-1),'lowerarm01.R':(.3,-1,.1),'upperarm01.L':(.35,-.2,-1),'lowerarm01.L':(-.3,-1,.1)})
def ring_(c,d,r,mt):e=np.array([1.,0,0]);n=np.cross(d,e);tube([c+(e*math.cos(a)+n*math.sin(a))*r for a in np.linspace(0,6.283,20)],.012,mt,n=6)
