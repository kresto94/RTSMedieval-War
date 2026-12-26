# Budowle, rośliny, teren i niebo. Wszystko w metrach, kamera patrzy zwykle w +y. Siatki zbierane w jedną na materiał.
import math,numpy as np,bpy;from mats import N,lin,cached;import mats as m
class Batch:
    def __init__(s):s.d={};s.team=set()
    def add(s,mat,v,f,uv=None,smooth=False):
        q=s.d.setdefault((mat.name,smooth),[mat,[],[],[]]);o=len(q[1]);q[1].extend(map(tuple,v));q[2].extend(tuple(i+o for i in x) for x in f)
        if uv is None:uv=[(v[i][0]+v[i][1],v[i][2]) for x in f for i in x]
        q[3].extend(uv)
    def done(s,name='b'):
        r=[]
        for (n,sm),(mat,v,f,uv) in s.d.items():
            me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);u=me.uv_layers.new(name='UV');u.data.foreach_set('uv',np.array(uv,np.float32).ravel());me.materials.append(mat)
            if sm:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
            me.update();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);r.append(o)
        s.d={};return r
def uvn(s,cx=1.,cy=1.):
    t=s.n('ShaderNodeUVMap');p=s.n('ShaderNodeMapping');p.inputs['Scale'].default_value=(cx,cy,1);s.l(t,0,p,0);return p
@cached
def stone(c='#bfb296',size=.5,dark=.55,moss=.0):
    s=N('stone');p=uvn(s);b=s.n('ShaderNodeTexBrick',Scale=1.,**{'Mortar Size':.018,'Mortar Smooth':.3,'Brick Width':size*1.7,'Row Height':size*.62,'Bias':-.2});b.offset=.5;s.l(p,0,b,'Vector');h=lin(c);b.inputs['Color1'].default_value=(h[0]*1.08,h[1]*1.05,h[2],1);b.inputs['Color2'].default_value=(h[0]*.72,h[1]*.70,h[2]*.68,1);b.inputs['Mortar'].default_value=(h[0]*dark*.5,h[1]*dark*.48,h[2]*dark*.44,1);n=s.noise(.35,8,.68);r=s.ramp(n,0,[(.30,.42),(.62,1.)]);x=s.n('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY');x.inputs[0].default_value=.85;s.l(b,'Color',x,6);s.l(r,0,x,7);s.l(x,2,s.b,'Base Color');s.set(Roughness=.9);f=s.noise(4,8,.7);q=s.bump(b,'Fac',-.7,.05);s.bump(f,0,.5,.06,q);return s.m
@cached
def plaster(c='#e6dcc6'):
    s=N('plaster');n=s.noise(.5,9,.7);h=lin(c);r=s.ramp(n,0,[(.30,.1),(.6,.2)]);r.color_ramp.elements[0].color=(h[0]*.55,h[1]*.50,h[2]*.43,1);r.color_ramp.elements[1].color=h;s.l(r,0,s.b,'Base Color');s.set(Roughness=.92);f=s.noise(5,7,.7);s.bump(f,0,.4,.05);return s.m
@cached
def logs(c='#7a5636',w=.32):
    s=N('logs');p=uvn(s,.12,1/w);wv=s.n('ShaderNodeTexWave',Scale=.5*1/3.1416*3.1416/1.,Distortion=.4,Detail=2.);wv.bands_direction='Y';wv.wave_profile='SIN';s.l(p,0,wv,'Vector');n=s.noise(1.6,8,.7);h=lin(c);r=s.ramp(n,0,[(.3,.1),(.7,.2)]);r.color_ramp.elements[0].color=(h[0]*.42,h[1]*.40,h[2]*.38,1);r.color_ramp.elements[1].color=(h[0]*1.25,h[1]*1.2,h[2]*1.15,1);q=s.ramp(wv,0,[(.05,.18),(.4,1.)]);x=s.n('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY');x.inputs[0].default_value=.9;s.l(r,0,x,6);s.l(q,0,x,7);s.l(x,2,s.b,'Base Color');s.set(Roughness=.85);b=s.bump(wv,0,.9,.12);s.bump(n,0,.3,.05,b);return s.m
@cached
def tiles(c='#a5533a',w=.32,h_=.42,team=False):
    s=N('tiles');p=uvn(s);b=s.n('ShaderNodeTexBrick',Scale=1.,**{'Mortar Size':.03,'Mortar Smooth':.6,'Brick Width':w,'Row Height':h_,'Bias':0.});b.offset=.5;s.l(p,0,b,'Vector');h=lin(c);b.inputs['Color1'].default_value=(min(1,h[0]*1.25),min(1,h[1]*1.2),min(1,h[2]*1.2),1);b.inputs['Color2'].default_value=(h[0]*.6,h[1]*.58,h[2]*.55,1);b.inputs['Mortar'].default_value=(h[0]*.18,h[1]*.17,h[2]*.16,1);n=s.noise(.6,7,.7);r=s.ramp(n,0,[(.32,.5),(.6,1.)]);x=s.n('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY');x.inputs[0].default_value=.7;s.l(b,'Color',x,6);s.l(r,0,x,7);s.l(x,2,s.b,'Base Color');s.set(Roughness=.8);s.bump(b,'Fac',-1.,.09)
    if team:s.m['team']=1
    return s.m
@cached
def thatch(c='#b08d4e'):
    s=N('thatch');p=uvn(s,9,.7);n=s.n('ShaderNodeTexNoise',Scale=1.6,Detail=8.,Roughness=.75);s.l(p,0,n,'Vector');h=lin(c);r=s.ramp(n,0,[(.3,.1),(.7,.2)]);r.color_ramp.elements[0].color=(h[0]*.28,h[1]*.26,h[2]*.22,1);r.color_ramp.elements[1].color=(h[0]*1.1,h[1]*1.05,h[2],1);s.l(r,0,s.b,'Base Color');s.set(Roughness=.95);s.bump(n,0,1.,.12);return s.m
@cached
def ground(a='#6f7d3c',b='#4d5e2a',d='#8a7350',path=.0,rock='#8b8272',slope=.62):
    s=N('ground');n=s.noise(.05,12,.74);r=s.ramp(n,0,[(.34,b),(.50,a),(.64,d)]);f=s.noise(1.1,12,.78);q=s.ramp(f,0,[(.32,.34),(.66,1.25)]);x=s.n('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY');x.inputs[0].default_value=.8;s.l(r,0,x,6);s.l(q,0,x,7);g=s.n('ShaderNodeNewGeometry');z=s.n('ShaderNodeSeparateXYZ');s.l(g,'Normal',z,0);k=s.ramp(z,2,[(slope,1.),(slope+.16,0.)]);y=s.n('ShaderNodeMix',data_type='RGBA');y.inputs[7].default_value=lin(rock);s.l(k,0,y,0);s.l(x,2,y,6);s.l(y,2,s.b,'Base Color');s.set(Roughness=.95);s.bump(f,0,1.,.55);return s.m
@cached
def rockm(c='#8b8272',snow=None):
    s=N('rock');n=s.noise(.02 if snow else .25,11,.68);h=lin(c);r=s.ramp(n,0,[(.3,.1),(.68,.2)]);r.color_ramp.elements[0].color=(h[0]*.4,h[1]*.4,h[2]*.42,1);r.color_ramp.elements[1].color=h;out=(r,0)
    if snow is not None:
        g=s.n('ShaderNodeNewGeometry');p=s.n('ShaderNodeSeparateXYZ');s.l(g,'Position',p,0);nz=s.n('ShaderNodeSeparateXYZ');s.l(g,'Normal',nz,0);a=s.n('ShaderNodeMath',operation='MULTIPLY_ADD');a.inputs[1].default_value=1/60;a.inputs[2].default_value=-snow/60;s.l(p,2,a,0);b=s.n('ShaderNodeMath',operation='MULTIPLY',use_clamp=True);s.l(a,0,b,0);k=s.ramp(nz,2,[(.45,0.),(.7,1.)]);s.l(k,0,b,1);y=s.n('ShaderNodeMix',data_type='RGBA');y.inputs[7].default_value=(.86,.89,.94,1);s.l(b,0,y,0);s.l(r,0,y,6);out=(y,2)
    s.l(out[0],out[1],s.b,'Base Color');s.set(Roughness=.92);s.bump(n,0,1.,3. if snow else .5);return s.m
@cached
def water(c='#1f4a52',wave=.6,rough=.06):
    s=N('water');s.set(Base_Color=lin(c),Roughness=rough,Specular_IOR_Level=.7,IOR=1.33);co=s.n('ShaderNodeTexCoord');mp=s.n('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.35,1.,1);s.l(co,'Object',mp,0);n=s.n('ShaderNodeTexNoise',Scale=wave,Detail=5.,Roughness=.55);s.l(mp,0,n,'Vector');s.bump(n,0,.35,.25);return s.m
@cached
def leaf(c='#5d7a34',var=.35):
    s=N('leaf');q=s.n('ShaderNodeObjectInfo');g=s.n('ShaderNodeNewGeometry');h=lin(c);r=s.ramp(g,'Random Per Island',[(0,.1),(1,.2)]);r.color_ramp.elements[0].color=(h[0]*(1-var),h[1]*(1-var),h[2]*(1-var)*.9,1);r.color_ramp.elements[1].color=(min(1,h[0]*(1.25+var)),min(1,h[1]*(1.12+var)),h[2],1);hs=s.n('ShaderNodeHueSaturation');s.l(r,0,hs,'Color');v=s.n('ShaderNodeMath',operation='MULTIPLY_ADD');v.inputs[1].default_value=.35;v.inputs[2].default_value=.82;s.l(q,'Random',v,0);s.l(v,0,hs,'Value');s.l(hs,0,s.b,'Base Color');s.set(Roughness=.6,Transmission_Weight=0.,Subsurface_Weight=0.);tr=s.n('ShaderNodeBsdfTranslucent');s.l(hs,0,tr,0);mx=s.n('ShaderNodeMixShader');mx.inputs[0].default_value=.35;s.l(s.b,0,mx,1);s.l(tr,0,mx,2);s.l(mx,0,s.o,0);return s.m
DARK=lambda:m.flat('#120b07',.9)
# ---------- bryły ----------
def rot(p,a,c=(0,0)):
    x,y=p[0]-c[0],p[1]-c[1];return (c[0]+x*math.cos(a)-y*math.sin(a),c[1]+x*math.sin(a)+y*math.cos(a))
def prism(B,mat,fp,z0,z1,top=None,close=True):
    n=len(fp);v=[(*p,z0) for p in fp]+[(*p,z1) for p in fp];f=[];uv=[];u=0
    for i in range(n):
        j=(i+1)%n;l=math.dist(fp[i],fp[j]);f.append((i,j,j+n,i+n));uv+=[(u,z0),(u+l,z0),(u+l,z1),(u,z1)];u+=l
    B.add(mat,v,f,uv)
    if close:B.add(top or mat,[(*p,z1) for p in fp],[tuple(range(n))],[p for p in fp])
def box(B,mat,x,y,w,d,z0,z1,a=0.,c=None,top=None):
    c=c or(x,y);prism(B,mat,[rot(p,a,c) for p in((x-w/2,y-d/2),(x+w/2,y-d/2),(x+w/2,y+d/2),(x-w/2,y+d/2))],z0,z1,top)
def ngon(x,y,r,n,a0=0.):return [(x+math.cos(a0+i/n*2*math.pi)*r,y+math.sin(a0+i/n*2*math.pi)*r) for i in range(n)]
def gable(B,roof,wall,x,y,w,d,z,h,a=0.,c=None,o=.35,hip=0.,t=.16):
    """Dach dwuspadowy, kalenica wzdłuż y (d), szczyt od -y."""
    c=c or(x,y);R=lambda p:(*rot(p[:2],a,c),p[2]);sl=math.hypot(w/2,h);k=(w/2+o)/(w/2);ez=z+h-h*k;Y=(y-d/2-o,y+d/2+o);hp=hip*w/2
    for s in(-1,1):
        v=[R((x+s*(w/2+o),Y[0],ez)),R((x+s*(w/2+o),Y[1],ez)),R((x,Y[1]-hp,z+h)),R((x,Y[0]+hp,z+h))];vt=[(p[0],p[1],p[2]+t) for p in v];L=Y[1]-Y[0]
        B.add(roof,vt,[(0,1,2,3) if s>0 else (3,2,1,0)],[(0,0),(L,0),(L-hp,sl*k),(hp,sl*k)] if s>0 else [(hp,sl*k),(L-hp,sl*k),(L,0),(0,0)]);B.add(roof,v+vt,[(0,1,5,4),(1,2,6,5),(3,0,4,7),(3,2,1,0)] if s>0 else [(4,5,1,0),(5,6,2,1),(7,4,0,3),(0,1,2,3)])
    for q,e in((Y[0]+o,1),(Y[1]-o,-1)):
        if hip:
            y0=Y[0] if e>0 else Y[1];y1=y0+e*hp;v=[R((x-w/2-o,y0,ez+t)),R((x+w/2+o,y0,ez+t)),R((x,y1,z+h+t))];B.add(roof,v,[(0,1,2) if e>0 else(2,1,0)],[(0,0),(w,0),(w/2,sl)] if e>0 else[(w/2,sl),(w,0),(0,0)])
        else:v=[R((x-w/2,q,z)),R((x+w/2,q,z)),R((x,q,z+h))];B.add(wall,v,[(0,1,2) if e>0 else(2,1,0)],[(0,z),(w,z),(w/2,z+h)] if e>0 else[(w/2,z+h),(w,z),(0,z)])
def lathe(B,mat,x,y,prof,n=24,a0=0.,smooth=True,sx=1.,ribs=0,rib=0.):
    v=[];f=[];uv=[]
    for r,z in prof:
        for i in range(n):t=a0+i/n*2*math.pi;q=r*(1+rib*abs(math.sin(t*ribs/2)) if ribs else 1);v.append((x+math.cos(t)*q*sx,y+math.sin(t)*q,z))
    L=0
    for k in range(len(prof)-1):
        l=math.dist(prof[k],prof[k+1]);R=max(p[0] for p in prof)
        for i in range(n):
            j=(i+1)%n;f.append((k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i));w=2*math.pi*R/n;uv+=[(i*w,L),((i+1)*w,L),((i+1)*w,L+l),(i*w,L+l)]
        L+=l
    B.add(mat,v,f,uv,smooth)
def cone(B,mat,x,y,r,z,h,n=20,o=.35):lathe(B,mat,x,y,[(r+o,z-h*o/r*.6),(r*.52,z+h*.47),(.02,z+h)],n,smooth=n>8)
def dome(B,mat,x,y,r,z,k=1.,onion=False,point=False,n=28,ribs=0):
    if onion:p=[(1.,0),(1.12,.18),(1.16,.38),(1.05,.66),(.78,.95),(.45,1.2),(.20,1.42),(.07,1.62),(.015,1.8)]
    elif point:p=[(1.,0),(1.04,.18),(1.02,.4),(.90,.68),(.68,.94),(.40,1.16),(.15,1.32),(.01,1.42)]
    else:p=[(math.cos(t),math.sin(t)) for t in np.linspace(0,1.565,9)]
    lathe(B,mat,x,y,[(a*r,z+b*r*k) for a,b in p],n,ribs=ribs,rib=.05 if ribs else 0)
def cross(B,x,y,z,s=1.,mat=None):
    g=mat or m.gold('#d8a63c',.3);box(B,g,x,y,.12*s,.12*s,z,z+1.5*s);box(B,g,x,y,.8*s,.12*s,z+.85*s,z+1.0*s)
def crescent(B,x,y,z,s=1.):
    g=m.gold('#d8a63c',.3);box(B,g,x,y,.1*s,.1*s,z,z+.6*s);v=[];n=14
    for i in range(n):
        t=-.9+i/(n-1)*(math.pi+1.8)+math.pi;a=(math.cos(t)*.42,math.sin(t)*.42);w=.13*math.sin(i/(n-1)*math.pi)+.01;v+=[(x+a[0]*s,y-.05*s,z+(1.0+a[1])*s),(x+a[0]*(1-w*2.2)*s,y-.05*s,z+(1.0+a[1]*(1-w*2.2))*s)]
    B.add(g,v,[(i*2,i*2+1,i*2+3,i*2+2) for i in range(n-1)])
def window(B,x,y,z,w,h,a=0.,c=None,arch=True,frame=None,glow=None,d=.10):
    """Okno na ścianie zwróconej w -y w punkcie (x,y), obrót a wokół c."""
    c=c or(x,y);k=7 if arch else 2;pts=[(-w/2,0),(w/2,0)]+([(math.cos(t)*w/2,h-w/2+math.sin(t)*w/2) for t in np.linspace(0,math.pi,k)] if arch else[(w/2,h),(-w/2,h)]);R=lambda u,q,yy:(*rot((x+u,yy),a,c),z+q)
    B.add(glow or DARK(),[R(u,q,y-d) for u,q in pts],[tuple(range(len(pts)))])
    if frame:
        o=[(-w/2-.13*max(1,w),-.0),(w/2+.13*max(1,w),0)]+([(math.cos(t)*(w/2+.13*max(1,w)),h-w/2+math.sin(t)*(w/2+.13*max(1,w))) for t in np.linspace(0,math.pi,k)] if arch else[(w/2+.13,h+.13),(-w/2-.13,h+.13)]);B.add(frame,[R(u,q,y-d-.05) for u,q in pts+o]+[R(u,q,y) for u,q in o],[(i,(i+1)%len(pts),(i+1)%len(pts)+len(pts),i+len(pts)) for i in range(1,len(pts))]+[(i+len(pts),(i+1)%len(pts)+len(pts),(i+1)%len(pts)+2*len(pts),i+2*len(pts)) for i in range(1,len(pts))])
def merlons(B,mat,p,q,z,s=.8,h=.9,t=.5,point=False):
    L=math.dist(p,q);n=max(2,int(L/(s*1.9)));a=math.atan2(q[1]-p[1],q[0]-p[0])
    for i in range(n):
        k=(i+.5)/n;x,y=p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k;box(B,mat,x,y,s,t,z,z+h,a)
        if point:v=[(*rot((x+u,y+w),a,(x,y)),z+h+e) for u,w,e in((-s/2,-t/2,0),(s/2,-t/2,0),(s/2,t/2,0),(-s/2,t/2,0),(0,0,s*.7))];B.add(mat,v,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)])
def tower(B,wall,x,y,r,z0,h,roof=None,n=0,rh=None,mer=True,slits=2,a=0.,batter=.06):
    """n=0: czworokąt, inaczej n-kąt."""
    fp=lambda k:[rot(p,a,(x,y)) for p in((x-r*k,y-r*k),(x+r*k,y-r*k),(x+r*k,y+r*k),(x-r*k,y+r*k))] if not n else ngon(x,y,r*k,n,a)
    if n and n>8:lathe(B,wall,x,y,[(r*(1+batter),z0),(r,z0+h*.3),(r,z0+h),(r*1.08,z0+h+.25),(r*1.08,z0+h+.8)],n)
    else:prism(B,wall,fp(1+batter),z0,z0+h*.12);prism(B,wall,fp(1),z0+h*.1,z0+h);prism(B,wall,fp(1.08),z0+h,z0+h+.8)
    if roof:
        if n and n>8:cone(B,roof,x,y,r*1.08,z0+h+.8,rh or r*2.1,n)
        else:
            k=r*1.25;zz=z0+h+.8;hh=rh or r*2;b=[rot(p,a,(x,y)) for p in((x-k,y-k),(x+k,y-k),(x+k,y+k),(x-k,y+k))] if not n else ngon(x,y,k*1.05,n,a);nn=len(b)
            for i in range(nn):p,q=b[i],b[(i+1)%nn];l=math.dist(p,q);B.add(roof,[(*p,zz-.2),(*q,zz-.2),(x,y,zz+hh)],[(0,1,2)],[(0,0),(l,0),(l/2,math.hypot(hh,k))])
            B.add(DARK(),[(*p,zz-.2) for p in b],[tuple(range(nn))[::-1]])
    elif mer:
        b=fp(1.04) if not(n and n>8) else ngon(x,y,r*1.04,max(8,n//2));nn=len(b)
        for i in range(nn):merlons(B,wall,b[i],b[(i+1)%nn],z0+h+.8,.62,.8,.36)
    for i in range(slits):window(B,x,y-r*(1 if not n else math.cos(math.pi/n)),z0+h*(.38+.3*i),.24,1.1,a,(x,y),True)
def wallseg(B,mat,p,q,z0,h,t=1.4,mer=True,pt=False,cap=None):
    a=math.atan2(q[1]-p[1],q[0]-p[0]);nx,ny=-math.sin(a)*t/2,math.cos(a)*t/2;prism(B,mat,[(p[0]+nx,p[1]+ny),(p[0]-nx,p[1]-ny),(q[0]-nx,q[1]-ny),(q[0]+nx,q[1]+ny)],z0,z0+h)
    if mer:
        for s in(-1,1):merlons(B,mat,(p[0]+nx*s*.8,p[1]+ny*s*.8),(q[0]+nx*s*.8,q[1]+ny*s*.8),z0+h,.7,.85,.32,pt)
def palis(B,mat,p,q,z0,h,r=.17,rng=None):
    L=math.dist(p,q);n=int(L/(r*1.95))
    for i in range(n):k=(i+.5)/n;x,y=p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k;e=(rng.random() if rng is not None else .5)*.35;lathe(B,mat,x,y,[(r,z0-1),(r*.95,z0+h+e),(.02,z0+h+e+.45)],6)
def house(B,x,y,w,d,h,z,wall,roof,a=0.,rh=None,win=True,chim=False,glow=None,frame=None,hip=0.):
    box(B,wall,x,y,w,d,z-1.5,z+h,a);gable(B,roof,wall,x,y,w,d,z+h,rh or w*.62,a,(x,y),hip=hip);window(B,x-w*.22,y-d/2,z,.95,1.95,a,(x,y),False,frame)
    if win:
        window(B,x+w*.22,y-d/2,z+h*.42,.6,.8,a,(x,y),False,frame,glow)
        for i in range(max(1,int(d/3))):
            yy=y-d/2+(i+.5)*d/max(1,int(d/3))
            for s in(-1,1):window(B,x+(yy-y)*1.*0+0,y-w/2,z+h*.42,.55,.75,a+s*math.pi/2,(x,y),False,frame,glow) if d<w*1.3 else None
    if chim:box(B,wall,x+w*.2,y+d*.1,.7,.7,z+h,z+h+w*.75,a,(x,y))
def flathouse(B,x,y,w,d,h,z,wall,a=0.,mer=True,frame=None,glow=None):
    box(B,wall,x,y,w,d,z-1.5,z+h,a);P=[rot(p,a,(x,y)) for p in((x-w/2,y-d/2),(x+w/2,y-d/2),(x+w/2,y+d/2),(x-w/2,y+d/2))]
    for i in range(4):
        p,q=P[i],P[(i+1)%4];wallseg(B,wall,p,q,z+h,.45,.25,False)
        if mer:merlons(B,wall,p,q,z+h+.45,.5,.45,.25)
    window(B,x-w*.2,y-d/2,z,.95,2.,a,(x,y),True,frame);[window(B,x+w*u,y-d/2,z+h*.55,.45,.8,a,(x,y),True,None,glow) for u in(.1,.3)]
    window(B,x,y-w/2,z+h*.55,.45,.8,a+math.pi/2,(x,y),True,None,glow);window(B,x,y-w/2,z+h*.55,.45,.8,a-math.pi/2,(x,y),True,None,glow)
def arcade(B,wall,x,y,w,z,n,h,aw=.62,a=0.,c=None,frame=None,glow=None):
    for i in range(n):window(B,x-w/2+(i+.5)*w/n,y,z,w/n*aw,h,a,c or(x,y),True,frame,glow)
def church(B,x,y,s,z,wall,roof,a=0.,west=2,apse=True,cross_=True,tr=True,spire=2.2,glow=None,frame=None):
    """Romańska bazylika, fasada w -y. s: szerokość nawy głównej."""
    c=(x,y);L=s*3.6;H=s*1.55;h2=s*.85;r=lambda px,py:rot((px,py),a,c);bx=lambda mt,px,py,w,d,z0,z1:prism(B,mt,[r(px-w/2,py-d/2),r(px+w/2,py-d/2),r(px+w/2,py+d/2),r(px-w/2,py+d/2)],z0,z1)
    bx(wall,x,y,s,L,z-2,z+H);gable(B,roof,wall,x,y,s,L,z+H,s*.62,a,c)
    for q in(-1,1):
        bx(wall,x+q*s*.78,y,s*.58,L,z-2,z+h2);xa,xb=x+q*s*.5,x+q*s*1.12;v=[(*r(xb,y-L/2-.2),z+h2),(*r(xb,y+L/2+.2),z+h2),(*r(xa,y+L/2+.2),z+h2+s*.34),(*r(xa,y-L/2-.2),z+h2+s*.34)];B.add(roof,v,[(0,1,2,3) if q>0 else(3,2,1,0)],[(0,0),(L,0),(L,s*.7),(0,s*.7)] if q>0 else[(0,s*.7),(L,s*.7),(L,0),(0,0)])
        for i in range(5):
            yy=(i+.5)/5*L-L/2;window(B,x+yy*q*1.,y-s*1.07,z+h2*.4,s*.13,s*.36,a+q*math.pi/2,c,True,frame,glow);window(B,x+yy*q,y-s*.5,z+H*.72,s*.12,s*.30,a+q*math.pi/2,c,True,frame,glow)
    if tr:
        bx(wall,x,y+L*.22,s*3.,s*.95,z-2,z+H*.96);w=s*.95;b2=[r(x-s*1.5,y+L*.22),r(x+s*1.5,y+L*.22)];gable(B,roof,wall,*rot((x,y+L*.22),a,c),w,s*3.,z+H*.96,s*.58,a+math.pi/2)
        for q in(-1,1):window(B,x+L*.22*q,y-s*1.5,z+H*.45,s*.2,s*.5,a+q*math.pi/2,c,True,frame,glow)
        tx,ty=r(x,y+L*.22);prism(B,wall,ngon(tx,ty,s*.52,8,a+.39),z+H,z+H+s*1.05)
        for i in range(8):window(B,tx,ty-s*.48,z+H+s*.62,s*.13,s*.3,a+i*math.pi/4,(tx,ty),True)
        k=ngon(tx,ty,s*.62,8,a+.39);[B.add(roof,[(*k[i],z+H+s*1.02),(*k[(i+1)%8],z+H+s*1.02),(tx,ty,z+H+s*1.75)],[(0,1,2)],[(0,0),(s*.5,0),(s*.25,s)]) for i in range(8)]
        if cross_:cross(B,tx,ty,z+H+s*1.7,s*.13)
    if apse:
        ax,ay=r(x,y+L/2);lathe(B,wall,ax,ay,[(s*.46,z-2),(s*.46,z+H*.72)],20);cone(B,roof,ax,ay,s*.46,z+H*.72,s*.4)
    for i in range(west):
        q=(-1,1)[i] if west==2 else 0;tx,ty=r(x+q*s*.85,y-L/2-(.15*s if west==2 else s*.3));th=H*1.5;tower(B,wall,tx,ty,s*.36 if west==2 else s*.44,z-2,th+2,roof,0,s*spire*.4,False,0,a)
        for f in range(3):
            for u in((-.42,.42) if f else(0,)):
                for e in(0,1,-1):window(B,tx+u*s*.32,ty-s*(.36 if west==2 else .44),z+th*(.30+.24*f),s*.11,s*.32,a+e*math.pi/2,(tx,ty),True,frame,glow if f==0 else None)
        if cross_:cross(B,tx,ty,z+th+s*spire*.4+.6,s*.10)
    window(B,x,y-L/2,z,s*.34,s*.62,a,c,True,frame or wall);arcade(B,wall,x,y-L/2,s*.7,z+H*.62,3,s*.34,.55,a,c,frame,glow)
def banner(B,x,y,z,h,c,w=1.6,l=1.1,wind=1,mat=None,rng=None):
    lathe(B,m.wood('#6e4a2a'),x,y,[(.07,z),(.05,z+h)],8);fl=mat or m.cloth(c);n=10;ph=x*1.7+y
    v=[(x+wind*w*i/n,y+.16*math.sin(i*.9+ph)*(i/n)**.5,z+h-.1-l*j-(i/n)**1.5*.25+(.5-abs(j-.5))*0) for i in range(n+1) for j in(0,.5,1)];f=[(i*3+j,i*3+j+1,i*3+j+4,i*3+j+3) for i in range(n) for j in(0,1)];B.add(fl,v,f,None,True)
def ship(B,x,y,z,s,a,sail,strip='#e8dcc0',kind='long',wind=1):
    """Łódź długa (long) lub galera/koga."""
    n=17;v=[];f=[];wd=m.wood('#6e4a2c',.4);R=lambda u,w,q:(*rot((x+u*s,y+w*s),a,(x,y)),z+q*s)
    for i in range(n):
        t=-1+2*i/(n-1);w=(1-abs(t)**2.6)*(.17 if kind=='long' else .26);g=abs(t)**3.2*(.62 if kind=='long' else .34)
        for k,(kw,kz) in enumerate(((0,-.10),(.62,-.04),(.95,.10),(1.,.24),(.93,.24),(.6,.04))):
            for sd in(1,-1):v.append(R(t*1.05,sd*w*kw,kz*(1.4 if kind!='long' else 1)+g))
    for i in range(n-1):
        for k in range(5):
            for d in(0,1):a_,b_=i*12+k*2+d,(i+1)*12+k*2+d;f.append((a_,b_,b_+2,a_+2) if d else(a_,a_+2,b_+2,b_))
    B.add(wd,v,f,None,True);lathe(B,wd,*rot((x,y),a,(x,y)),[(.022*s,z),(.014*s,z+1.45*s)],8);
    if sail:
        q=[];e=[];W=9;ms=m.cloth(sail,rough=.8);ml=m.cloth(strip,rough=.8)
        for i in range(W+1):
            for j in range(8):u=-.5+i/W;t=j/7;q.append(R(wind*(.16*math.sin(math.pi*min(1,t*1.0))+.04)*(1-u*u*1.5),u*(.95+.14*t),1.38-1.0*t))
        for i in range(W):B.add(ms if i%2 else ml,q[i*8:i*8+16],[(j,j+1,j+9,j+8) for j in range(7)],None,True)
        for zz in(1.39,):p,r_=R(0,-.52,zz),R(0,.52,zz);B.add(wd,[(p[0],p[1],p[2]-.015*s),(r_[0],r_[1],r_[2]-.015*s),(r_[0],r_[1],r_[2]+.025*s),(p[0],p[1],p[2]+.025*s)],[(0,1,2,3)])
    if kind=='long':
        for i in range(9):
            u=-.62+i*.155
            for sd in(-1,1):
                w=(1-abs(u/1.05)**2.6)*.17+.012;cc=R(u,sd*w,.24);nn=[R(u+math.cos(t)*.062,sd*(w+.004),.24+math.sin(t)*.062) for t in np.linspace(0,6.283,13)[:-1]];B.add([m.cloth(sail or '#8c1f2b'),m.cloth('#d9b450'),m.cloth(strip)][i%3],nn,[tuple(range(12)) if sd<0 else tuple(range(12))[::-1]])
# ---------- rośliny ----------
_tree={}
def tree(kind,rng,c=None):
    """Zwraca listę siatek wzorca (pień, liście), wysokość ok. 1."""
    key=(kind,c,int(rng.integers(3)))
    if key in _tree:return _tree[key]
    r=np.random.default_rng(hash(key[2])+len(kind)*7);B=Batch();bark=m.wood('#5a4632' if kind!='birch' else '#d8d2c4',.5);lf={'oak':'#5f7d36','pine':'#2f4a30','cyp':'#33502f','palm':'#5e7f34','birch':'#8aa23e','olive':'#7d8c5a','autumn':'#b5702a','bare':'#5a4632'}[kind];L=leaf(c or lf)
    def leaves(P,size,D=None,asp=1.):
        n=len(P);a=r.normal(size=(n,3));a/=np.linalg.norm(a,axis=1,keepdims=True);b=np.cross(a,r.normal(size=(n,3)));b/=np.linalg.norm(b,axis=1,keepdims=True)
        if D is not None:a=D;b=np.cross(a,r.normal(size=(n,3)));b/=np.linalg.norm(b,axis=1,keepdims=True)
        s=size*r.uniform(.6,1.3,(n,1));v=np.stack([P-a*s*asp-b*s*.5,P+a*s*asp-b*s*.15,P+a*s*asp*1.1+b*s*.15,P-a*s*asp*.8+b*s*.5],1).reshape(-1,3);me=bpy.data.meshes.new('lv');me.from_pydata([],[],[]);me.vertices.add(n*4);me.vertices.co.foreach_set(v.astype(np.float32).ravel()) if False else me.vertices.foreach_set('co',v.astype(np.float32).ravel());me.loops.add(n*4);me.loops.foreach_set('vertex_index',np.arange(n*4));me.polygons.add(n);me.polygons.foreach_set('loop_start',np.arange(n)*4);me.update(calc_edges=True);me.materials.append(L);return me
    def br(p,q,ra,rb):
        p,q=np.array(p),np.array(q);d=q-p;u=np.cross(d,[.3,.5,.1]);u/=np.linalg.norm(u);w=np.cross(d,u);w/=np.linalg.norm(w);v=[tuple(o+(u*math.cos(t)+w*math.sin(t))*k) for o,k in((p,ra),(q,rb)) for t in np.linspace(0,6.283,7)[:-1]];B.add(bark,v,[(i,(i+1)%6,(i+1)%6+6,i+6) for i in range(6)],None,True)
    if kind in('oak','birch','olive','autumn','bare'):
        th=.30 if kind!='olive' else .18;br((0,0,-.05),(.01,.01,th),.035,.026);C=[]
        for i in range(9):
            t=i*2.4;h=r.uniform(.42,.86);R=r.uniform(.10,.30)*(1.15-h*.5)*(1.25 if kind=='olive' else 1);q=(math.cos(t)*R,math.sin(t)*R,h if kind!='olive' else h*.62);br((.01,.01,th-.05*r.random()),q,.018,.006);C.append((*q,r.uniform(.13,.20)))
            if kind=='bare':
                for k in range(7):d=r.normal(size=3)*.09;d[2]=abs(d[2])+.03;br(q,np.array(q)+d,.006,.002);[br(np.array(q)+d*e,np.array(q)+d*e+r.normal(size=3)*.05+[0,0,.03],.003,.001) for e in(.5,.8,1.)]
        me=[]
        if kind!='bare':
            P=[]
            for x,y,z,s in C:q=r.normal(size=(620,3));q/=np.linalg.norm(q,axis=1,keepdims=True);P.append(np.array([x,y,z])+q*s*r.uniform(.72,1.05,(620,1))*[1,1,.8])
            me=[leaves(np.concatenate(P),.021)]
    elif kind in('pine','cyp'):
        br((0,0,-.05),(0,0,.95),.022,.004);P=[];D=[]
        for i in range(5200):
            t=r.random()**.75;z=.12+.86*(1-t) if kind=='pine' else .06+.92*(1-t);k=int(z*17)/17;R=(.27*(1-z)+.012)*(.55+.45*(1-(z*17-int(z*17)))) if kind=='pine' else .085*math.sin(min(1,(1.02-z)*2.4)*1.57)*(.8 if z>.1 else .5);a=r.random()*6.283;q=R*r.uniform(.45,1.);P.append((math.cos(a)*q,math.sin(a)*q,z-q*(.42 if kind=='pine' else -.2)));D.append((math.cos(a),math.sin(a),-.55 if kind=='pine' else 1.6))
        D=np.array(D);D/=np.linalg.norm(D,axis=1,keepdims=True);me=[leaves(np.array(P),.017,D,1.7)]
    else: # palma
        br((0,0,-.05),(.03,0,.4),.028,.022);br((.03,0,.39),(.05,.01,.78),.022,.019);P=[];D=[]
        for i in range(22):
            a=i*2.4+r.random();e=r.uniform(-.1,1.1);L_=r.uniform(.30,.40)
            for k in np.linspace(.05,1,42):
                o=np.array([.05+math.cos(a)*L_*k*math.cos(e*.6),.01+math.sin(a)*L_*k*math.cos(e*.6),.78+L_*(k*math.sin(e)*.75-k*k*.62)])
                for s in(-1,1):d=np.array([-math.sin(a)*s+math.cos(a)*.7,math.cos(a)*s+math.sin(a)*.7,-.35]);d/=np.linalg.norm(d);P.append(o+d*.028*(1.2-k*.7));D.append(d)
        me=[leaves(np.array(P),.017,np.array(D),2.)]
    o=B.done('tree');ms=[q.data for q in o]+me
    for q in o:bpy.data.objects.remove(q)
    _tree[key]=ms;return ms
def plant(kind,x,y,z,h,rng,c=None):
    a=rng.random()*6.283;k=rng.uniform(.9,1.12)
    for me in tree(kind,rng,c):o=bpy.data.objects.new('t',me);o.location=(x,y,z);o.scale=(h*k,h*k,h);o.rotation_euler=(0,0,a);bpy.context.scene.collection.objects.link(o)
# ---------- teren, niebo ----------
def noise2(x,y,seed=0,oct=5,rid=False):
    r=np.random.default_rng(seed);T=r.random((256,256));s=np.zeros_like(x,dtype=float);a=1.;t=0
    for o in range(oct):
        u,v=x*2**o+o*17.3,y*2**o+o*9.1;i,j=np.floor(u).astype(int),np.floor(v).astype(int);fu,fv=u-i,v-j;fu=fu*fu*(3-2*fu);fv=fv*fv*(3-2*fv);g=lambda p,q:T[p%256,q%256];n=(g(i,j)*(1-fu)+g(i+1,j)*fu)*(1-fv)+(g(i,j+1)*(1-fu)+g(i+1,j+1)*fu)*fv
        if rid:n=1-abs(n*2-1)
        s+=n*a;t+=a;a*=.5
    return s/t
def terrain(fn,x0,x1,y0,y1,nx,ny,mat,power=1.,name='ter'):
    X,Y=np.meshgrid(np.linspace(x0,x1,nx),y0+(y1-y0)*np.linspace(0,1,ny)**power);Z=fn(X,Y);v=np.stack([X,Y,Z],-1).reshape(-1,3).astype(np.float32);i=np.arange(nx*ny).reshape(ny,nx);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4);me=bpy.data.meshes.new(name);me.vertices.add(len(v));me.vertices.foreach_set('co',v.ravel());me.loops.add(f.size);me.loops.foreach_set('vertex_index',f.ravel());me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(len(f))*4);me.update(calc_edges=True);me.polygons.foreach_set('use_smooth',np.ones(len(f),bool));me.materials.append(mat);o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
def grass(fn,x0,x1,y0,y1,n,rng,h=.35,c='#7d8c3e',mask=None):
    x=rng.uniform(x0,x1,n);y=y0+(y1-y0)*rng.random(n)**1.7;z=fn(x,y);k=noise2(x*.25,y*.25,5,3)>.42
    if mask is not None:k&=mask(x,y,z)
    x,y,z=x[k],y[k],z[k]
    from human import strands
    strands('grass',np.c_[x,y,z],np.c_[rng.normal(0,.35,len(x)),rng.normal(0,.35,len(x)),np.ones(len(x))],h*rng.uniform(.5,1.4,len(x)),gmat(c),.010,5,.10,.06,0,rng)
@cached
def gmat(c):
    s=N('gr');q=s.n('ShaderNodeHairInfo');h=lin(c);r=s.ramp(q,'Random',[(0,.1),(1,.2)]);r.color_ramp.elements[0].color=(h[0]*.45,h[1]*.55,h[2]*.4,1);r.color_ramp.elements[1].color=(min(1,h[0]*1.5),h[1]*1.25,h[2]*1.2,1);s.l(r,0,s.b,'Base Color');s.set(Roughness=.8);return s.m
def sky(sun=(-.7,-.5,.45),top='#4f86c0',hor='#e8d9bb',cloud=.5,ccol='#fff6e6',cdark='#a7a5ad',k=1.,seed=0.,sc=2.2):
    w=bpy.context.scene.world.node_tree;w.nodes.clear();n=lambda t,**a:_mk(w,t,a);l=lambda a,i,b,j:w.links.new(a.outputs[i],b.inputs[j]);g=n('ShaderNodeTexCoord');z=n('ShaderNodeSeparateXYZ');l(g,'Generated',z,0);r=n('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.0;e[0].color=lin(hor);e[1].position=.42;e[1].color=lin(top);l(z,2,r,0)
    # chmury: rzut na płaską warstwę
    a=n('ShaderNodeMath',operation='MAXIMUM');a.inputs[1].default_value=.02;l(z,2,a,0);ad=n('ShaderNodeMath',operation='ADD');ad.inputs[1].default_value=.16;l(a,0,ad,0);dv=n('ShaderNodeVectorMath',operation='DIVIDE');l(g,'Generated',dv,0);cx=n('ShaderNodeCombineXYZ');[l(ad,0,cx,i) for i in range(3)];l(cx,0,dv,1);mp=n('ShaderNodeMapping');mp.inputs['Location'].default_value=(seed*3.1,seed*1.7,seed);mp.inputs['Scale'].default_value=(1.,1.5,0.);l(dv,0,mp,0)
    q=n('ShaderNodeTexNoise',Scale=sc*.55,Detail=9.,Roughness=.58);l(mp,0,q,'Vector');cr=n('ShaderNodeValToRGB');ce=cr.color_ramp.elements;t=.64-cloud*.26;ce[0].position=t;ce[0].color=(0,0,0,1);ce[1].position=t+.16;ce[1].color=(1,1,1,1);l(q,0,cr,0);q2=n('ShaderNodeTexNoise',Scale=sc*1.1,Detail=8.,Roughness=.6);l(mp,0,q2,'Vector');cc=n('ShaderNodeValToRGB');cc.color_ramp.elements[0].position=.36;cc.color_ramp.elements[0].color=lin(cdark);cc.color_ramp.elements[1].position=.62;cc.color_ramp.elements[1].color=lin(ccol);l(q2,0,cc,0);mx=n('ShaderNodeMix',data_type='RGBA');l(cr,0,mx,0);l(r,0,mx,6);l(cc,0,mx,7)
    s=np.array(sun);s=s/np.linalg.norm(s);dt=n('ShaderNodeVectorMath',operation='DOT_PRODUCT');dt.inputs[1].default_value=tuple(s);l(g,'Generated',dt,0);pw=n('ShaderNodeMath',operation='POWER',use_clamp=True);pw.inputs[1].default_value=7.;l(dt,'Value',pw,0);gl=n('ShaderNodeMix',data_type='RGBA',blend_type='ADD');gl.inputs[7].default_value=(.55,.38,.18,1);l(pw,0,gl,0);l(mx,2,gl,6);b=n('ShaderNodeBackground');b.inputs[1].default_value=k;l(gl,2,b,0);o=n('ShaderNodeOutputWorld');l(b,0,o,0);return s
def _mk(w,t,a):
    q=w.nodes.new(t)
    for x,v in a.items():
        if x in q.inputs:q.inputs[x].default_value=v
        else:setattr(q,x,v)
    return q
def haze(c='#d8cdb8',D=900.,k=.92,start=0.):
    """Perspektywa powietrzna w każdym materiale."""
    for mt in bpy.data.materials:
        if not mt.node_tree or mt.get('hz'):continue
        n=mt.node_tree;o=next((q for q in n.nodes if q.type=='OUTPUT_MATERIAL'),None)
        if not o or not o.inputs[0].links:continue
        mt['hz']=1;s=o.inputs[0].links[0].from_socket;cd=n.nodes.new('ShaderNodeCameraData');a=n.nodes.new('ShaderNodeMath');a.operation='MULTIPLY_ADD';a.inputs[1].default_value=-1/D;a.inputs[2].default_value=start/D;n.links.new(cd.outputs['View Distance'],a.inputs[0]);e=n.nodes.new('ShaderNodeMath');e.operation='EXPONENT';n.links.new(a.outputs[0],e.inputs[0]);f=n.nodes.new('ShaderNodeMath');f.operation='MULTIPLY_ADD';f.inputs[1].default_value=-k;f.inputs[2].default_value=k;f.use_clamp=True;n.links.new(e.outputs[0],f.inputs[0]);em=n.nodes.new('ShaderNodeEmission');em.inputs[0].default_value=lin(c);mx=n.nodes.new('ShaderNodeMixShader');lp=n.nodes.new('ShaderNodeLightPath');g=n.nodes.new('ShaderNodeMath');g.operation='MULTIPLY';n.links.new(lp.outputs[0],g.inputs[0]);n.links.new(f.outputs[0],g.inputs[1]);n.links.new(g.outputs[0],mx.inputs[0]);n.links.new(s,mx.inputs[1]);n.links.new(em.outputs[0],mx.inputs[2]);n.links.new(mx.outputs[0],o.inputs[0])
def mask_pass(out):
    """Drugie przejście: elementy w kolorze państwa na biało."""
    s=bpy.context.scene;s.view_settings.view_transform='Raw';s.view_settings.look='None';s.view_settings.exposure=0;s.cycles.samples=12;s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=False;W=[]
    for c in('#ffffff','#000000'):q=bpy.data.materials.new('k');q.use_nodes=True;n=q.node_tree;n.nodes.clear();e=n.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=lin(c);o=n.nodes.new('ShaderNodeOutputMaterial');n.links.new(e.outputs[0],o.inputs[0]);W.append(q)
    for o in bpy.data.objects:
        if hasattr(o.data,'materials'):
            for i,q in enumerate(o.data.materials):
                if q:o.data.materials[i]=W[0] if q.get('team') else W[1]
    s.render.filepath=out;bpy.ops.render.render(write_still=True)
