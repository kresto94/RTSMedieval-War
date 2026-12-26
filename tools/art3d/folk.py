# Przechodnie w scenach: luźne stroje, nakrycia głowy, fryzury, rekwizyty i zajęcia. Postać patrzy w -y, stopy na z=0.
import math,numpy as np,bpy;import mats as m,soldier as S,face as fc
from human import *;from soldier import tube,rev,rigpose,skirt,cape,helmet,nrm,mesh,TOP,LEG,FOOT,HAIRS,BRD,BID,ARMS,SC
DOWN={'upperarm01.L':(.28,.02,-1),'lowerarm01.L':(.10,-.35,-1),'upperarm01.R':(-.28,.02,-1),'lowerarm01.R':(-.10,-.35,-1)}
ACT={'kosz':{'upperarm01.L':(.30,-.35,-1),'lowerarm01.L':(-.55,-1,.05),'upperarm01.R':(-.30,-.35,-1),'lowerarm01.R':(.55,-1,.05)},
 'worek':{'upperarm01.R':(-.45,-.75,-.25),'lowerarm01.R':(.10,.25,1),'upperarm01.L':(.35,.05,-1),'lowerarm01.L':(.05,-.45,-1)},
 'wiadro':{**DOWN,'upperarm01.L':(.50,.0,-1),'lowerarm01.L':(.25,-.35,-1)},
 'kij':{**DOWN,'upperarm01.R':(-.38,-.45,-1),'lowerarm01.R':(-.10,-1,.35)},
 'mowa':{'upperarm01.L':(.32,-.25,-1),'lowerarm01.L':(.35,-1,.25),'upperarm01.R':(-.25,.02,-1),'lowerarm01.R':(.55,-.75,-.35)},
 'dzban':{**DOWN,'upperarm01.L':(.60,.05,-1),'lowerarm01.L':(-.45,-.85,.15)},
 'chrust':{**DOWN,'upperarm01.R':(-.40,-.55,-.8),'lowerarm01.R':(.35,-.35,1)},
 'bochen':{**DOWN,'upperarm01.R':(-.35,-.20,-1),'lowerarm01.R':(.50,-1,.10)},
 'stoi':DOWN}
HAIR=['#5a3a22','#8f6a3c','#2f1d13','#a35a28','#c39a5c','#6d4a2c','#9a9388'];SKIN=['#d8a07b','#cb8c66','#dda683','#c98f69']
def soft(o,k=14,f=.6):
    q=o.modifiers.new('w','SMOOTH');q.factor=f;q.iterations=k;o.modifiers.move(len(o.modifiers)-1,0);return o
def props(act,E,rng,fem):
    gR,gL=E['grip']['R'],E['grip']['L'];wk=m.leather('#a8803f',.85);wd=m.wood('#7a5232');ln=m.cloth('#e2d8bf');up=np.array([0,0,1.])
    if act=='kosz':
        c=(gL+gR)/2+np.array([0,-.10,-.09]);w=.17;rev([(.001,-.07),(w*.72,-.07),(w,.08),(w*.93,.08),(w*.66,-.05)],c,up,wk,22)
        for h in(-.045,-.015,.015,.045,.078):r=w*(.80+(h+.045)*1.6);tube([c+np.array([math.cos(a)*r,math.sin(a)*r,h+.004*math.sin(a*11+h*90)]) for a in np.linspace(0,6.283,45)],.0085,wk,n=6)
        tube([c+np.array([math.cos(a)*w*.98,0,.07+math.sin(a)*.17]) for a in np.linspace(0,math.pi,18)],.009,wk,n=6);cs=[m.cloth(q) for q in(('#a8302a','#c98f3a') if rng.random()<.5 else('#c9a05a','#a87a3c'))]
        for _ in range(13):a,r=rng.uniform(0,6.28),rng.uniform(0,.115);S.bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=.036,location=c+np.array([math.cos(a)*r,math.sin(a)*r,.075+rng.uniform(0,.02)]));o=bpy.context.object;o.data.materials.append(cs[int(rng.integers(2))]);bpy.ops.object.shade_smooth()
    if act=='worek':
        c=E['upperarm01.R'][0]+np.array([.03,.20,.13]);k=m.cloth('#b59a6a',k=1.4);o=rev([(.001,-.30),(.13,-.27),(.185,-.10),(.17,.10),(.09,.22),(.035,.27),(.07,.33),(.001,.33)],c,(-.12,-.55,1),k,26,'wor',(1,.8));soft(o,2)
    if act=='wiadro':
        c=gL+np.array([.02,-.0,-.33]);rev([(.001,-.13),(.105,-.13),(.135,.12),(.122,.12),(.10,-.09),(.001,-.09)],c,up,wd,20);[rev([(.113+q*.12,-.012),(.121+q*.12,-.012),(.123+q*.12,.012),(.115+q*.12,.012)],c+up*(q*1.0-.03),up,m.steel('#5b6066',.5),24) for q in(-.03,.10)];tube([c+np.array([0,math.cos(a)*.128,.11+math.sin(a)*.21]) for a in np.linspace(0,math.pi,16)],.006,m.steel('#5b6066',.5),n=6);rev([(.001,0),(.118,0)],c+up*.09,up,m.flat('#3d5a63',.08),20)
    if act=='kij':tube([gR+np.array([.0,-.02,-gR[2]+.0]),gR+np.array([0,.01,.0]),gR+np.array([.015,.03,.42])],[.015,.017,.019],wd,n=8);rev([(.001,-.03),(.03,-.01),(.03,.015),(.001,.035)],gR+np.array([.015,.03,.43]),up,wd,10)
    if act=='dzban':c=gL+np.array([.02,-.05,-.02]);rev([(.001,-.15),(.06,-.15),(.115,-.04),(.105,.06),(.045,.13),(.058,.18),(.048,.18),(.03,.12)],c,(.1,-.1,1),m.leather('#a65f38',.6),26);tube([c+np.array([.05,0,.15]),c+np.array([.12,0,.13]),c+np.array([.115,0,.03])],.011,m.leather('#a65f38',.6),n=8)
    if act=='chrust':
        c=E['spine02'][0]+np.array([0,.27,.10])
        for _ in range(34):a,r=rng.uniform(0,6.28),.14*rng.random()**.5;q=c+np.array([0,math.cos(a)*r,math.sin(a)*r]);d=rng.normal(0,.035,3);tube([q-np.array([.42,0,0])+d,q+rng.normal(0,.012,3),q+np.array([.42,0,0])-d],rng.uniform(.008,.017),wd,n=5)
        for x in(-.2,.2):tube([c+np.array([x,math.cos(a)*.165,math.sin(a)*.165]) for a in np.linspace(0,6.283,22)],.008,wk,n=6)
        tube([c+np.array([-.14,-.12,.12]),E['upperarm01.R'][0]+np.array([.03,-.09,.05]),gR],.012,wk,n=6)
    if act=='bochen':
        c=gR+np.array([.09,-.03,.07])
        for i in range(3):bpy.ops.mesh.primitive_uv_sphere_add(segments=18,ring_count=10,radius=1,location=c+np.array([.0+.05*(i%2),.0,.075*i]));o=bpy.context.object;o.scale=(.125,.085,.05);o.data.materials.append(m.leather(['#b9803f','#a86e33','#c08d4c'][i],.8));bpy.ops.object.shade_smooth()
def headwear(k,v,E,hm,c,c2,rng):
    hd=E['head'];R=hd[2];up=R@np.array([0,0,1.]);fw=R@np.array([0,-1.,0]);sd=np.cross(fw,up);w=v[SC];c0=w.mean(0);top=(w@up).max();ct=c0+up*(top-c0@up);loc=w-c0;rx=np.abs(loc@sd).max()*1.10;ry=np.abs(loc@fw).max()*1.07;ct=ct-fw*((loc@fw).max()+(loc@fw).min())*-.5;rv=lambda p,mt,n=36:rev(p,ct,up,mt,n,'nakr',(rx,ry));face=lambda q:q[2]>.42 and abs(q[0])<.62 and 6.15<q[1]<7.62
    if k=='straw':st=m.leather('#c9a85a',.9);rv([(1.05,-.055),(1.9,-.085),(1.95,-.078),(1.12,-.035),(1.0,.02),(.62,.075),(.001,.09)],st);rv([(1.09,-.05),(1.14,-.05),(1.12,-.015),(1.07,-.015)],m.cloth('#6b2a2a'));[tube([ct+up*(-.083+.04*(1.95-r))+(sd*math.cos(a)*rx+fw*math.sin(a)*ry)*r for a in np.linspace(0,6.283,40)],.004,st,n=5) for r in(1.3,1.5,1.7,1.93)]
    elif k in('scarf','wimple'):
        ln=m.cloth(c2,k=1.4);lo=5.75 if k=='scarf' else 5.0;soft(part(v,pick('body',lambda q,b:q[1]>(lo if q[2]<.35 or k=='wimple' else 6.0) and not face(q)),ln,.017,'chusta',1,.004),3,.5)
        rv([(1.05,-.06),(1.08,-.035),(1.0,.0),(.72,.035),(.3,.05),(.001,.052)],ln)
        if k=='scarf':tube([hd[0]+R@np.array(q) for q in((-.03,-.075,-.02),(0,-.095,-.035),(.035,-.09,-.11))],[.018,.022,.008],ln,n=8)
        else:tube([ct+up*-.045+(sd*math.cos(a)*rx+fw*math.sin(a)*ry)*1.12 for a in np.linspace(0,6.283,36)],.009,m.cloth(c),n=7)
    elif k=='hood':
        mt=m.cloth(c,k=1.4);soft(part(v,pick('body',lambda q,b:q[1]>5.0 and not face(q)),mt,.024,'kaptur',1,.006),5,.5);rv([(1.10,-.06),(1.13,-.03),(1.04,.012),(.72,.05),(.001,.075)],mt);tube([ct+up*.05-fw*ry*.5,ct+up*.05-fw*ry*1.1,ct-up*.05-fw*ry*1.7,ct-up*.20-fw*ry*1.75],[.05,.045,.028,.012],mt,n=12)
        soft(part(v,pick('helper-tights',lambda q,b:q[1]>3.55 and not b.startswith(('lowerarm','upperarm02','wrist','finger','metacarpal'))),mt,.034,'karczek',1,.006),6)
    elif k=='coif':ln=m.cloth('#e9e0cb');soft(part(v,pick('body',lambda q,b:q[1]>6.75 and not face(q) and (q[1]>7.6 or q[2]<.62)),ln,.012,'czepek',1,.003),3,.5);rv([(1.02,-.05),(1.03,-.02),(.9,.012),(.5,.035),(.001,.042)],ln);tube([hd[0]+R@np.array(q) for q in((-.077,-.06,.045),(-.045,-.10,-.012),(0,-.112,-.028),(.045,-.10,-.012),(.077,-.06,.045))],.003,ln,n=6)
    elif k in('cap','fur','turban','veil'):helmet(k,E,v,'slav')
def civil(cu,fr,K):
    K=dict(K or {});i=K.get('seed',7);rng=np.random.default_rng(i*131+17);fem=K.get('sex')=='female';act=K.get('act');aim=dict(K.get('aim') or ACT[act or 'stoi']);st=.0 if K.get('aim') else (.0,.30,-.30)[fr%3]
    for sd,q in(('L',1),('R',-1)):f=st*q+(.06 if sd=='L' else -.05);aim.setdefault('upperleg01.'+sd,(q*.08,-.75*f,-1));aim.setdefault('lowerleg01.'+sd,(q*.03,.10+(.65 if f<0 else .05)*abs(f),-1))
    old=K.get('old',.1);ex={k:q for k,q in fc.features(rng,i,fem,25+old*50).items() if not k.startswith('expression')};wt=['average','max','average','min'][i%4]
    try:v0=shape('female' if fem else 'male','young','average',wt,ex,('old',old))
    except OSError:v0=shape('female' if fem else 'male','young','average','average',ex,('old',old))
    v,E=rigpose(v0,aim,(0,0,0),K.get('lean',.10 if act=='chrust' else 0.),0.,64);dz=v[BID][:,2].min();v[:,2]-=dz;E={k:((q[0]-[0,0,dz],q[1]-[0,0,dz],q[2]) if k!='grip' else {x:y-[0,0,dz] for x,y in q.items()}) for k,q in E.items()}
    sk=m.skin(K.get('skin') or ('#a8734c' if cu=='isl' else SKIN[i%4]));part(v,pick('body',lambda c,b:c[1]>5.0 or b.startswith(('wrist','finger','metacarpal','lowerarm02'))),sk,name='body',sub=1)
    for sd in'lr':
        w=v[np.unique(np.concatenate([F[k] for k in range(len(F)) if G[k]==f'helper-{sd}-eye']))]
        for r,mt,dy in((.0148,m.flat('#e8e0d4',.2),0),(.0075,m.flat('#2a1a10',.1),-.0090)):bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=r,location=w.mean(0)+E['head'][2]@np.array([0,dy,0]));bpy.context.object.data.materials.append(mt)
    hc=K.get('beard') or ('#1d140f' if cu=='isl' else '#a39c90' if old>.6 else HAIR[(i*5+(3 if fem else 0))%6]);hm=m.hair(hc);hd=K.get('head') or (['wimple','bare','scarf','coif'] if fem else ['hood','bare','straw','cap','coif','bare','hood'])[(i//2)%(4 if fem else 7)];HD=E['head'][2]
    if hd in('bare','cap','straw','coif','fur'):
        P0,N0=scatter(v,HAIRS,6500,rng);L=.06+.09*rng.random() if not fem else .11;back=fem or i%3==1;strands('h',P0,N0*.35+(HD@np.array([0,.9 if back else .25,-.35]))+np.c_[np.sign(P0[:,0]-P0[:,0].mean())*.35,np.zeros((len(P0),2))],rng.uniform(L*.8,L*1.15,6500),hm,.0013,8,.38,.04,.45,rng)
        if fem and old<.6:
            for q in(-1,1):
                a=E['head'][0]+HD@np.array([q*.085,.0,.02]);P=[a,a+np.array([q*.02,.0,-.10]),a+np.array([q*.03,-.10,-.20]),a+np.array([q*.02,-.145,-.36]),a+np.array([q*.01,-.14,-.50])];t=np.linspace(0,4,46);C=np.array([[np.interp(x,range(5),[p[j] for p in P]) for j in range(3)] for x in t])
                for z in range(3):f=t*7+z*2.094;tube(C+np.c_[np.cos(f)*.014,np.sin(2*f)*.008,np.zeros(46)],np.r_[np.full(40,.0125),np.linspace(.012,.003,6)],hm,n=6)
                rev([(.018,-.012),(.022,0),(.018,.012)],C[-6],(0,0,1),m.cloth(K.get('tunic','#8c1f2b')),10)
    if not fem and (K.get('beard') or i%3!=1):P0,N0=scatter(v,BRD,3400,rng);l=(.03,.055,.10)[i%3];strands('b',P0,N0*.6+HD@np.array([0,-.1,-.8]),rng.uniform(l*.6,l*1.1,3400),hm,.0012,6,.25,.05,.4,rng)
    tc=K.get('tunic') or '#8a5a34';tu=m.cloth(tc,k=1.4);ln=m.cloth('#ddd2b8',k=1.4);hip=E['upperleg01.L'][0][2];lg=m.cloth(['#6b5540','#4a4a44','#7a6248','#5a4634'][i%4]);lth=m.leather('#4a2f1c');low=K.get('long',.86 if fem else .46)
    part(v,LEG,lg,.012,'leg',1);part(v,FOOT,lth,.017,'boot',1)
    if low<.6:part(v,pick('helper-tights',lambda c,b:b.startswith('lowerleg') and c[1]>-7 and int(c[1]*5)%2==0),m.cloth('#a08a64'),.016,'wrap',1)
    soft(part(v,TOP,ln,.012,'koszula',1),6);bodice=pick('helper-tights',lambda c,b:(not b.startswith(('upperleg','lowerleg','foot','toe','wrist','finger','metacarpal')) or c[1]>.2 and b.startswith('upperleg')) and not(b.startswith('lowerarm') and (i%2 or b.startswith('lowerarm02'))));soft(part(v,bodice,tu,.027,'tun',1,.004),18)
    if fem and i%2==0:skirt(v,E,max(.03,hip-low),ln,.020,rng,.014,gap=.02)
    skirt(v,E,max(.05,hip-low)+(.05 if fem and i%2==0 else 0),tu,.032,rng,.026 if fem else .017,gap=.02 if fem else None)
    w=v[np.unique(np.concatenate([F[k] for k in pick('helper-tights',lambda c,b:.95<c[1]<1.35 and not b.startswith(ARMS))]))];cc=w.mean(0);an=np.linspace(0,6.283,40);rr=[max(abs((w-cc)@np.array([math.cos(x),math.sin(x),0])).max()*.93+.052,.1) for x in an];belt=[cc+np.array([math.cos(x)*r,math.sin(x)*r,0]) for x,r in zip(an,rr)];tube(belt,.015,m.leather('#3a2213',.4) if i%3 else m.cloth('#d9c79a'),n=8);f0=cc+np.array([0,-rr[30]-.010,0]);rev([(.012,.006),(.022,.010),(.024,0)],f0,(0,-1,0),m.gold(),14)
    p=belt[25]+np.array([0,-.012,-.09]);rev([(.001,-.075),(.045,-.06),(.055,-.01),(.03,.045),(.034,.06),(.001,.06)],p,(0,0,1),m.leather('#6b3f22'),14,'sakwa',(1,.6))
    if K.get('apron',fem and i%4<2 or not fem and i%7==3):
        from portrait import drape
        q=v[S.TID];z1=max(.12,hip-low*.72);q=q[(q[:,2]>z1-.02)&(q[:,2]<cc[2]+.02)&(np.abs(q[:,0])<.45)];drape(q,(cc[0],cc[1]),cc[2]-.005,z1,4.35,.066,ln if fem else m.leather('#8a5f38',.7),7,.012,14,50,rng,gap2=4.1,thick=.005,flare=.03)
    if hd!='bare':headwear(hd,v,E,hm,['#7a3a2c','#3f5b3a','#46607a','#8a6a34','#5a4634'][i%5],['#e9e0cb','#cdbd9a','#b9a58a','#8f9aa0'][(i//2)%4],rng)
    if K.get('cape'):cape(v,E,K['cape'],rng,.12 if fr else 0)
    if K.get('prop'):K['prop'](E['grip']['R'],E['grip']['L'],E)
    elif act:props(act,E,rng,fem)
