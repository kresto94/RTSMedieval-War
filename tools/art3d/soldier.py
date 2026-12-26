# Wojska: python soldier.py <katalog> <lista typ:styl,...|all> [co ile] [od] ; klatki 0 stoi, 1-2 krok, 3 zamach, 4 cios. Postać patrzy w prawo.
import sys,os,time,math;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,bpy;from mathutils import Vector,Matrix;from human import *;import human as H;import mats as m;from stage import *;import gear as gx,face as fc
TEAM='#f2f2f2';TC=[TEAM];BID=np.unique(np.concatenate([F[k] for k in pick('body')]))
def team():return m.cloth(TEAM,sheen=.2)
def isteam(mt):return mt.get('team',0)
def nrm(a):a=np.asarray(a,float);return a/np.linalg.norm(a)
def rotTo(a,b):return np.array(Vector(a).rotation_difference(Vector(b)).to_matrix())
def rigpose(v,aim,root=(0,0,0),lean=0.,yaw=0.,curl=72):
    """aim: kość -> docelowy kierunek w świecie; reszta idzie za rodzicem."""
    v=np.c_[v[:,0],-v[:,2],v[:,1]]*.1;v[:,2]-=v[BID][:,2].min();J={b:v[SK['joints'][SK['bones'][b]['head']]].mean(0) for b in BN};T={b:v[SK['joints'][SK['bones'][b]['tail']]].mean(0) for b in BN};R={};Pp={}
    base=np.array(Matrix.Rotation(yaw,3,'Z')@Matrix.Rotation(lean,3,'X'));ax={}
    for s in'LR':ac=nrm(J['finger5-1.'+s]-J['finger2-1.'+s]);palm=np.array([-.6 if s=='L' else .6,0,-.8]);d=nrm(T['finger3-1.'+s]-J['finger3-1.'+s]);k=np.array(Matrix.Rotation(1.2,3,Vector(ac)));ax[s]=ac*(1 if (k@d)@palm>d@palm else -1)
    LG={}
    if 'ik' in aim:          # stopy stawiane względem bioder: (bok, przód-tył, uniesienie, pięta); kolano ugina się do przodu
        Lg={q:(np.linalg.norm(J['lowerleg01.'+q]-J['upperleg01.'+q]),np.linalg.norm(J['foot.'+q]-J['lowerleg01.'+q])) for q in'LR'};ik=aim['ik'];hh=min(math.sqrt((.988*sum(Lg[q]))**2-ik[q][0]**2-ik[q][1]**2)+ik[q][2] for q in'LR')-aim.get('ugnij',0.);tg={};kn={}
        def th(hp,R,q):
            t=np.array([ik[q][0],ik[q][1],ik[q][2]-hh]);D=np.linalg.norm(t);a_,c_=Lg[q];e=t/D;k=(a_*a_-c_*c_+D*D)/(2*D);f=np.array([(.12 if q=='L' else -.12),-1.,0]);f=nrm(f-e*(f@e));kn[q]=hp+e*k+f*math.sqrt(max(0,a_*a_-k*k));tg[q]=hp+t;return rotTo(J['lowerleg01.'+q]-J['upperleg01.'+q],nrm(kn[q]-hp))
        def sh_(hp,R,q):return rotTo(J['foot.'+q]-J['lowerleg01.'+q],nrm(tg[q]-hp))
        def ft(hp,R,q):d=T['foot.'+q]-J['foot.'+q];h=math.hypot(d[0],d[1]);return np.array(Matrix.Rotation((.20 if q=='L' else -.20)-math.atan2(d[0],-d[1]),3,'Z')@Matrix.Rotation(ik[q][3],3,'X'))
        for q in'LR':LG['upperleg01.'+q]=lambda h,R,q=q:th(h,R,q);LG['lowerleg01.'+q]=lambda h,R,q=q:sh_(h,R,q);LG['foot.'+q]=lambda h,R,q=q:ft(h,R,q)
    for b in BO:
        p=SK['bones'][b]['parent']
        if not p:R[b]=np.eye(3);Pp[b]=J[b]+np.array(root);continue
        Pp[b]=Pp[p]+R[p]@(J[b]-J[p]);r=R[p]
        if b=='spine05' or b=='spine04' and 'spine05' not in SK['bones']:r=base
        if b in LG and 'ik' in aim:r=LG[b](Pp[b],R)
        elif b in aim:r=rotTo(T[b]-J[b],nrm(aim[b]))
        if b.startswith('finger') and curl:
            s=b[-1]
            if b[6]!='1':r=R[p]@np.array(Matrix.Rotation(math.radians(curl if b[8]!='3' else curl*.7),3,Vector(ax[s])))
            else:r=R[p]@np.array(Matrix.Rotation(math.radians(24),3,Vector(ax[s])))
        R[b]=r
    M=np.stack([np.c_[R[b],Pp[b]-R[b]@J[b]] for b in BN]);S=np.einsum('ij,jkl->ikl',WM,M);o=np.einsum('ikl,il->ik',S,np.c_[v,np.ones(len(v))])
    E={b:(Pp[b],Pp[b]+R[b]@(T[b]-J[b]),R[b]) for b in BN};E['grip']={s:(E['finger3-1.'+s][0]*.45+E['finger3-2.'+s][1]*.30+E['finger1-2.'+s][1]*.25) for s in'LR'};return o,E
def tube(pts,rad,mat,name='tube',n=10,flat=None,cap=True):
    pts=np.array(pts,float);rad=np.broadcast_to(rad,len(pts));vs=[];fs=[];u=None
    for i,p in enumerate(pts):
        d=nrm(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]);a=np.cross(d,[0,0,1.]) if u is None else u-d*(u@d)
        if np.linalg.norm(a)<1e-3:a=np.cross(d,[0,1.,0])
        u=nrm(a);w=np.cross(d,u);sx,sy=flat or(1,1)
        for k in range(n):t=k/n*6.28318;vs.append(p+(u*math.cos(t)*sx+w*math.sin(t)*sy)*rad[i])
    for i in range(len(pts)-1):
        for k in range(n):fs.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
    if cap:fs+= [tuple(range(n))[::-1],tuple(range((len(pts)-1)*n,len(pts)*n))]
    return mesh(name,vs,fs,mat)
def rev(prof,o,axis,mat,n=32,name='rev',sq=(1,1),front=None):
    """Bryła obrotowa: prof [(promień, wysokość)], oś i środek w świecie."""
    z=nrm(axis);x=np.cross([0,1.,0] if abs(z[1])<.9 else [1.,0,0],z);x=nrm(x);y=np.cross(z,x);vs=[];fs=[]
    for r,h in prof:
        for k in range(n):t=k/n*6.28318;vs.append(np.array(o)+z*h+x*math.cos(t)*r*sq[0]+y*math.sin(t)*r*sq[1])
    for i in range(len(prof)-1):
        for k in range(n):fs.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
    return mesh(name,vs,fs,mat)
def plate(poly,o,x,y,mat,thick=.01,bulge=0.,uvc=None,grid=22,name='plate',mats=None,pat=None):
    """Płyta o obrysie poly(u,v)->bool w układzie x,y; wypukła. pat(u,v)->numer materiału."""
    x,y=nrm(x),nrm(y);z=np.cross(x,y);xs=np.linspace(-1,1,grid*2+1);(hw,hh,inside)=poly;vs=[];ix={};fs=[];mi=[]
    ny=int(grid*2*hh/hw)|1;ys=np.linspace(-1,1,ny)
    def V_(i,j):
        if (i,j) not in ix:
            v=ys[j];w=inside(v);u=xs[i]*w;ix[i,j]=len(vs);vs.append(np.array(o)+x*u*hw+y*v*hh+z*(bulge*(1-min(1,u*u))-bulge*.25*v*v))
        return ix[i,j]
    for j in range(ny-1):
        for i in range(grid*2):
            fs.append((V_(i,j),V_(i+1,j),V_(i+1,j+1),V_(i,j+1)));u=(xs[i]+xs[i+1])/2*inside((ys[j]+ys[j+1])/2);mi.append(pat(u,(ys[j]+ys[j+1])/2) if pat else 0)
    ob=mesh(name,vs,fs);me=ob.data
    for q in (mats or [mat]):me.materials.append(q)
    me.polygons.foreach_set('material_index',mi);t=ob.modifiers.new('t','SOLIDIFY');t.thickness=thick;t.offset=-1;return ob
def shield(kind,o,nx,up,cu,pt=0):
    """nx: normalna na zewnątrz."""
    n=nrm(nx);up=nrm(np.array(up)-n*(np.array(up)@n));x=np.cross(up,n);tm=team_mat();cr=m.cloth('#e8dcc0',rough=.7);wd=m.leather('#4a2f1c');rim=m.leather('#5b3a22') if kind!='round' else m.steel('#8d9298',.45)
    if kind=='kite':hw,hh,f=.29,.56,lambda v:math.sqrt(max(0,1-((v-.45)/.55)**2)) if v>.45 else max(.02,1-((.45-v)/1.45)**1.7)
    elif kind=='tall':hw,hh,f=.34,.62,lambda v:1 if v<.75 else max(.3,1-((v-.75)/.25)**2*.6)
    else:hw=hh=(.40 if kind=='round' else .27);f=lambda v:math.sqrt(max(0.0004,1-v*v))
    def pat(u,v):
        a=math.atan2(v,u);r=math.hypot(u,v)
        if abs(u)>f(v)*.93-.0 or (kind in('round','small') and r>.92) or v<-.985 or v>.98:return 2
        if pt and kind=='round':return (1 if abs(u)<.13 or abs(v)<.13 else 0) if pt==1 else 1 if .50<r<.72 else 0
        if pt and kind=='small':return (1 if int((a+math.pi)/(2*math.pi)*6)%2 else 0) if pt==1 else 1 if r<.45 else 0
        if pt and kind=='kite':return (1 if abs(v-.30-u*.55)<.15 else 0) if pt==1 else 1 if u>0 else 0
        if kind=='round':return 1 if int((a+math.pi)/(2*math.pi)*8+(r*1.6 if cu in('nord','celt') else 0))%2 else 0
        if kind=='small':return 1 if .52<r<.68 or r<.2 else 0
        if kind=='tall':return 1 if abs(u)>.62 or abs(v)>.8 else 0
        if cu in('west','ital'):return 1 if abs(u)<.16 or abs(v-.42)<.085 else 0
        if cu=='slav':return 1 if abs(v-.45-u*.5)<.10 or abs(v-.02-u*.5)<.10 else 0
        if cu=='rus':return 1 if v>.62 or abs(v-.1)<.12 else 0
        return 1 if .35<math.hypot(u,(v-.4)*1.9)<.55 else 0
    plate((hw,hh,f),o,x,up,None,.022,.07 if kind!='tall' else .03,mats=[tm,cr,rim],pat=pat,grid=26)
    if kind!='tall':c=np.array(o)+n*(.06 if kind!='kite' else .055)+up*(.0 if kind!='kite' else .22);rev([(.0001,.062),(.03,.056),(.055,.036),(.068,.010),(.085,.004),(.088,-.004)],c,n,m.steel('#b9bec4',.3))
def team_mat():
    q=m.cloth(TC[0],sheen=.2,rough=.75);q['team']=1;return q
def helmet(k,E,v,cu,plume=None,hr=None):
    hd=E['head'];R=hd[2];up=R@np.array([0,0,1.]);fw=R@np.array([0,-1.,0]);sd=np.cross(fw,up);w=v[SC];c0=w.mean(0);top=(w@up).max();c=c0+up*(top-c0@up);loc=(w-c0);rx=np.abs(loc@sd).max()*1.10;ry=np.abs(loc@fw).max()*1.07;c=c-fw*((loc@fw).max()+(loc@fw).min())*-.5;st=m.steel();gd=m.gold('#c9983a',.35)
    def rv(p,mt,n=36):return rev([(r,h) for r,h in p],c,up,mt,n,'helm',(rx,ry) if abs(up[2])>.0 else (ry,rx))
    # rev: x = [0,1,0] x z, więc x to bok
    if k in('nasal','cone','plumed','kettle'):
        h={'nasal':.085,'cone':.115,'plumed':.10,'kettle':.05}[k];p=[(1.06,-.075),(1.07,-.03),(1.0,.0),(.80,.035),(.45,h*.72),(.12,h*.97),(.001,h)]
        if k=='cone' and cu in('isl','rus','byz'):p=[(1.06,-.075),(1.10,-.03),(1.04,.01),(.70,.055),(.28,.095),(.07,.135),(.02,.185),(.001,.19)]
        if k=='kettle':p=[(1.75,-.075),(1.7,-.065),(1.08,-.045),(1.04,0),(.8,.03),(.4,.05),(.001,.055)]
        rv(p,st);rv([(1.09,-.080),(1.12,-.078),(1.12,-.055),(1.08,-.053)],gd if k!='nasal' or cu in('byz','rus') else st)
        for s in range(4):a=s*math.pi/2+.785;tube([c+up*hh+(sd*math.cos(a)*rx+fw*math.sin(a)*ry)*r*1.01 for r,hh in p[1:-1]],.0045,gd if k!='nasal' else st,n=6)
        if k in('nasal','kettle') or cu in('rus','byz'):
            if k!='kettle':b=c+fw*ry*1.09-up*.065;plate((.012,.042,lambda v_:1.),b-up*.035,sd,up,st,.006)
        if k in('cone','plumed') and cu in('isl','rus','byz'):
            j=[i for i in pick('body',lambda q,b:q[1]>5.6 and (abs(q[0])>.45 or q[2]<.45))];part(v,j,m.mail(),.018,'avent',1)
        if plume:
            P0=np.repeat((c+up*(h+.0))[None],420,0)+np.random.default_rng(2).normal(0,.006,(420,3));strands('plume',P0,np.repeat((up*1.2-fw*.8)[None],420,0)+np.random.default_rng(3).normal(0,.28,(420,3)),np.random.default_rng(4).uniform(.2,.34,420),m.hair(plume,.6),.0022,8,.30,.03,.2)
    elif k=='turban':
        rng=np.random.default_rng(5);mt=team_mat() if False else m.cloth('#ece2cc')
        for q in range(6):t=q/5;tl=rng.uniform(-.2,.2);tube([c+up*(-.055+.075*t+math.sin(a+q)*.10*tl)+(sd*math.cos(a)*rx+fw*math.sin(a)*ry)*(1.10-.35*t*t) for a in np.linspace(0,6.283,30)],.020-.004*t,mt,n=8)
        rv([(1.0,-.03),(.9,.02),(.5,.055),(.001,.07)],team_mat())
    elif k=='fur':
        rv([(1.05,-.04),(1.0,.0),(.75,.05),(.35,.09),(.001,.10)],team_mat());q=rv([(1.06,-.085),(1.2,-.08),(1.22,-.04),(1.06,-.03)],m.leather('#4a2f1c'));vv=np.array([z.co for z in q.data.vertices]);rng=np.random.default_rng(1);i=rng.integers(0,len(vv),5000);nn=vv[i]-c;nn/=np.linalg.norm(nn,axis=1,keepdims=True);strands('f',vv[i]+rng.normal(0,.006,(5000,3)),nn+rng.normal(0,.3,nn.shape),rng.uniform(.015,.03,5000),m.hair('#6e4a2c',.6),.0012,4,.1)
        if plume:P0=np.repeat((c+up*.08)[None],200,0);strands('plume',P0,np.repeat((up*1.6-fw*.4)[None],200,0)+rng.normal(0,.12,(200,3)),rng.uniform(.18,.26,200),m.hair(plume,.6),.002,6,.12)
    elif k=='cap':rv([(1.06,-.055),(1.08,-.02),(.98,.015),(.6,.045),(.001,.055)],m.cloth('#7a5a3a'));rv([(1.05,-.065),(1.14,-.06),(1.14,-.04),(1.06,-.035)],m.cloth('#5b4028'))
    elif k=='veil':
        j=pick('body',lambda q,b:q[1]>5.35 and not(-.12<q[1]-7.15<.30 and q[2]>.55 and abs(q[0])<.62));mt=m.cloth('#2c4070');part(v,j,mt,.014,'veil',1,.004)
        for q in range(4):t=q/3;tube([c+up*(-.05+.065*t+math.sin(a+q)*.012)+(sd*math.cos(a)*rx+fw*math.sin(a)*ry)*(1.10-.3*t*t) for a in np.linspace(0,6.283,30)],.019,mt,n=8)
        rv([(1.0,-.03),(.9,.02),(.5,.055),(.001,.07)],mt)
SC=np.unique(np.concatenate([F[k] for k in pick('body',lambda c,b:c[1]>7.35)]))
HAIRS=pick('body',lambda c,b:c[1]>6.7 and (c[1]>7.75 or c[2]<.35 and abs(c[0])<.9))
BRD=pick('body',lambda c,b:6.05<c[1]<6.85 and c[2]>.45 and not(abs(c[0])<.25 and 6.5<c[1]<6.72))
def skirt(v,E,z1,mat,off,rng,amp=.02,ride=False,z0=None,gap=None):
    from portrait import drape
    hip=(E['upperleg01.L'][0]+E['upperleg01.R'][0])/2;z0=z0 or hip[2]+.16;t=v[TID];q=(t[:,2]>z1-.02)&(t[:,2]<z0+.03)&(np.abs(t[:,0]-hip[0])<.45);return drape(t[q],(hip[0],hip[1]),z0,z1,gap or (.10 if not ride else .5),off,mat,9,amp,16,96,rng,gap2=gap or (.35 if not ride else 1.2),thick=.006,flare=.03)
ARMS=('shoulder01','upperarm','lowerarm','wrist','finger','metacarpal')
TORS=pick('helper-tights',lambda c,b:not b.startswith(('foot','toe')));TID=np.unique(np.concatenate([F[k] for k in pick('helper-tights',lambda c,b:not b.startswith(ARMS[1:]))]))
TOP=pick('helper-tights',lambda c,b:not b.startswith(('upperleg','lowerleg','foot','toe')) or c[1]>.2);LEG=pick('helper-tights',lambda c,b:b.startswith(('upperleg','lowerleg','root','pelvis','spine05')) and c[1]<.9)
HAND=pick('body',lambda c,b:b.startswith(('wrist','finger','metacarpal')));FOOT=pick('helper-tights',lambda c,b:b.startswith(('foot','toe','lowerleg02')) and c[1]<-6.6) or pick('body',lambda c,b:b.startswith(('foot','toe')))
# ---------- koń ----------
def horse(col,gait,rng,cloth=None,war=False):
    """gait: faza 0..1 albo None gdy stoi. Koń patrzy w -y, grzbiet na ok. 1.46 m."""
    obs=[];mt=m.skin('#000000') if False else None;hm=coat(col);g=(lambda k:0.) if gait is None else (lambda k:math.sin((gait+k)*2*math.pi))
    def loft(p,r,sq=(1,1)):obs.append(tube(p,r,hm,'k',18,sq))
    bob=0. if gait is None else .03*math.sin(gait*4*math.pi);Z=lambda q:[(x,y,z+bob) for x,y,z in q]
    loft(Z([(0,.80,1.22),(0,.72,1.22),(0,.52,1.20),(0,.25,1.13),(0,-.05,1.09),(0,-.35,1.12),(0,-.58,1.17),(0,-.72,1.20)]),[.13,.245,.305,.292,.305,.315,.280,.16],(.94,1.06))
    nod=0 if gait is None else .05*g(.1);loft(Z([(0,-.50,1.24),(0,-.68,1.42),(0,-.84,1.62),(0,-.98,1.78+nod),(0,-1.05,1.84+nod)]),[.27,.215,.165,.125,.095],(.66,1.12))
    hz=1.86+nod;loft(Z([(0,-1.00,hz),(0,-1.09,hz-.01),(0,-1.20,hz-.10),(0,-1.33,hz-.24),(0,-1.42,hz-.34),(0,-1.46,hz-.39)]),[.085,.128,.118,.082,.074,.054],(.76,1.05))
    for s in(-1,1):
        loft(Z([(s*.055,-1.02,hz+.06),(s*.065,-1.03,hz+.13),(s*.06,-1.05,hz+.20)]),[.030,.032,.006],(1,.5))
        for fr,ph in((1,0. if s>0 else .5),(0,.55 if s>0 else .05)):
            a=g(ph);l=max(0,g(ph+.25))
            if fr:
                if gait is None:loft([(s*.14,-.50,1.12),(s*.15,-.52,.86),(s*.14,-.50,.62),(s*.14,-.50,.50),(s*.14,-.50,.20),(s*.14,-.54,.10)],[.17,.125,.080,.058,.052,.064]);hf=(s*.14,-.56,.0)
                else:
                    kx=-.50-.24*a-.10*l;kz=.60+.16*l;fx=kx-.10*a+.22*l;fz=.10+.26*l;loft(Z([(s*.14,-.50,1.12),(s*.15,(-.5+kx)/2-.02,.86),(s*.14,kx,kz),(s*.14,(kx+fx)/2,(kz+fz)/2),(s*.14,fx,fz)]),[.17,.125,.080,.052,.062]);hf=(s*.14,fx-.03,fz-.10+bob)
            else:
                if gait is None:loft([(s*.13,.56,1.15),(s*.16,.52,.88),(s*.14,.62,.62),(s*.14,.68,.52),(s*.14,.64,.22),(s*.14,.60,.10)],[.24,.175,.096,.066,.055,.066]);hf=(s*.14,.57,.0)
                else:
                    kx=.52-.22*a;hx=kx+.16;hz2=.58+.12*l;fx=hx-.06-.16*a+.14*l;fz=.10+.20*l;loft(Z([(s*.13,.56,1.15),(s*.16,kx,.88),(s*.14,hx,hz2),(s*.14,(hx+fx)/2,(hz2+fz)/2),(s*.14,fx,fz)]),[.24,.175,.088,.058,.066]);hf=(s*.14,fx-.02,fz-.10+bob)
            rev([(.082,0),(.074,.055),(.060,.095),(.0001,.098)],hf,(0,0,1),m.leather('#2a1d16',.4),16)
    ctx={'object':obs[0],'active_object':obs[0],'selected_editable_objects':obs,'selected_objects':obs}
    with bpy.context.temp_override(**ctx):bpy.ops.object.join()
    b=obs[0];r=b.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=.017;s_=b.modifiers.new('s','SMOOTH');s_.factor=.6;s_.iterations=9;r.use_smooth_shade=True
    mc=m.hair({'#ddd2c0':'#cfc6b4','#e6ddcd':'#d8cfbd'}.get(col,'#17110e' if col!='#a9743f' else '#d8bd8a'),.5);k=2600;t=rng.random(k);P0=np.c_[rng.normal(0,.012,k),np.interp(t,[0,.35,.7,1],[-.52,-.66,-.84,-1.0]),np.interp(t,[0,.35,.7,1],[1.50,1.63,1.80,1.95+nod])+bob];strands('mane',P0,np.c_[np.sign(rng.random(k)-.25)*.9,rng.normal(.15,.2,k),np.full(k,.35)],rng.uniform(.16,.30,k),mc,.0022,8,.35,.03,.3,rng)
    k=1500;tw=0 if gait is None else .5;strands('tail',np.repeat(np.array([[0,.90,1.28+bob]]),k,0)+rng.normal(0,.02,(k,3)),np.c_[rng.normal(0,.12,k),np.full(k,.8+tw),np.full(k,-.1)]+rng.normal(0,.08,(k,3)),rng.uniform(.65,.95,k),mc,.0032,10,.30 if gait is None else .16,.02,.25,rng)
    for s in(-1,1):bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=.017,location=(s*.068,-1.145,hz-.02+bob));bpy.context.object.data.materials.append(m.flat('#0e0806',.08))
    le=m.leather('#3a2213',.45);gd=m.gold('#c9983a',.35)
    for y,z,ry in((-1.30,hz-.21,.082),(-1.13,hz-.02,.125)):tube([(math.cos(a)*ry*.80,y+math.sin(a)*ry*.55,z+math.sin(a)*ry*.95+bob) for a in np.linspace(0,6.283,20)],.011,le,n=6)
    for s in(-1,1):tube([(s*.062,-1.33,hz-.20+bob),(s*.095,-1.11,hz-.0+bob)],.010,le,n=6);tube([(s*.065,-1.34,hz-.24+bob),(s*.12,-1.0,1.50+bob),(s*.05,-.42,1.60+bob)],.006,le,n=6)
    tube([(math.cos(a)*.245,-.62+.05*math.sin(a),1.20+math.sin(a)*.27+bob) for a in np.linspace(0,6.283,26)],.013,le,n=8,flat=(1,1))
    # białe odmiany i napierśnik z zawieszkami
    for a in (np.linspace(3.5,5.9,9) if not war else ()):rev([(.001,.010),(.018,.006),(.020,0)],(math.cos(a)*.262,-.62+.05*math.sin(a)-.035,1.20+math.sin(a)*.285+bob),(math.cos(a),-.8,0),gd,10)
    dk=m.flat('#140c08',.35)
    for sx in(-1,1):
        for q_,r_,sq_ in(((sx*.040,-1.462,hz-.375+bob),.013,(.6,.9,1.2)),((sx*.088,-1.150,hz+.012+bob),.021,(.5,1.25,.9))):bpy.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=8,radius=r_,location=q_);bpy.context.object.scale=sq_;bpy.context.object.data.materials.append(dk)
    for sx in(-1,1):tube([(sx*.052,-1.475,hz-.425+bob),(sx*.066,-1.41,hz-.385+bob),(sx*.070,-1.36,hz-.345+bob)],.004,dk,n=5)
    if war:gx.barding(b,team_mat(),m.gold('#c9983a',.5),rng,bob)
    # czaprak i siodło
    vs=[];fs=[];nn=26;yy=np.linspace(-.40,.34,12)
    for j,y in enumerate(yy):
        for i in range(nn+1):a=math.radians(-24)+(math.radians(228))*i/nn;vs.append((math.cos(a)*.315,y,1.115+math.sin(a)*.345*(1.02 if a<3.2 else 1)+bob))
    if war:vs=[(x,y,z) for x,y,z in vs];yy=yy[:4]
    for j in range(11 if not war else 0):
        for i in range(nn):fs.append((j*(nn+1)+i,j*(nn+1)+i+1,(j+1)*(nn+1)+i+1,(j+1)*(nn+1)+i))
    if war:fs=[(0,1,nn+2,nn+1)]
    o=mesh('cz',vs,fs);o.data.materials.append(team_mat());o.data.materials.append(m.gold('#c9983a',.5));o.data.polygons.foreach_set('material_index',[1 if (n%nn in(0,1,nn-1,nn-2) or n//nn in(0,10)) else 0 for n in range(len(fs))]);q=o.modifiers.new('t','SOLIDIFY');q.thickness=.014
    tube([(0,-.24,1.47+bob),(0,-.20,1.50+bob),(0,0,1.475+bob),(0,.18,1.50+bob),(0,.23,1.55+bob)],[.10,.16,.17,.18,.11],m.leather('#6b3f22',.4),n=18,flat=(1,.35));return bob
@m.cached
def coat(c):
    s=m.N('coat');n=s.noise(3.2,6,.55);h=m.lin(c);r=s.ramp(n,0,[(.35,.1),(.68,.2)]);r.color_ramp.elements[0].color=(h[0]*.62,h[1]*.58,h[2]*.55,1);r.color_ramp.elements[1].color=(min(1,h[0]*1.12),min(1,h[1]*1.1),min(1,h[2]*1.08),1);co=s.n('ShaderNodeTexCoord');xy=s.n('ShaderNodeSeparateXYZ');s.l(co,'Object',xy,0);ad=s.n('ShaderNodeMath',operation='MULTIPLY_ADD');ad.inputs[1].default_value=.12;s.l(n,0,ad,0);s.l(xy,2,ad,2);lr=s.ramp(ad,0,[(.30,.85),(.62,0.)]);mx=s.n('ShaderNodeMix',data_type='RGBA');mx.inputs[7].default_value=(h[0]*.10,h[1]*.09,h[2]*.09,1) if sum(h[:3])<1.2 else (h[0]*.5,h[1]*.5,h[2]*.5,1);s.l(lr,0,mx,0);s.l(r,0,mx,6);s.l(mx,2,s.b,'Base Color');s.set(Roughness=.62,Sheen_Weight=.5,Sheen_Roughness=.4,Specular_IOR_Level=.3);f=s.noise(120,3,.6);s.bump(f,0,.15,.004);return s.m
# ---------- broń ----------
def weapon(k,g,d,E=None):
    g=np.array(g,float);d=nrm(d);wd=m.wood('#8a6238');st=m.steel('#c4c9ce',.22);s=np.cross(d,[0,1.,0]);s=nrm(s) if np.linalg.norm(s)>.05 else np.array([1.,0,0])
    def blade(o,L,w):plate((w,L/2,lambda v:max(.03,(1-v)*.62 if v>-.35 else .55+.2*(v+1))),o+d*L/2,s,d,st,.007)
    if k in('spear','lance'):
        a,b=(.85,1.10) if k=='spear' else(.80,1.42);tube([g-d*a,g+d*b],.0125 if k=='spear' else .017,wd,n=8);blade(g+d*(b-.02),.26,.034);rev([(.017,-.08),(.019,0),(.012,.02)],g+d*b,d,st,10)
        if k=='lance':
            t=team_mat();vs=[];fs=[]
            for i in range(9):
                for j in(0,1):q=i/8;vs.append(g+d*(b-.10-.30*j*(1-q*.75)-.03)+np.array([0,1.,0])*(q*.46+.018)+np.array([1.,0,0])*.03*math.sin(q*7)+np.array([0,0,-1.])*q*.07)
            for i in range(8):fs.append((i*2,i*2+1,i*2+3,i*2+2))
            mesh('prop',vs,fs,t).modifiers.new('t','SOLIDIFY').thickness=.003
    if k=='axe':
        tube([g-d*.45,g+d*.72],.0155,wd,n=8);f=np.array([0,-1.,0]);f=nrm(f-d*(f@d));pts=[(-.02,.03),(.10,.05),(.19,.15),(.215,.0),(.19,-.15),(.10,-.04),(-.02,-.03)];v0=[g+d*(.60+y)+f*x for x,y in pts];n_=np.cross(d,f);th=[.012,.010,.001,.001,.001,.010,.012];vs=[p+n_*t for p,t in zip(v0,th)]+[p-n_*t for p,t in zip(v0,th)];q=len(pts);mesh('ax',vs,[tuple(range(q)),tuple(range(2*q-1,q-1,-1))]+[(i,(i+1)%q,(i+1)%q+q,i+q) for i in range(q)],st,smooth=False)
    if k=='sword':plate((.026,.42,lambda v:max(.06,1-max(0,v-.8)*4.4)),g+d*.50,s,d,st,.007);tube([g+d*.075-s*.095,g+d*.075+s*.095],.010,m.gold('#c9983a',.35),n=8);tube([g-d*.07,g+d*.07],.013,m.leather('#3a2213'),n=8);rev([(.001,-.024),(.026,-.012),(.028,.0),(.018,.018),(.001,.022)],g-d*.088,d,m.gold('#c9983a',.35),14)
    if k=='sabre':
        f=np.array([0,1.,0]);tube([g+d*(.07+t*.80)+f*.13*t*t for t in np.linspace(0,1,14)],[.020]*11+[.016,.010,.002],st,n=8,flat=(.25,1.1));tube([g+d*.07-f*.07,g+d*.07+f*.07],.009,m.gold('#c9983a',.35),n=8);tube([g-d*.08,g+d*.06],.013,m.leather('#3a2213'),n=8)
    if k=='pitch':tube([g-d*.8,g+d*.95],.014,wd,n=8);[tube([g+d*.93+s*x*.2,g+d*1.0+s*x,g+d*1.22+s*x],[.009,.009,.003],m.steel('#6d6a66',.5),n=6) for x in(-.07,0,.07)];tube([g+d*.96-s*.07,g+d*.96+s*.07],.010,m.steel('#6d6a66',.5),n=6)
def bow(g,aim,pull,nock,big=1.):
    up=np.array([0,0,1.]);a=nrm(aim);up=nrm(up-a*(up@a));L=.82*big;t=np.linspace(-1,1,21);bend=.16+.20*pull;P=[np.array(g)+up*x*L*(1-.10*pull)-a*bend*(abs(x)**1.8) for x in t];tube(P,[.008+.010*(1-abs(x)) for x in t],m.wood('#6e4526'),n=8);n_=np.array(nock) if pull>0 else (P[0]+P[-1])/2;tube([P[0],n_,P[-1]],.0025,m.flat('#e6dcc4',.6),n=5)
    if pull>0:tube([n_,n_+a*.86],.0055,m.wood('#b08a55'),n=6);rev([(.0001,.06),(.011,.0),(.006,-.005)],n_+a*.86,a,m.steel(),8);[plate((.014,.05,lambda v:1.),n_+a*.09+np.array(q)*.012,q,a,m.cloth('#e6dcc4'),.002) for q in(nrm(np.cross(a,up)),up)]
def quiver(o,d,mt='#6b3f22'):
    d=nrm(d);rev([(.001,-.30),(.045,-.30),(.055,.16),(.050,.16),(.045,.0)],o,d,m.leather(mt),16);rng=np.random.default_rng(3)
    for i in range(9):q=np.array(o)+rng.normal(0,.018,3);tube([q,q+d*.32],.005,m.wood('#b08a55'),n=5);plate((.014,.045,lambda v:1.),q+d*.28,np.cross(d,[0,1.,.2]),d,m.cloth(['#e6dcc4','#b03a2a'][i%2]),.002)
def cape(v,E,c,rng,wind=0.):
    a,b=E['upperarm01.L'][0],E['upperarm01.R'][0];n=E['neck01'][0];mt=m.cloth(c,sheen=.6);W=24;Hh=16;vs=[];fs=[];fw=nrm(np.cross(b-a,[0,0,1.]));fw=fw if fw@(E['head'][2]@np.array([0,-1.,0]))>0 else -fw;ph=rng.random(3)*6
    L=1.02*(1 if E['head'][0][2]<1.8 else .62)
    for j in range(Hh):
        t=j/(Hh-1)
        for i in range(W):s=i/(W-1);p=a*(1-s)+b*s;p=p+(p-n)*(.10+.42*t)*np.array([1,1,0]);y=.10+.10*math.sin(s*math.pi)+t*(.10+wind*.5)+.032*t*math.sin(s*24+ph[0])+.015*math.sin(t*6+ph[1]);vs.append(p-fw*y+np.array([0,0,.05+.05*math.sin(s*math.pi)*(1-t)-L*t*(1-.35*wind)]))
    for j in range(Hh-1):
        for i in range(W-1):fs.append((j*W+i,j*W+i+1,(j+1)*W+i+1,(j+1)*W+i))
    o=mesh('cape',vs,fs,mt,None,True,1);o.modifiers.new('t','SOLIDIFY').thickness=.008;tube([a+np.array([0,0,.055])+fw*.02,n+fw*.13-np.array([0,0,.02]),b+np.array([0,0,.055])+fw*.02],.012,mt,n=8);q=n+fw*.145-np.array([0,0,.02]);rev([(.001,.012),(.022,.006),(.024,0)],q,fw,m.gold(),16)
# ---------- zestawy ----------
KIT={'e_zak':dict(horse='#2b2725',cape='#f2efe6',tunic='#f2efe6',plume='#1d1a18'),'e_mon':dict(horse='#8a6238',armor='lamel',ac='#7a4a2a',head='cone',plume='#1d140f',beard='#1d140f'),'e_pol':dict(horse='#ddd2c0',plume='#f2ead8',cape='#ece2cc'),'e_hre':dict(horse='#2b2725',cape='#d9a336',plume='#d9a336'),'e_fra':dict(horse='#e6ddcd',plume='#d9a336',cape='#2c4f9e'),'e_eng':dict(armor='mail',shield='round',cape='#6e4527',beard='#8a5a3a'),'e_sco':dict(head='bare',tunic='#b08a4c',shield='round',cape='#3f6b46',beard='#9a4420'),'e_den':dict(armor='mail',cape='#9b1f2c',beard='#c49a55'),'e_nor':dict(armor='mail',shield='round',cape='#475866',beard='#cdab68'),'e_swe':dict(head='fur',tunic='#5f9cc6',cape='#6a4327',beard='#b98a45',shield='round'),'e_hun':dict(head='fur',horse='#8a5a30',plume='#f2ead8',cape='#9b1f2c'),'e_rus':dict(head='fur',horse='#4a3a30',tunic='#2f2a28',armor='lamel'),'e_byz':dict(head='plumed',armor='lamel',ac='#c79a3e',cape='#6f3a92',plume='#b3202f',beard='#c49a55'),'e_ven':dict(head='cone',armor='leather',ac='#7f1c42',cape='#d9a336'),'e_cas':dict(head='cone',horse='#ddd2c0',cape='#9b1f2c'),'e_egy':dict(head='turban',skin='#5d3a22',tunic='#ece2cc'),'e_rum':dict(head='plumed',horse='#2b2725',armor='lamel',plume='#2f9f9a'),'e_pap':dict(horse='#e6ddcd',cape='#9b1f2c',plume='#9b1f2c'),'e_sic':dict(horse='#74462a',cape='#5563a4'),'e_alm':dict(head='veil',skin='#8f5c38',tunic='#2f4268',shield='tall'),'e_wal':dict(head='bare',tunic='#5f7f3f',cape='#9b1f2c'),'e_ire':dict(head='bare',tunic='#c99a3a',cape='#2f7a48',beard='#8f3f1c')}
CUOF=dict(pol='slav',hre='west',fra='west',eng='west',sco='celt',den='nord',nor='nord',swe='nord',hun='slav',rus='rus',byz='byz',ven='ital',cas='west',egy='isl',rum='isl',pap='ital',sic='ital',alm='isl',wal='celt',ire='celt',zak='west',mon='isl')
BASE=dict(e_zak='knight',e_mon='harch',e_pol='knight',e_hre='knight',e_fra='knight',e_eng='spear',e_sco='spear',e_den='axe',e_nor='spear',e_swe='axe',e_hun='harch',e_rus='harch',e_byz='axe',e_ven='xbow',e_cas='light',e_egy='bow',e_rum='harch',e_pap='knight',e_sic='knight',e_alm='spear',e_wal='bow',e_ire='axe')
STEP={0:{'L':(.03,-.085,0,0),'R':(-.03,.085,0,0)},1:{'L':(.0,-.30,0,-.12),'R':(.0,.27,.07,.42)},2:{'L':(.0,.27,.07,.42),'R':(.0,-.30,0,-.12)},3:{'L':(.04,-.20,0,0),'R':(-.05,.20,0,0)},4:{'L':(.03,-.36,0,0),'R':(-.04,.27,.05,.32)}}
# Trzej różni ludzie w każdym oddziale: hełm, twarz, zarost, odzienie, tarcza i maść konia.
HEAD={'west':dict(levy=('coif','hood','straw'),spear=('nasal','kettle','cone'),axe=('nasal','cone','kettle'),bow=('hood','coif','kettle'),xbow=('kettle','nasal','hood'),light=('cone','nasal','kettle'),harch=('cone','hood','nasal'),knight=('nasal','cone','nasal')),'rus':dict(levy=('fur','cap','hood'),spear=('cone','nasal','cone'),axe=('cone','nasal','fur'),bow=('hood','fur','cap'),xbow=('kettle','cone','fur'),light=('fur','cone','fur'),harch=('fur','cone','fur'),knight=('cone','nasal','cone')),'isl':dict(levy=('turban','cap','turban'),spear=('cone','turban','cone'),axe=('cone','cone','turban'),bow=('turban','cone','turban'),xbow=('turban','cone','turban'),light=('turban','cone','turban'),harch=('turban','cone','turban'),knight=('cone','cone','cone'))}
COAT=['#74462a','#2b2725','#a9743f','#cfc4b2','#5a3520','#8a5a30','#4a3a30']
def figure(t,cu,fr,KX=None):
    """Buduje postać w początku układu, twarzą w -y."""
    if t=='civ':from folk import civil;return civil(cu,fr,KX)
    K={**KIT.get(t,{}),**(KX or {})};b=BASE.get(t,t);cu=CUOF.get(t[2:],cu) if t in KIT else cu;isl=cu=='isl';var=K.get('var',0);rng=np.random.default_rng(K.get('seed',7)+var*13);unik=t in KIT;cav=b in('light','harch','knight')
    if b=='siege':from trebuchet import engine;engine(fr)
    else:
        a={0:0.,1:1.,2:-1.,3:.3,4:.7}[fr];z=0;aim={}
        if cav:
            gait=None if fr==0 else {1:.12,2:.62,3:.30,4:.85}[fr];hc_=K.get('horse') or {('light','isl'):'#a9743f',('light','rus'):'#5a3520',('harch','isl'):'#cfc4b2',('harch','rus'):'#4a3a30',('knight','rus'):'#2b2725',('knight','isl'):'#ddd2c0'}.get((b,cu)) or {'light':'#74462a','harch':'#8a5a30','knight':'#5a3520'}[b];hc_=hc_ if not var else [q for q in COAT if q!=hc_][(var*2+len(t+cu))%6];bob=horse(hc_,gait,rng,None,b=='knight');z=1.50-.90+bob
            for sd,q in(('L',1),('R',-1)):aim['upperleg01.'+sd]=(q*.62,-.50,-.62);aim['lowerleg01.'+sd]=(q*.02,.16,-1);aim['foot.'+sd]=(q*.15,-1,-.25)
        else:
            aim['ik']=STEP[fr] if b!='axe' or fr!=0 else {'L':(.05,-.10,0,0),'R':(-.05,.10,0,0)};aim['ugnij']=(.0,.0,.0,.02,.05)[fr]
        lean=(0,.05,.05,-.07,.20)[fr] if not cav else (0,.10,.10,-.04,.16)[fr]
        S3=lambda x,y,z_:(x,y,z_)
        # ręce: L tarcza/łuk, R broń
        shoot=b in('bow','harch');sh=b in('spear','levy','light','knight') and K.get('shield')!='none' or b=='axe' and K.get('shield')
        if b=='levy':sh=False
        if shoot:
            if fr<3:aim.update({'upperarm01.L':(.35,-.35,-1),'lowerarm01.L':(.10,-1,-.05),'upperarm01.R':(-.3,.1,-1),'lowerarm01.R':(.25,-1,-.35)})
            else:aim.update({'upperarm01.L':(.25,-1,.12),'lowerarm01.L':(.12,-1,.12),'upperarm01.R':(-1,-.25 if fr==4 else .15,.10),'lowerarm01.R':(.95,-.55,.12) if fr==4 else (.96,-.30,.10)})
        elif b=='xbow':aim.update({'upperarm01.L':(.10,-.75,-.75),'lowerarm01.L':(-.30,-1,.30 if fr>2 else 0),'upperarm01.R':(-.40,-.15,-1),'lowerarm01.R':(.45,-1,.45 if fr>2 else .05)})
        else:
            aim.update({'upperarm01.L':(.45,-.40,-.85),'lowerarm01.L':(-.25,-1,.10)})
            if b in('spear','levy'):aim.update({0:{'upperarm01.R':(-.40,-.10,-1),'lowerarm01.R':(-.10,-.80,.25)},1:{'upperarm01.R':(-.4,-.1,-1),'lowerarm01.R':(-.1,-.8,.2)},2:{'upperarm01.R':(-.4,-.2,-1),'lowerarm01.R':(-.1,-.8,.2)},3:{'upperarm01.R':(-.75,.35,.15),'lowerarm01.R':(-.05,-.35,1)},4:{'upperarm01.R':(-.45,-.75,.35),'lowerarm01.R':(.10,-1,.25)}}[fr])
            else:aim.update({0:{'upperarm01.R':(-.45,-.15,-1),'lowerarm01.R':(-.10,-.85,.35)},1:{'upperarm01.R':(-.45,-.1,-1),'lowerarm01.R':(-.1,-.85,.35)},2:{'upperarm01.R':(-.45,-.25,-1),'lowerarm01.R':(-.1,-.85,.35)},3:{'upperarm01.R':(-.65,.10,.75),'lowerarm01.R':(.10,.25,1)},4:{'upperarm01.R':(-.35,-.95,.10),'lowerarm01.R':(.15,-1,-.15)}}[fr])
            if b=='levy' or b=='axe' and not sh:aim.update({'upperarm01.L':(.25,-.55,-.85),'lowerarm01.L':(-.60,-.80,.05)})
        aim.update(K.get('aim') or {})
        fs_=sum(map(ord,t+cu))+var*37;old=.25 if K.get('beard') else (.1,.42,.0)[var];v0=shape(K.get('sex','male'),'young','max' if b in('axe','knight') else 'average','average',{'head/head-age-incr':.3,**{k_:q_ for k_,q_ in fc.features(np.random.default_rng(fs_),fs_,0,34).items() if not k_.startswith('expression')}},('old',K.get('old',old)));v,E=rigpose(v0,aim,(0,-.02 if cav else 0,z),lean,0.)
        if not cav:dz=v[BID][:,2].min();v[:,2]-=dz;E={k:((q[0]-[0,0,dz],q[1]-[0,0,dz],q[2]) if k!='grip' else {x:y-[0,0,dz] for x,y in q.items()}) for k,q in E.items()}
        sk=m.skin(K.get('skin') or (('#a8734c','#8f5c38','#b98658') if isl else ('#d09570','#c08058','#dca888'))[var]);part(v,pick('body',lambda c,bb:c[1]>5.75 or bb.startswith(('wrist','finger','metacarpal','lowerarm02'))),sk,name='body',sub=1);blush0(sk)
        for sd in'lr':
            i=np.unique(np.concatenate([F[k] for k in range(len(F)) if G[k]==f'helper-{sd}-eye']));w=v[i];bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=.0155,location=w.mean(0));bpy.context.object.data.materials.append(m.flat('#2a1a10',.1))
        hc=K.get('beard') or ('#1d140f' if isl else {'nord':'#b98f50','celt':'#8f4a20','byz':'#2a1a12','ital':'#33211a'}.get(cu,'#5a3a22'))
        if var and not isl:hc=[q for q in ('#3a2416','#a87a3e','#6e3f1e','#c9a562','#241812') if q!=hc][(var*2+len(t))%4]
        elif var==2:hc='#6b6058'
        hm=m.hair(hc);hd=K.get('head') or {'levy':'coif' if cu not in('rus','slav') else 'fur','spear':'nasal','axe':'nasal','bow':'hood','xbow':'kettle','light':'cone','harch':'cone','knight':'nasal'}.get(b,'bare')
        if isl and not K.get('head'):hd={'levy':'turban','bow':'turban','light':'turban','harch':'turban','xbow':'turban'}.get(b,'cone')
        if cu in('rus','byz') and not K.get('head') and hd=='nasal':hd='cone'
        if not isl and cu=='rus' and b in('light','harch') and not K.get('head'):hd='fur'
        if var and not K.get('head') and not unik:hd=HEAD['isl' if isl else 'rus' if cu in('rus','byz') else 'west'][b][var]
        if hd=='bare' or hd in('cap','fur','kettle','coif','straw'):gx.hairdo(v,E,hm,rng,.12 if hd=='bare' else .055)
        if K.get('beard') or isl or cu in('rus','nord','byz') and b!='levy' and var!=2 or var==1:
            if hd!='veil':P0,N0=scatter(v,BRD,3000,rng);strands('b',P0,N0*.6+np.array([0,-.1,-.8]),rng.uniform(.035,.085 if K.get('beard') else .05,3000),hm,.0012,6,.25,.05,.4,rng)
        east=cu in('isl','rus','byz');ar=K.get('armor') or {'axe':'lamel' if east else 'mail','knight':'mail','spear':'lamel' if cu=='rus' else 'gamb','xbow':'gamb','light':'leather','harch':'lamel' if east else 'leather'}.get(b);trm=m.cloth('#d8b45a') if not isl else m.cloth('#e9dcb8');ac=K.get('ac');tu=m.cloth(K['tunic']) if K.get('tunic') else team_mat();hipz=E['upperleg01.L'][0][2]
        lg=m.cloth((None,'#5a5a52','#7d5a3a')[var] or {'isl':'#cdbb98','nord':'#6a5a48','celt':'#7a6248'}.get(cu,'#6b5540'));part(v,LEG,m.mail('#9aa0a6') if b=='knight' or b=='axe' and t in KIT else lg,.012,'leg',1);part(v,FOOT,m.leather(['#4a2f1c','#3a2618','#5e3d24'][(len(t+cu)+var)%3]),.009,'boot',1)
        if not isl and not cav:part(v,pick('helper-tights',lambda c,bb:bb.startswith('lowerleg') and c[1]>-7 and int(c[1]*5)%2==0),m.cloth('#a08a64'),.016,'wrap',1)
        mt={'mail':m.mail(ac or '#aab0b6'),'leather':m.leather(ac or ('#7a4f2e','#5b3b24','#94683c')[var]),'gamb':quilt(ac or (None,'#a88a5c','#ddd0b4')[var] or {'isl':'#c9a878','rus':'#b9a684'}.get(cu,'#cdb98c')),'lamel':m.steel(ac or '#9aa1a8',.34) if b!='harch' or t in KIT else m.leather(ac or '#8a4f2a',.4)}.get(ar);drop=.62 if not cav else .34
        soft_=gx.soft;soft_(part(v,TOP,tu,.021,'tun',1),12);g_=skirt(v,E,hipz-K.get('long',(.40 if not cav else .30)*(1.4 if isl else 1)),tu,.020,rng,.015,cav)[1];gx.ends(g_,trm,.0065)
        if ar:
            sl=pick('helper-tights',lambda c,bb:not bb.startswith(('upperleg','lowerleg','foot','toe','wrist','finger','metacarpal')) and (ar=='mail' and not bb.startswith('lowerarm02') or not bb.startswith(('lowerarm','upperarm02'))) or c[1]>.2 and bb.startswith('upperleg'))
            if ar=='lamel':
                sm_=quilt('#8a5a3a') if b!='harch' else m.leather('#5a3a22');soft_(part(v,sl,sm_,.024,'podbicie',1,.004),6);nz_=E['neck01'][0][2];gx.lamellar(v,E,mt,m.leather('#5a2f1c'),nz_-.115,hipz-(.10 if not cav else .05),.050,cav)
                for q in(1,-1):
                    sh_=E['upperarm01.'+('L' if q>0 else 'R')];ax=nrm(sh_[1]-sh_[0]);[rev([(.074-.004*k_,.0),(.086-.004*k_,.052),(.080-.004*k_,.052),(.070-.004*k_,.0)],sh_[0]+ax*(.005+.042*k_),ax,mt,20) for k_ in range(4)]
            else:soft_(part(v,sl,mt,.026,'arm',1,.004),4 if ar=='mail' else 8);skirt(v,E,hipz-(.27 if ar=='mail' else .16),mt,.034,rng,.010,cav)
        if b=='knight' or ar=='mail' and t in KIT and not cav:      # surkot w barwie państwa na kolczudze
            sc_=team_mat() if not K.get('tunic') else tu;soft_(part(v,pick('helper-tights',lambda c,bb:not bb.startswith(('upperarm','lowerarm','upperleg','lowerleg','foot','toe','wrist','finger','metacarpal','shoulder01')) or c[1]>.2 and bb.startswith('upperleg')),sc_,.040,'surkot',1,.004),12);g_=skirt(v,E,hipz-(.36 if not cav else .26),sc_,.064,rng,.018,cav)[1];gx.ends(g_,trm,.007)
        if b in('bow','xbow','axe','spear','harch','light','knight'):   # karwasze
            part(v,pick('helper-tights',lambda c,bb:bb.startswith('lowerarm') and abs(c[0])>3.6),m.leather('#5a3520',.5) if b not in('axe','knight') else m.steel('#9aa1a8',.35),.022,'karwasz',1,.003)
        if b in('spear','axe','xbow','light','knight','harch'):gx.sword(E,isl or b=='harch')
        if b in('bow','xbow'):tube(gx.around(v,E['spine02'][0]+np.array([0,.0,.02]),(.62,0,.78),.034),.012,m.leather('#3f2415',.45),n=6,flat=(1.5,.6))
        w=v[np.unique(np.concatenate([F[k] for k in pick('helper-tights',lambda c,bb:.95<c[1]<1.35 and not bb.startswith(ARMS))]))];cc=w.mean(0);bl_=gx.around(v,cc,(0,0,1),.029+(.029 if ar else 0)+(.016 if b=='knight' else 0));tube(bl_,.014,m.leather('#3a2213',.4),n=8,flat=(.6,1.4));f0=min(bl_,key=lambda q:q[1])+np.array([0,-.010,0]);rev([(.012,.006),(.026,.010),(.028,0)],f0,(0,-1,0),m.gold(),16)
        if ar in('mail','lamel') and hd in('nasal','kettle','cone','plumed') and not(ar=='lamel' and east and hd=='cone'):part(v,pick('body',lambda q,bb:q[1]>5.5 and not(q[2]>.42 and abs(q[0])<.62 and 6.05<q[1]<7.75)),mt,.013,'coif',1,.004)
        if hd in('coif','hood','straw'):
            from folk import headwear;headwear(hd,v,E,hm,('#5f4a30','#46503a','#6b3f2c')[var],None,rng)
        elif hd!='bare':helmet(hd,E,v,cu,K.get('plume'))
        if K.get('cape'):cape(v,E,K['cape'],rng,.55 if fr in(1,2,4) and cav else .15 if fr else 0)
        gR,gL=E['grip']['R'],E['grip']['L']
        if K.get('prop'):K['prop'](gR,gL,E)
        if b=='spear':weapon('spear',gR,{0:(0,-.05,1),1:(0,-.22,1),2:(0,-.16,1),3:(.0,-1,.10),4:(.04,-1,-.10)}[fr])
        if b=='levy' and K.get('arm')!=False:weapon('pitch',gR,{0:(.0,-.25,1),1:(.05,-.35,1),2:(.05,-.3,1),3:(.1,-1,.25),4:(.1,-1,-.05)}[fr])
        if b=='axe':weapon('axe',gR,{0:(.15,-.45,1),1:(.1,-.4,1),2:(.1,-.5,1),3:(-.05,.55,1),4:(.1,-1,.10)}[fr])
        if b=='light':weapon('sabre' if isl else 'spear',gR,{0:(0,-.15,1),1:(0,-.6,1),2:(0,-.5,1),3:(0,.3,1),4:(0,-1,.05)}[fr] if isl else {0:(0,-.08,1),1:(0,-.45,1),2:(0,-.4,1),3:(0,-1,.25),4:(0,-1,-.10)}[fr])
        if b=='knight':weapon('lance',gR,{0:(0,-.06,1),1:(0,-.38,1),2:(0,-.34,1),3:(.03,-1,.42),4:(.05,-1,-.02)}[fr])
        if sh:
            k=K.get('shield') or {'light':'small' if isl or cu in('slav','rus') else 'round','spear':'round' if isl or cu in('nord','celt') else 'kite','knight':'round' if isl else 'kite'}.get(b,'round');n_=(.80,-.62,.05);u=(0,-.10 if not cav else .25,1);shield(k,gL+np.array([.055,-.05,-.12 if k=='kite' else -.1 if k=='tall' else .0]),n_,u,cu,var)
        if shoot:
            ai=(.10,-1,.10) if fr>2 else (.25,-.55,-.8);dr=fr>2;bow(gL,ai,(1. if fr==3 else .0) if dr else 0,gR,.80 if cav or isl else 1.12);quiver(E['spine02'][0]+np.array([-.10,.19,.12]) if not cav else E['upperleg01.R'][0]+np.array([-.20,.08,.05]),(-.35,.10,1))
        if b=='xbow':
            a_=nrm((gL-gR)+np.array([0,-.12,.02]));o=gR-a_*.05;tube([o-a_*.22,o+a_*.62],[.026,.018],m.wood('#6e4526'),n=10,flat=(1,1.3));sd=nrm(np.cross(a_,[0,0,1.]));t_=np.linspace(-1,1,13);P=[o+a_*(.58-.17*abs(x)**1.7)+sd*x*.40 for x in t_];tube(P,[.009+.010*(1-abs(x)) for x in t_],m.steel('#6d7278',.4),n=8);nk=o+a_*(.18 if fr==3 else .40);tube([P[0],nk,P[-1]],.003,m.flat('#e6dcc4'),n=5);tube([o+a_*.18+np.array([0,0,.028]),o+a_*.60+np.array([0,0,.028])],.007,m.wood('#b08a55'),n=6);quiver(E['upperleg01.L'][0]+np.array([.20,.05,-.05]),(.1,.2,1),'#4a2f1c')
def soldier(t,cu,fr,out,px=192,var=0):
    s=reset(px,px,40,True,.45);world((.55,.62,.72),.75);figure(t,cu,fr,dict(var=var))
    el,az=math.radians(13),math.radians(36);T=np.array([0,0,(74-48)/26.3*0+.99]);d=np.array([math.cos(az)*math.cos(el),-math.sin(az)*math.cos(el),math.sin(el)]);camera(T+d*20,T,50,3.65);light('SUN',(3,-6,8),(0,0,0),3.6,c=(1,.92,.80),angle=.12);light('SUN',(2,7,4),(0,0,0),1.5,c=(1,.86,.66),angle=.1);light('SUN',(9,-2,1),(0,0,0),.7,c=(.75,.85,1),angle=.6)
    s.view_settings.look='AgX - Medium High Contrast';render(out)
    # przejście maski: barwa państwa na biało, reszta na czarno
    s.view_settings.view_transform='Raw';s.view_settings.look='None';s.view_settings.exposure=0;s.cycles.samples=12;s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=False
    w_,k_=[],[]
    for nm,cc in(('w','#ffffff'),('k','#000000')):
        q=bpy.data.materials.new(nm);q.use_nodes=True;n=q.node_tree;n.nodes.clear();e=n.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=m.lin(cc);oo=n.nodes.new('ShaderNodeOutputMaterial');n.links.new(e.outputs[0],oo.inputs[0]);(w_ if nm=='w' else k_).append(q)
    for o in bpy.data.objects:
        if hasattr(o.data,'materials'):
            for i,q in enumerate(o.data.materials):
                if q:o.data.materials[i]=w_[0] if q.get('team') else k_[0]
    render(out.replace('.png','_m.png'))
def blush0(mt):pass
@m.cached
def quilt(c):
    s=m.N('quilt');h=m.lin(c);co=s.n('ShaderNodeTexCoord');w=s.n('ShaderNodeTexWave',Scale=9.,Distortion=.3,Detail=1.);w.bands_direction='X';s.l(co,'Object',w,'Vector');n=s.noise(9,6,.6);r=s.ramp(n,0,[(.3,.1),(.7,.2)]);r.color_ramp.elements[0].color=(h[0]*.6,h[1]*.57,h[2]*.52,1);r.color_ramp.elements[1].color=h;s.l(r,0,s.b,'Base Color');s.set(Roughness=.9,Sheen_Weight=.3);b=s.bump(w,0,.9,.02);s.bump(n,0,.3,.008,b);return s.m
ALL=[f'{t}:{c}' for t in('levy','spear','axe','bow','xbow','light','harch','knight') for c in('west','rus','isl')]+['siege:west']+[k+':x' for k in KIT]
if __name__=='__main__':
    L=ALL if sys.argv[2]=='all' else sys.argv[2].split(',');st=int(sys.argv[3]) if len(sys.argv)>3 else 1;o=int(sys.argv[4]) if len(sys.argv)>4 else 0;fr=[int(x) for x in os.environ.get('FR','01234')]
    for x in L[o::st]:
        t,c=x.split(':')
        for vr in [int(q) for q in os.environ.get('VAR','0').split(',')]:
            if t=='siege' and vr:continue
            for f in fr:
                fn=f'{sys.argv[1]}/{t}_{c}_{f}{"v%d"%vr if vr else ""}.png'
                if os.path.exists(fn.replace('.png','_m.png')):continue
                q=time.time();soldier(t,c,f,fn,int(os.environ.get('PX','192')),vr);print(t,c,f,vr,round(time.time()-q,1),flush=True)
