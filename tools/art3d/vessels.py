# Statki: łódź długa i koga. Kadłub z klepek na zakładkę, stewy, pokład, kasztele, wiosła, olinowanie i żagiel.
import math,numpy as np;import mats as m,build3 as b3;from build3 import rot;from houses import beam,rod
def rope(B,p,q,r=.03,sag=0.,n=6):
    p,q=np.array(p,float),np.array(q,float);mt=m.leather('#8a7450',.8);P=[p+(q-p)*t-np.array([0,0,sag*math.sin(math.pi*t)]) for t in np.linspace(0,1,n if sag else 2)];[rod(B,mt,a,b,r,5) for a,b in zip(P,P[1:])]
def ship(B,x,y,z,s,a,sail,strip='#e8dcc0',kind='long',wind=1):
    """Układ lokalny w długościach s: u wzdłuż (dziób +), w w bok, q w górę od linii wody."""
    strip=strip or '#e8dcc0';lg=kind=='long';R=lambda u,w,q:np.array([*rot((x+u*s,y+w*s),a,(x,y)),z+q*s]);g=np.random.default_rng(int(abs(x*31+y*17))%9973);wds=[m.wood(c,.55) for c in(('#7a5232','#6a4429','#85603c') if lg else('#80592f','#6e4a2a','#8d6a40'))];dk=m.wood('#4a301d',.6);dl=m.wood('#a5835a',.7);rp=.0032*s
    n=44;ns=8 if lg else 11;tt=np.linspace(-1,1,n);BW=.17 if lg else .25;top=.235 if lg else .33;bot=-.12 if lg else -.16
    half=lambda t:BW*max(0.,1-abs(t)**(2.4 if lg else 3.))**(.9 if lg else .72);sheer=lambda t:abs(t)**(3. if lg else 2.4)*(.40 if lg else .16 if t>0 else .19)
    def hull(t,k,o=0.):
        """k: 0 stępka, 1 burta."""
        q=bot+(top-bot)*k+sheer(t)*(.25+.75*k);w=half(t)*(math.sin(min(1,k*1.12)*math.pi/2)**.62 if lg else math.sin(min(1,k*1.35)*math.pi/2)**.7);return t*(1.0+.06*k),w+o,q
    for sd in(-1,1):
        for k in range(ns):
            k0,k1=k/ns,(k+1)/ns;v=[]
            for t in tt:
                for kk,o in((k0-.012,.011),(k0-.012,.001),(k1+.02,.0)):u,w,q=hull(t,max(0,kk),o*(1-abs(t)**8));v.append(R(u,sd*w,q))
            f=[];uv=[]
            for i in range(n-1):
                A,C=i*3,(i+1)*3
                for quad in((A,C,C+2,A+2),(A+1,C+1,C,A)):f.append(quad if sd>0 else quad[::-1]);qv=[(i*.05*s,0),((i+1)*.05*s,0),((i+1)*.05*s,.3),(i*.05*s,.3)];uv+=qv if sd>0 else qv[::-1]
            B.add(wds[int(g.integers(3))],v,f+[q[::-1] for q in f],uv+[q for i in range(0,len(uv),4) for q in uv[i:i+4][::-1]])
        for kk,r in((1.,.012),)+(() if lg else((.72,.009),(.86,.009))):
            P=[R(u,sd*(w+.006),q) for u,w,q in(hull(t,kk) for t in tt)];[beam(B,dk,p,q,r*2*s,r*2.2*s) for p,q in zip(P,P[1:])]
        if not lg:[beam(B,dk,R(*(lambda h:(h[0],sd*(h[1]+.006),h[2]))(hull(t,.30))),R(*(lambda h:(h[0],sd*(h[1]+.008),h[2]))(hull(t,1.0))),.016*s,.012*s) for t in np.linspace(-.74,.74,8)]
    # pokład i ławki
    dq=.10 if lg else .20;D=[]
    for t in tt[2:-2]:k=(dq-bot)/(top-bot)*.94;u,w,q=hull(t,k);D+=[R(u,-w*.97,dq+sheer(t)*.6),R(u,w*.97,dq+sheer(t)*.6)]
    B.add(dl,D,[(i*2,i*2+2,i*2+3,i*2+1) for i in range(len(D)//2-1)])
    if lg:[beam(B,dl,R(u,-half(u)*.93,.165),R(u,half(u)*.93,.165),.035*s,.012*s) for u in np.linspace(-.66,.66,10)]
    # stewy
    for e in(-1,1):
        u,w,q=hull(e,1.);u0,_,q0=hull(e,.0)
        if lg:
            P=[(u0-e*.05,bot),(u0+e*.02,.0),(u-e*.005,q-.10),(u+e*.045,q+.03),(u+e*.055,q+.15),(u+e*.02,q+.24)]
            if e>0:P+=[(u-.05+.075*math.cos(t),q+.235+.075*math.sin(t)) for t in np.linspace(.2,3.6,9)]+[(u-.05+.035*math.cos(t),q+.225+.035*math.sin(t)) for t in np.linspace(3.9,6.8,7)]
            else:P+=[(u-e*.03,q+.31),(u-e*.09,q+.35),(u-e*.12,q+.33)]
            L=len(P);[beam(B,dk,R(p[0],0,p[1]),R(c[0],0,c[1]),(.030-.018*i/L)*s,(.038-.018*i/L)*s) for i,(p,c) in enumerate(zip(P,P[1:]))]
        else:beam(B,dk,R(u0-e*.04,0,bot),R(u+e*.03,0,q+.09),.042*s,.05*s)
    if lg:   # wiosło sterowe
        beam(B,dk,R(-.86,-.155,.36),R(-.94,-.20,-.14),.018*s);beam(B,wds[0],R(-.905,-.18,.02),R(-.95,-.205,-.20),.07*s,.012*s)
    else:beam(B,wds[1],R(-1.045,0,.26),R(-1.0,0,-.16),.02*s,.12*s,(1,0,0));beam(B,dk,R(-1.05,0,.42),R(-.82,0,.44),.016*s)
    # kasztele
    if not lg:
        for u0,u1,hh in((-1.02,-.50,.20),(.66,1.04,.17)):
            b=.215;fl=top+sheer((u0+u1)/2)*.8+hh*.55;[beam(B,dk,R(u,sd*min(b*.9,half(min(.97,abs(u)))+.02),top*.8),R(u,sd*b,fl),.024*s) for u in(u0+.03,(u0+u1)/2,u1-.03) for sd in(-1,1)]
            B.add(dl,[R(u0,-b,fl),R(u1,-b,fl),R(u1,b,fl),R(u0,b,fl)],[(0,1,2,3),(3,2,1,0)])
            for p,q in(((u0,-b),(u1,-b)),((u1,-b),(u1,b)),((u1,b),(u0,b)),((u0,b),(u0,-b))):
                l=math.dist(p,q);c=max(3,round(l/.052))
                for i in range(c):
                    e0,e1=i/c,(i+.94)/c;hgt=.115 if i%3 else .075;P=[(p[0]+(q[0]-p[0])*e,p[1]+(q[1]-p[1])*e) for e in(e0,e1)];V=[R(*P[0],fl-.02),R(*P[1],fl-.02),R(*P[1],fl+hgt),R(*P[0],fl+hgt)];B.add(wds[i%3],V,[(0,1,2,3),(3,2,1,0)],[(0,0),(.4,0),(.4,1),(0,1)]*2)
                [beam(B,dk,R(*p,fl+e),R(*q,fl+e),.014*s) for e in(-.02,.062)]
        b3.banner(B,*R(-.98,0,top+.30),.42*s,sail or strip,.26*s,.16*s,wind)
    # maszt, reja, liny
    mt=1.42;mr=.020*s;rod(B,wds[2],R(.03,0,.0),R(.03,0,mt),mr,12,dk);yq=1.26 if lg else 1.30;hw=.50 if lg else .47
    for i in range(8):q0,q1=-hw-.05+(2*hw+.1)*i/8,-hw-.05+(2*hw+.1)*(i+1)/8;rod(B,dk,R(.055,q0,yq),R(.055,q1,yq),(.015-.007*abs((q0+q1)/2)/hw)*s,8)
    rod(B,dk,R(.03,0,mt),R(.03,0,mt+.03),.028*s,10);tipq=mt-.02
    for e in(-1,1):u,w,q=hull(e*.97,1.);rope(B,R(.03,0,tipq),R(u,0,q+.06),rp)
    for sd in(-1,1):
        F=[hull(t,1.) for t in((-.20,-.11,-.02) if lg else(-.24,-.14,-.04,.05))];tp=R(.03,sd*.012,mt-.07);bs=[R(u,sd*w,q) for u,w,q in F];[rope(B,tp,b,rp) for b in bs]
        if not lg:
            for e in np.linspace(.10,.80,14):rope(B,bs[0]+(tp-bs[0])*e,bs[-1]+(tp-bs[-1])*e,rp*.7)
        rope(B,R(.05,sd*hw*.97,yq),R(.03,sd*.01,mt-.02),rp*.8);u,w,q=hull(-.55,1.);rope(B,R(.05,sd*hw*.97,yq),R(u,sd*w,q),rp*.7,.03*s)
    lowq=.40 if lg else .60
    if sail:
        W,H=20,14;ms=m.cloth(sail,rough=.85,k=1.5);ml=m.cloth(strip,rough=.85,k=1.5);G=np.zeros((W+1,H+1,3))
        for i in range(W+1):
            for j in range(H+1):
                p=-1+2*i/W;t=j/H;bel=(1-p*p)**.7*math.sin(math.pi*min(1,.12+t*.80))*.21+.02+.012*math.sin(p*13+t*3)*t;w=p*hw*(.98+.10*t-.05*math.sin(math.pi*t));G[i,j]=R(.07+wind*bel,w,yq-.025-(yq-lowq)*t-.045*(1-p*p)*t*-1)
        nst=5 if lg else 4
        for i in range(W):v=[*G[i],*G[i+1]];f=[(j,j+1,j+H+2,j+H+1) for j in range(H)];B.add(ms if int(i/W*(2*nst+1))%2 else ml,v,f,None,True)
        cr=m.leather('#c9b083',.8);E=[G[i,0] for i in range(W+1)],[G[i,H] for i in range(W+1)],[*G[0]],[*G[W]];[[rod(B,cr,p,q,rp*1.1,5) for p,q in zip(l,l[1:])] for l in E]
        for i in range(0,W+1,2):[rod(B,cr,G[i,0],R(.055,(-1+2*i/W)*hw,yq+.018),rp,5)]
        for j in(4,7):
            for i in range(1,W,2):p=G[i,j];rod(B,cr,p,p-np.array([0,0,.045*s])+(R(.02,0,0)-R(0,0,0)),rp*.8,4)
        for sd,c in((-1,G[0,H]),(1,G[W,H])):u,w,q=hull(-.42,1.);rope(B,c,R(u,sd*w,q),rp)
    else:
        cl=m.cloth('#d8cdb2',rough=.9,k=1.5)
        for i in range(12):p,q=-hw*.95+hw*1.9*i/12,-hw*.95+hw*1.9*(i+1)/12;rod(B,cl,R(.075,p,yq-.035-.012*math.sin(i*1.9)),R(.075,q,yq-.035-.012*math.sin((i+1)*1.9)),(.034+.007*math.sin(i*2.4))*s,9);rod(B,dk,R(.075,q-.006,yq-.035),R(.075,q+.004,yq-.035),.042*s,9)
    # tarcze i wiosła albo ładunek
    if lg:
        cs=[m.cloth(sail or '#8c1f2b'),m.cloth('#d0a53c'),m.cloth(strip)];ir=m.steel('#9aa0a6',.4)
        for i in range(11):
            t=-.64+i*.128
            for sd in(-1,1):
                u,w,q=hull(t,.93);c=(u,sd*(w+.020),q);A=np.linspace(0,2*math.pi,18,endpoint=False);rim=[R(u+math.cos(e)*.056,sd*(w+.014),q+math.sin(e)*.056) for e in A];mid=[R(u+math.cos(e)*.030,sd*(w+.028),q+math.sin(e)*.030) for e in A];ce=R(u,sd*(w+.031),q)
                for j in range(18):f=[(0,1,2,3),(3,2,4)];f=f if sd<0 else [k[::-1] for k in f];B.add(cs[(i+(1 if (j//3)%2 else 0))%3],[rim[j],rim[(j+1)%18],mid[(j+1)%18],mid[j],ce],f)
                [rod(B,dk,p,q_,.0035*s,5) for p,q_ in zip(rim,rim[1:]+rim[:1])];rod(B,ir,R(u,sd*(w+.026),q),R(u,sd*(w+.042),q),.013*s,9)
                if not sail and i%1==0:beam(B,wds[2],R(u+.04,sd*w*.6,q+.05),R(u-.02,sd*(w+.30),-.02),.010*s);beam(B,wds[2],R(u-.012,sd*(w+.26),-.0),R(u-.03,sd*(w+.36),-.05),.034*s,.008*s)
    else:
        for i in range(9):u,w=g.uniform(-.42,.5),g.uniform(-.13,.13);b3.lathe(B,wds[i%3],*R(u,w,0)[:2],[(.020*s,z+.20*s),(.027*s,z+.235*s),(.020*s,z+.275*s),(.001,z+.275*s)],10)
