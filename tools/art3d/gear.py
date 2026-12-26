# Wyposażenie wojsk: pancerz lamelkowy, surkot, pasy, miecz w pochwie, karwasze, włosy i kropierz konia.
import math,numpy as np,bpy;import mats as m;from human import *
def soft(o,k=12,f=.6):
    q=o.modifiers.new('w','SMOOTH');q.factor=f;q.iterations=k;o.modifiers.move(len(o.modifiers)-1,0);return o
def around(v,c,nrm_,off,n=44,w=.035):
    """Linia wokół tułowia w płaszczyźnie o normalnej nrm_, odsunięta od ciała o off."""
    import soldier as S
    k=S.nrm(nrm_);a=S.nrm(np.cross([0,1.,0],k));b=np.cross(k,a);p=v[S.TID]-c;p=p[(abs(p@k)<w)&(np.linalg.norm(p,axis=1)<.42)];t=np.arctan2(p@b,p@a);r=np.hypot(p@a,p@b);R=[]
    for x in np.linspace(-math.pi,math.pi,n,endpoint=False):d=abs((t-x+math.pi)%(2*math.pi)-math.pi)<.20;R.append(r[d].max() if d.any() else np.nan)
    R=np.array(R);i=np.arange(n);g=~np.isnan(R);R=np.interp(i,i[g],R[g],period=n);R=(np.roll(R,1)+R*2+np.roll(R,-1))/4+off
    return [c+a*math.cos(x)*q+b*math.sin(x)*q for x,q in zip(np.r_[i,0]*2*math.pi/n-math.pi,np.r_[R,R[0]])]
def lamellar(v,E,mt,edge,z0,z1,off=.040,ride=False):
    """Rzędy płytek na zakładkę wokół tułowia."""
    import soldier as S;from portrait import drape
    hip=(E['upperleg01.L'][0]+E['upperleg01.R'][0])/2;t=v[S.TID];q=t[(t[:,2]>z1-.02)&(t[:,2]<z0+.03)&(np.abs(t[:,0]-hip[0])<.36)];nr=max(5,int((z0-z1)/.044));nc=46;o,g=drape(q,(hip[0],hip[1]),z0,z1,.02,off-.008,edge,5,.0,nr+1,nc,None,gap2=.02 if not ride else .5,thick=.004);vs=[];fs=[]
    for j in range(nr):
        for i in range(nc):
            a,b,c,d=g[j,i],g[j,i+1],g[j+1,i+1],g[j+1,i];n=np.cross(d-a,b-a);n=n/max(1e-9,np.linalg.norm(n));n=n if n@(a-[hip[0],hip[1],a[2]])>0 else -n;s=.06;A=a+(b-a)*s;B=b-(b-a)*s;C=c-(c-d)*s+(c-b)*.22;D=d+(c-d)*s+(d-a)*.22;m1=(C+D)/2+(c-b)*.10;k=len(vs);vs+=[A+n*.003,B+n*.003,C+n*.011,m1+n*.012,D+n*.011,(A+B+C+D)/4+n*.013];fs+=[(k,k+1,k+5),(k+1,k+2,k+5),(k+2,k+3,k+5),(k+3,k+4,k+5),(k+4,k,k+5)]
    return mesh('lamelki',vs,fs,mt,smooth=False),g
def ends(g,mt,w=.007):
    """Lamówka na dole tkaniny."""
    import soldier as S;return S.tube([p for p in g[-1]],w,mt,'lamowka',6)
def sword(E,curved=False,side=1):
    import soldier as S
    p=E['upperleg01.L'][0]+np.array([.135*side,.03,.10]);d=S.nrm((.12*side,.62,-1));le=m.leather('#4a2716',.45);gd=m.gold('#c9983a',.35);pts=[p+d*t*.80+np.array([0,.10*t*t*(1 if curved else 0),0]) for t in np.linspace(0,1,10)];S.tube(pts,[.024]*8+[.020,.008],le,'pochwa',10,flat=(1.25,.55));[S.tube([p+d*q,p+d*(q+.035)],.027,gd,'okucie',10,flat=(1.25,.6)) for q in(.0,.25)]
    x=S.nrm(np.cross(d,[1.,0,0]));S.tube([p-d*.025-x*.085,p-d*.025+x*.085],.009,gd,n=8);S.tube([p-d*.03,p-d*.13],.012,m.leather('#2a1710'),n=8);S.rev([(.001,-.022),(.022,-.010),(.024,.004),(.001,.022)],p-d*.15,d,gd,14)
def hairdo(v,E,mat,rng,ln=.08,n=6500):
    import soldier as S
    P,N=scatter(v,S.HAIRS,n,rng);H=E['head'][2];strands('h',P,N*.62+H@np.array([0,.55,-.30])+np.c_[np.sign(P[:,0]-P[:,0].mean())*.35,np.zeros((n,2))],rng.uniform(ln*.75,ln*1.15,n),mat,.0012,8,.20,.03,.5,rng)
def barding(b,mt,trim,rng,bob=0.):
    """Kropierz: tkanina na grzbiecie i szyi konia oraz opadająca na boki z fałdami."""
    from portrait import drape;import soldier as S
    dg=bpy.context.evaluated_depsgraph_get();e=b.evaluated_get(dg);me=e.to_mesh();V_=np.array([q.co for q in me.vertices]);N_=np.array([q.normal for q in me.vertices]);f=[tuple(p.vertices) for p in me.polygons];e.to_mesh_clear()
    z=V_[:,2]-bob;y=V_[:,1];neck=(y<-.50)&(z>1.10+(-.50-y)*1.05)&(y>-.93);ok=(z>1.02)&(y>-.60)&(y<.88)|neck;g=[q for q in f if all(ok[i] for i in q)];ids,inv=np.unique(np.array([i for q in g for i in q]),return_inverse=True);k=0;h=[]
    for q in g:h.append(tuple(inv[k:k+len(q)]));k+=len(q)
    mesh('kropierz',V_[ids]+N_[ids]*.017,h,mt)
    P=V_[(z>.98)&(y>-.80)&(y<.92)];P=np.r_[P,[[x_,-.80,1.1+bob] for x_ in(-.12,0,.12)]];o,g=drape(P,(0,.05),1.16+bob,.56+bob*.5,.02,.024,mt,10,.026,20,170,rng,gap2=.50,thick=.005,flare=.05);S.tube(list(g[-1]),.011,trim,'lamowka',6);S.tube([p+np.array([p[0]*.02,0,0]) for p in g[-3]],.005,trim,'lamowka',5);return o
