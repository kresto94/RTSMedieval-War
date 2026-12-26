# Szczegółowe domy do scen wydarzeń: zrąb, szachulec, kamień, strzecha, dachówki, drzwi i okiennice.
import math,numpy as np,bpy;import mats as m,build3 as b3;from build3 import rot,stone,DARK;from human import strands
RC={}   # barwa pokrycia według materiału
def tiles(c='#a5533a',*a,**k):q=b3.tiles(c,*a,**k);RC[q.name]=('t',c);return q
def thatch(c='#b08d4e'):q=b3.thatch(c);RC[q.name]=('s',c);return q
def shade(c,k):return '#'+''.join('%02x'%max(0,min(255,round(int(c[i:i+2],16)*k))) for i in(1,3,5))
def mixc(a,b,k):return '#'+''.join('%02x'%round(int(a[i:i+2],16)*(1-k)+int(b[i:i+2],16)*k) for i in(1,3,5))
def beam(B,mat,p,q,w=.16,t=None,up=(0,0,1)):
    """Belka o przekroju w na t między dwoma punktami."""
    p,q=np.array(p,float),np.array(q,float);d=q-p;L=np.linalg.norm(d);d/=L;u=np.array(up,float);u=u-d*(u@d)
    if np.linalg.norm(u)<1e-3:u=np.array([1.,0,0])-d*d[0]
    u/=np.linalg.norm(u);s=np.cross(d,u);t=t or w;v=[e+s*i*w/2+u*j*t/2 for e in(p,q) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]
    f=[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)];uv=[(0,0),(w,0),(w,t),(0,t)]*2+[(0,0),(w,0),(w,L),(0,L)]*4;B.add(mat,v,f,uv)
def rod(B,mat,p,q,r,n=9,end=None):
    """Okrągły bal z jaśniejszym czołem."""
    p,q=np.array(p,float),np.array(q,float);d=q-p;L=np.linalg.norm(d);d/=L;u=np.cross(d,[0,0,1.]);u=u/np.linalg.norm(u) if np.linalg.norm(u)>1e-3 else np.array([1.,0,0]);s=np.cross(d,u);A=np.linspace(0,2*math.pi,n,endpoint=False);v=[e+(u*math.cos(a)+s*math.sin(a))*r for e in(p,q) for a in A]
    B.add(mat,v,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],[z for i in range(n) for z in((i/n*r*6,0),((i+1)/n*r*6,0),((i+1)/n*r*6,L),(i/n*r*6,L))],True);B.add(end or mat,v,[tuple(range(n))[::-1],tuple(range(n,2*n))])
def house(B,x,y,w,d,h,z,wall,roof,a=0.,rh=None,win=True,chim=False,glow=None,frame=None,hip=0.):
    """Szczyt z drzwiami patrzy w -y, potem obrót a. Układ lokalny: u w bok, v w głąb."""
    g=np.random.default_rng(int(abs(x*733+y*1319)*10)%99991);U=lambda p,q:float(g.uniform(p,q));rh=rh or w*.62;kind=wall.name.split('.')[0];rk,rc=RC.get(roof.name,('n','#c9c4b8'));W,D=w/2,d/2
    P=lambda u,v,q:(*rot((x+u,y+v),a,(x,y)),z+q);wd=frame or m.wood('#5e3f24');dk=m.wood('#4a3220',.8);bd=[m.wood(c,.8) for c in('#7a5636','#6a4a2e','#866040')];iron=m.steel('#3c3f44',.6,.8);st=stone('#a89c86',.42,.5)
    bx=lambda mt,u,v,ww,dd,q0,q1:b3.box(B,mt,x+u,y+v,ww,dd,z+q0,z+q1,a,(x,y));bm=lambda mt,p,q,ww=.16,t=None:beam(B,mt,P(*p),P(*q),ww,t)
    bx(st,0,0,w+.24,d+.24,-1.5,.42)
    jet=.42 if kind=='plaster' and h>4.3 and g.random()<.75 else 0.;h1=2.55;F0=-D;F1=-D-jet
    # ---- ściany
    if kind=='logs':
        ends=m.wood('#a88458',.8);lg=[m.wood(c,.55) for c in('#6e4e32','#7a583a','#624528')];bx(dk,0,0,w-.12,d-.12,.3,h+.05);r=.165;n=int((h-.36)/.30)
        for i in range(n+1):
            q=.50+i*.30
            for s in(-1,1):
                e=U(.22,.40);rod(B,lg[int(g.integers(3))],P(-W-e,s*D,q),P(W+U(.22,.40),s*D,q),r*U(.94,1.05),9,ends);rod(B,lg[int(g.integers(3))],P(s*W,-D-U(.22,.40),q+.15),P(s*W,D+e,q+.15),r*U(.94,1.05),9,ends)
    else:
        bx(wall,0,0,w,d,.3,h)
        if jet:bx(wall,0,-D-jet/2,w,jet,h1,h);[bm(wd,(u,-D-jet-.12,h1-.02),(u,-D+.3,h1-.02),.16,.2) for u in np.linspace(-W+.1,W-.1,7)]
        if kind=='plaster':
            def fw(p,q,q0,q1):
                """Szachulec na ścianie od p do q między wysokościami."""
                p,q=np.array(p,float),np.array(q,float);L=np.linalg.norm(q-p);n=max(2,round(L/1.45));pt=lambda t,zz:(*(p+(q-p)*t),zz);[bm(wd,pt(0,zz),pt(1,zz),.12,.20) for zz in(q0+.08,q1-.08)];mid=(q0+q1)/2+.1
                for i in range(n+1):bm(wd,pt(i/n,q0),pt(i/n,q1),.19 if i in(0,n) else .14,.12)
                for i in range(n):
                    if q1-q0>1.9:bm(wd,pt(i/n,mid),pt((i+1)/n,mid),.10,.13)
                    if i in(0,n-1):s=i==0;bm(wd,pt((i+(0 if s else 1))/n,mid if q1-q0>1.9 else q1),pt((i+(1 if s else 0))/n,q0),.10,.13)
            e=.03
            for s in(-1,1):fw((s*(W+e),-D),(s*(W+e),D),.42,h1);fw((s*(W+e),F1),(s*(W+e),D),h1,h)
            fw((-W,-D-e),(W,-D-e),.42,h1);fw((-W,F1-e),(W,F1-e),h1,h);fw((-W,D+e),(W,D+e),.42,h)
        else:
            q_=stone('#cfc4ac',.5,.7)
            for su in(-1,1):
                for sv in(-1,1):
                    for i in range(int((h-.4)/.42)):L=.62 if i%2 else .38;bx(q_,su*(W-L/2+.05),sv*(D-(1-L)/2+.05),L,1-L,.42+i*.42,.42+i*.42+.39)
    # ---- szczyty z desek albo tynku
    sag=lambda v:-.11*(1-min(1,(v/D)**2)) if rk!='n' else 0.;hz=lambda u:h+rh*(1-abs(u)/W)
    for v,s in((F1,-1),(D,1)):
        if kind=='plaster':
            B.add(wall,[P(-W,v,h),P(W,v,h),P(0,v,h+rh)],[(0,1,2) if s<0 else(2,1,0)],[(0,0),(w,0),(W,rh)] if s<0 else[(W,rh),(w,0),(0,0)]);o=v+s*.04;bm(wd,(0,o,h),(0,o,h+rh-.1),.15,.12);k=.45;bm(wd,(-W*(1-k),o,h+rh*k),(W*(1-k),o,h+rh*k),.14,.12);[bm(wd,(q*W*.5,o,h),(q*W*.5,o,h+rh*k),.12,.11) for q in(-1,1)];[bm(wd,(q*W*.5,o,h+.05),(0,o,h+rh*k),.10,.10) for q in(-1,1)]
        else:
            n=int(w/.24);bw=w/n/2+.004;B.add(dk,[P(-W+.05,v-s*.03,h-.1),P(W-.05,v-s*.03,h-.1),P(0,v-s*.03,h+rh-.05)],[(0,1,2) if s<0 else(2,1,0)])
            for i in range(n):u=-W+(i+.5)*w/n;q=hz(u);B.add(bd[int(g.integers(3))],[P(u-bw,v+s*.03*(i%2),h-.1),P(u+bw,v+s*.03*(i%2),h-.1),P(u+bw,v+s*.03*(i%2),max(h,hz(u+bw))),P(u-bw,v+s*.03*(i%2),max(h,hz(u-bw)))],[(0,1,2,3) if s<0 else(3,2,1,0)],[(0,0),(.23,0),(.23,q-h),(0,q-h)] if s<0 else[(0,q-h),(.23,q-h),(.23,0),(0,0)])
            bm(wd,(-W,v+s*.10,h),(W,v+s*.10,h),.16,.2)
    # ---- drzwi i okna
    lt=glow or DARK()
    def face(f,t,q,o=0.):
        """Punkt na ścianie f: 0 front, 1 prawa, 2 lewa, 3 front piętra; o wystaje na zewnątrz."""
        return P(t,F0-o,q) if f==0 else P(W+o,t,q) if f==1 else P(-W-o,t,q) if f==2 else P(t,F1-o,q)
    out=.10 if kind=='logs' else .0
    def slab(mt,f,t0,t1,q0,q1,o0,o1):
        c=[face(f,t,q,o) for o in(o0+out,o1+out) for t,q in((t0,q0),(t1,q0),(t1,q1),(t0,q1))];fl=f==2;F=[(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)];B.add(mt,c,[t[::-1] for t in F] if fl else F,[(0,0),(t1-t0,0),(t1-t0,q1-q0),(0,q1-q0)]*5)
    def door(f,t,ww=1.05,hh=2.0):
        q0=.42;slab(DARK(),f,t-ww/2,t+ww/2,q0,q0+hh,.0,.05);n=5
        for i in range(n):u=t-ww/2+(i+.5)*ww/n;slab(bd[int(g.integers(3))],f,u-ww/n/2+.008,u+ww/n/2-.008,q0+.02,q0+hh-.02,.03,.085+U(0,.012))
        [slab(iron,f,t-ww/2+.04,t+ww*.28,q0+hh*k,q0+hh*k+.07,.08,.115) for k in(.18,.78)];[slab(wd,f,t+s*(ww/2+.09)-.09,t+s*(ww/2+.09)+.09,q0,q0+hh+.18,.0,.17) for s in(-1,1)];slab(wd,f,t-ww/2-.26,t+ww/2+.26,q0+hh,q0+hh+.2,.0,.2);slab(iron,f,t+ww*.33,t+ww*.38,q0+hh*.46,q0+hh*.58,.08,.15)
        slab(st,f,t-ww*.8,t+ww*.8,.0,.20,.0,.75);slab(st,f,t-ww*.65,t+ww*.65,.18,.41,.0,.42)
    def window(f,t,q,ww=.72,hh=.92,sh=True):
        slab(lt,f,t-ww/2,t+ww/2,q,q+hh,.0,.04);[slab(wd,f,t+s*(ww/2+.05)-.05,t+s*(ww/2+.05)+.05,q-.05,q+hh+.05,.0,.13) for s in(-1,1)];slab(wd,f,t-ww/2-.14,t+ww/2+.14,q+hh,q+hh+.12,.0,.16);slab(wd,f,t-ww/2-.16,t+ww/2+.16,q-.13,q-.02,.0,.22);slab(wd,f,t-.022,t+.022,q,q+hh,.03,.08);slab(wd,f,t-ww/2,t+ww/2,q+hh*.55-.02,q+hh*.55+.02,.03,.08)
        if sh:
            mt=m.wood(['#7a5636','#5f6b52','#7d4634','#4f6370'][int(g.integers(4))],.8)
            for s in(-1,1):
                k=ww*.56;t0=t+s*(ww/2+.12);op=U(.04,.30)
                for i in range(3):
                    e0,e1=i/3,(i+1)/3-.03;c=[face(f,t0+s*k*e,qq,.07+out+op*e+oo) for oo in(0,.035) for e,qq in((e0,q-.03),(e1,q-.03),(e1,q+hh+.03),(e0,q+hh+.03))];F=[(0,1,2,3),(3,2,1,0),(4,5,6,7),(7,6,5,4),(0,1,5,4),(2,3,7,6),(1,2,6,5),(3,0,4,7)];B.add(mt,c,F,[(0,0),(.2,0),(.2,hh),(0,hh)]*8)
                [B.add(iron,[face(f,t0+s*k*e,q+hh*zz+dz,.115+out+op*e) for e,dz in((0,-.03),(.92,-.03),(.92,.03),(0,.03))],[(0,1,2,3),(3,2,1,0)]) for zz in(.2,.8)]
    dt=U(-.22,.22)*w;door(0,dt);two=h>4.
    if win:
        for t in(-W*.62,W*.62):
            if abs(t-dt)>1.25:window(0,t,1.2)
        if two:[window(3,t,h1+.62,.66,.86) for t in((-W*.5,W*.5) if w<7.5 else(-W*.58,0,W*.58))]
        if rh>3:window(3,0,h+rh*.16,.5,.62,False)
        for f in(1,2):
            n=max(1,int(d/2.9))
            for i in range(n):
                t=-D+(i+.5)*d/n;window(f,t,1.2,.66,.84,i%2==0)
                if two:window(f,t,h1+.62,.62,.80,True)
    # ---- dach
    o=.55;sl=math.hypot(W,rh);k=(W+o)/W;Y0,Y1=F1-.5,D+.5;S=np.array([W,rh])/sl
    def on(s,v,t,up=0.):
        """Punkt na połaci: t metrów od kalenicy w dół."""
        return P(s*(t*S[0]+up*S[1]),v,h+rh-t*S[1]+up*S[0]+sag(v))
    L=sl*k;th=.10 if rk=='t' else .34 if rk=='s' else .30;nv=8;vs=np.linspace(Y0,Y1,nv+1)
    for s in(-1,1):
        for i in range(nv):
            c=[on(s,v,t,e) for e in(0,th) for v,t in((vs[i],0),(vs[i],L),(vs[i+1],L),(vs[i+1],0))];F=[(4,5,6,7),(1,2,6,5)]+([(0,1,5,4)] if i==0 else [])+([(2,3,7,6)] if i==nv-1 else [])+[(3,2,1,0)];F=F if s<0 else [q[::-1] for q in F];uvq=[(vs[i],L),(vs[i],0),(vs[i+1],0),(vs[i+1],L)];B.add(roof if rk!='t' else dk,c,F,(uvq if s<0 else uvq[::-1])*len(F),rk!='t')
        [beam(B,wd,on(s,v,L-.62,-.09),on(s,v,L-.02,-.09),.10,.14) for v in np.arange(Y0+.15,Y1,.72)]
        for v in(Y0-.02,Y1+.02):beam(B,wd,on(s,v,.0,-.02),on(s,v,L+.05,-.02),.07,.26)
    if rk=='t':
        pal=[m.leather(mixc(shade(rc,q),t,.38),.88) for q,t in((.62,'#4a3a30'),(.74,'#7a4a30'),(.84,'#6a5a44'),(.94,'#8a5a34'),(1.04,'#8a6a4a'))];tw,tl=.25,.33;nr=int(L/tl)+1;nc=int((Y1-Y0)/tw);jb=g.random((2,nr,nc,3))
        for si,s in enumerate((-1,1)):
            for r in range(nr):
                t1=L+.06-r*tl;t0=max(0,t1-tl*1.35)
                for c in range(nc+1):
                    v=Y0+(c+(.5 if r%2 else 0))*tw;j=jb[si,r,min(c,nc-1)]
                    if v+tw>Y1+.13 or j[0]<.008:continue
                    dt_,ow=(j[1]-.5)*.05,(j[2]-.5)*.02;pts=[(v+.006,t0),(v+tw-.006,t0),(v+tw-.006,t1-.07+dt_),(v+tw*.72,t1+dt_),(v+tw*.28,t1+dt_),(v+.006,t1-.07+dt_)];lo=[on(s,p,t,th+(.008 if t==t0 else .055+ow)) for p,t in pts];un=[on(s,p,t,th-.01+(0 if t==t0 else .03)) for p,t in pts[2:]]
                    F=[(0,1,2,3,4,5),(2,6,7,3),(3,7,8,4),(4,8,9,5)];F=F if s>0 else [q[::-1] for q in F];B.add(pal[int(j[1]*97)%5],lo+un,F,[(0,0)]*sum(len(q) for q in F))
        for i in range(int((Y1-Y0)/.4)):v=Y0+i*.4;rod(B,pal[i%5],np.array(P(0,v,h+rh+sag(v)+.05)),np.array(P(0,v+.43,h+rh+sag(v+.4)+.07)),.13+.01*(i%2),10)
    elif rk=='s':
        n=int(1500*L*(Y1-Y0)/10);nq=[]
        for s in(-1,1):
            v=g.uniform(Y0,Y1,n);t=L*g.random(n)**.85;e=n//5;t[:e]=L-g.uniform(0,.15,e);v[e:e+e//3]=np.where(g.random(e//3)<.5,Y0+g.uniform(-.02,.1,e//3),Y1-g.uniform(-.02,.1,e//3));A=np.array([on(s,p,q,th*U(.92,1.02)+.01) for p,q in zip(v,t)]);dn=np.array(on(s,0,1.))-np.array(on(s,0,0.));nm=np.array(on(s,0,0.,1.))-np.array(on(s,0,0.));strands('strzecha',A,dn[None]+nm[None]*g.uniform(-.02,.16,(n,1))+g.normal(0,.10,(n,3)),g.uniform(.25,.60,n),b3.gmat(shade(rc,U(.80,1.08))),.011,4,.04,.02,.35,g)
        for q in range(2):
            for i in range(int((Y1-Y0)/.55)):
                v=Y0+.3+i*.55
                for s in(-1,1):beam(B,dk,on(s,v+s*.12,.62,th+.05),on(-s,v-s*.1,.12,th+.10),.05,.05) if q==0 else None
        rod(B,roof,P(0,Y0-.05,h+rh+th*.62),P(0,Y1+.05,h+rh+th*.62),.30,12);[beam(B,dk,on(s,Y0,.55,th+.05),on(s,Y1,.55,th+.05),.05,.05) for s in(-1,1)]
    else:   # śnieg: zaokrąglona czapa i sople
        rod(B,roof,P(0,Y0,h+rh+.18),P(0,Y1,h+rh+.18),.26,12);ice=m.flat('#dfeaf5',.12)
        for s in(-1,1):
            rod(B,roof,on(s,Y0,L-.05,th*.5),on(s,Y1,L-.05,th*.5),th*.52,10)
            for v in g.uniform(Y0,Y1,26):q=np.array(on(s,v,L-.02,.02));l=U(.12,.5);b3.lathe(B,ice,q[0],q[1],[(.035,q[2]),(.02,q[2]-l*.5),(.002,q[2]-l)],6)
    if chim:
        cu,cv=W*.42,D*.30;top=h+rh+.95;bx(st,cu,cv,.80,.80,h,top);bx(st,cu,cv,1.0,1.0,top,top+.16);bx(DARK(),cu,cv,.5,.5,top+.16,top+.17)
    # ---- obejście przy drzwiach
    q=float(g.random());sd=-1 if dt>0 else 1;fr=F0-.55
    if q<.4:
        for i in range(4):
            for j in range(7-i):c=(sd*W*.62+(j-(6-i)/2)*.21,fr,.12+i*.19);rod(B,bd[(i+j)%3],P(c[0],fr-.32,c[2]),P(c[0],fr+.35,c[2]),.10,8,m.wood('#b8935f',.8))
    elif q<.75:
        c=sd*W*.62;bx(bd[0],c,fr+.1,1.5,.36,.42,.50);[bx(dk,c+e,fr+.1,.1,.3,-.1,.42) for e in(-.6,.6)]
    lx,ly,lz=P(sd*W*.86,F0-.55,0);b3.lathe(B,m.wood('#7a5636',.9),lx,ly,[(.24,lz-.1),(.30,lz+.35),(.25,lz+.78),(.22,lz+.78),(.21,lz+.70)],14);[b3.lathe(B,iron,lx,ly,[(.285,lz+e),(.29,lz+e+.05)],14) for e in(.12,.55)]
    if jet or g.random()<.35:
        su=-sd*W*.9;bm(iron,(su,F1-.02,h1+.25),(su,F1-1.05,h1+.25),.05);bx(bd[1],su,F1-.68,.07,.62,h1-.42,h1+.14)
_flat=b3.flathouse
def flathouse(B,x,y,w,d,h,z,wall,a=0.,mer=True,frame=None,glow=None):
    """Dom z płaskim dachem: belki stropu, krata nad ulicą, markiza i drzwi z desek."""
    _flat(B,x,y,w,d,h,z,wall,a,mer,frame,glow);g=np.random.default_rng(int(abs(x*433+y*919)*10)%99991);P=lambda u,v,q:(*rot((x+u,y+v),a,(x,y)),z+q);wd=m.wood('#5e3f24');lt=m.wood('#7a5230',.8);D=d/2;bx=lambda mt,u,v,ww,dd,q0,q1:b3.box(B,mt,x+u,y+v,ww,dd,z+q0,z+q1,a,(x,y))
    [rod(B,wd,P(u,-D-.38,h-.35),P(u,-D+.3,h-.35),.085,8) for u in np.arange(-w/2+.4,w/2,.62)];[rod(B,wd,P(s*(w/2+.38),v,h-.35),P(s*(w/2-.3),v,h-.35),.085,8) for s in(-1,1) for v in np.arange(-D+.4,D,.62)]
    [bx(lt,-w*.2-.40+i*.2,-D-.13,.185,.06,.02,1.75) for i in range(5)];u=w*.22;q0=h*.50
    if h>3.6:
        bx(m.wood('#3e2918'),u,-D-.42,1.5,.84,q0,q0+1.5);bx(wd,u,-D-.45,1.7,1.0,q0+1.5,q0+1.6);bx(wd,u,-D-.45,1.6,.95,q0-.1,q0);[beam(B,wd,P(u+s*.6,-D,q0-.7),P(u+s*.6,-D-.75,q0-.08),.09) for s in(-1,1)]
        for i in range(-7,17):[beam(B,lt,P(u-.74+max(0,i*.15 if s>0 else 0)+0,-D-.87,q0+max(0,-i*.15)) if False else P(u-.74+max(0,i)*.148,-D-.87,q0+max(0,-i)*.148),P(u-.74+min(10,i+10)*.148,-D-.87,q0+min(10,10-i)*.148),.035) for s in(1,)] if 0<=i<10 or -10<i<0 else None
        [beam(B,lt,P(u-.74+t*.148,-D-.89,q0),P(u-.74+t*.148,-D-.89,q0+1.48),.035) for t in range(0,11,2)]
    c1,c2=[('#a8232c','#efe4cc'),('#2f6b5a','#efe4cc'),('#c98a2c','#7a2a24'),('#2c4f7e','#e8dcc0')][int(g.integers(4))];n=8
    for i in range(n):u0,u1=-w*.2-1.1+2.2*i/n,-w*.2-1.1+2.2*(i+1)/n;B.add(m.cloth(c1 if i%2 else c2,k=.4),[P(u0,-D,2.75),P(u1,-D,2.75),P(u1,-D-1.25,2.25),P(u0,-D-1.25,2.25),P(u0,-D-1.25,2.05),P(u1,-D-1.25,2.05)],[(3,2,1,0),(4,5,2,3)])
    [rod(B,wd,P(-w*.2+s*1.05,-D-1.2,-.1),P(-w*.2+s*1.05,-D-1.2,2.25),.04,7) for s in(-1,1)]
def litter(s,n=420,gap=6.5,y=(3,60)):
    """Drobiazgi na ulicy: kamyki, kępy trawy przy ścianach i koleiny ze słomą."""
    r=s.rng;mt=[b3.rockm(c) for c in('#8b8272','#756c5c')]
    for i in range(n):
        yy=y[0]+(y[1]-y[0])*r.random()**1.6;xx=r.uniform(-gap,gap);k=r.uniform(.03,.11);z=s.z(xx,yy);b3.lathe(s.B,mt[i%2],xx,yy,[(k,z-.03),(k*.9,z+k*.35),(k*.4,z+k*.7),(.005,z+k*.72)],7,r.random()*3)
    X=np.concatenate([np.sign(r.random(9000)-.5)*r.uniform(gap*.78,gap+.4,9000)]);Y=r.uniform(*y,9000);k=b3.noise2(X*.8,Y*.35,9)>.02;X,Y=X[k],Y[k];strands('trawa',np.c_[X,Y,s.fn(X,Y)],np.c_[r.normal(0,.5,len(X)),r.normal(0,.5,len(X)),np.ones(len(X))],r.uniform(.10,.34,len(X)),b3.gmat('#7d8c3e'),.007,4,.12,.04,.2,r)
    n=2600;X=r.normal(0,2.2,n);Y=r.uniform(*y,n);an=r.uniform(0,6.28,n);strands('sloma',np.c_[X,Y,s.fn(X,Y)+.012],np.c_[np.cos(an),np.sin(an),np.zeros(n)],r.uniform(.1,.3,n),b3.gmat('#c9a95e'),.005,3,0,.02,0,r)
