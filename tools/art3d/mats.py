# Materiały proceduralne. Kolory sRGB jako '#rrggbb'.
import bpy
def lin(h):return tuple(((c/12.92) if c<=.04045 else ((c+.055)/1.055)**2.4) for c in [int(h[i:i+2],16)/255 for i in(1,3,5)])+(1,)
_m={}
class N:
    def __init__(s,name):
        m=bpy.data.materials.new(name);m.use_nodes=True;s.m=m;s.t=m.node_tree;s.t.nodes.clear();s.o=s.n('ShaderNodeOutputMaterial');s.b=s.n('ShaderNodeBsdfPrincipled');s.l(s.b,0,s.o,0)
    def n(s,k,**a):
        q=s.t.nodes.new(k)
        for x,v in a.items():
            if x in q.inputs:q.inputs[x].default_value=v
            else:setattr(q,x,v)
        return q
    def l(s,a,i,b,j):s.t.links.new(a.outputs[i],b.inputs[j])
    def set(s,**k):
        for x,v in k.items():s.b.inputs[x.replace('_',' ')].default_value=v
        return s
    def noise(s,sc,det=6,rough=.6,co='Object',dist=0.):
        c=s.n('ShaderNodeTexCoord');q=s.n('ShaderNodeTexNoise',Scale=sc,Detail=det,Roughness=rough,Distortion=dist);s.l(c,co,q,'Vector');return q
    def ramp(s,src,out,stops):
        r=s.n('ShaderNodeValToRGB');e=r.color_ramp.elements
        while len(e)<len(stops):e.new(.5)
        for q,(p,c) in zip(e,stops):q.position=p;q.color=lin(c) if isinstance(c,str) else (c,c,c,1)
        s.l(src,out,r,0);return r
    def bump(s,src,out,h,d=.01,prev=None):
        b=s.n('ShaderNodeBump',Strength=h,Distance=d);s.l(src,out,b,'Height')
        if prev:s.l(prev,0,b,'Normal')
        s.l(b,0,s.b,'Normal');return b
def cached(fn):
    def w(*a,**k):
        key=(fn.__name__,a,tuple(sorted(k.items())))
        if key not in _m:_m[key]=fn(*a,**k)
        return _m[key]
    return w
@cached
def skin(c='#d9a585',red=.5):
    s=N('skin');n=s.noise(38,8,.65);r=s.ramp(n,0,[(.3,c),(.7,c)]);h=lin(c);r.color_ramp.elements[0].color=(h[0]*.80,h[1]*.66,h[2]*.60,1);at=s.n('ShaderNodeAttribute',attribute_name='red');mx=s.n('ShaderNodeMix',data_type='RGBA');mx.inputs[7].default_value=(h[0]*.72,h[1]*.36,h[2]*.36,1);s.l(at,'Fac',mx,0);s.l(r,0,mx,6);a2=s.n('ShaderNodeAttribute',attribute_name='sock');m2=s.n('ShaderNodeMix',data_type='RGBA');m2.inputs[7].default_value=(h[0]*.55,h[1]*.40,h[2]*.40,1);q=s.n('ShaderNodeMath',operation='MULTIPLY');q.inputs[1].default_value=.55;s.l(a2,'Fac',q,0);s.l(q,0,m2,0);s.l(mx,2,m2,6);s.l(m2,2,s.b,'Base Color');s.set(Roughness=.48,Subsurface_Weight=.22,Subsurface_Scale=.012,Subsurface_Radius=(1,.35,.2));p=s.n('ShaderNodeTexVoronoi',Scale=900.);c=s.n('ShaderNodeTexCoord');s.l(c,'Object',p,'Vector');b=s.bump(n,0,.25,.004);s.bump(p,0,.12,.0009,b);return s.m
@cached
def hair(c='#5a3a20',rough=.42):
    s=N('hair');q=s.n('ShaderNodeHairInfo');h=lin(c);r=s.ramp(q,'Random',[(0,.1),(1,.2)]);r.color_ramp.elements[0].color=(h[0]*.45,h[1]*.45,h[2]*.45,1);r.color_ramp.elements[1].color=(min(1,h[0]*1.5),min(1,h[1]*1.45),min(1,h[2]*1.4),1);s.l(r,0,s.b,'Base Color');s.set(Roughness=rough,Specular_IOR_Level=.55,Anisotropic=.6);return s.m
@cached
def cloth(c,weave=520.,rough=.86,sheen=.4,pat=None,k=1.):
    s=N('cloth');n=s.noise(7,5,.6);h=lin(c);r=s.ramp(n,0,[(.3,.1),(.72,.2)]);r.color_ramp.elements[0].color=(h[0]*.72,h[1]*.70,h[2]*.72,1);r.color_ramp.elements[1].color=(min(1,h[0]*1.12),min(1,h[1]*1.1),min(1,h[2]*1.08),1);s.l(r,0,s.b,'Base Color');s.set(Roughness=rough,Sheen_Weight=sheen,Sheen_Roughness=.4)
    co=s.n('ShaderNodeTexCoord');w=s.n('ShaderNodeTexWave',Scale=weave,Distortion=.6,Detail=1.);s.l(co,'Object',w,'Vector');w2=s.n('ShaderNodeTexWave',Scale=weave,Distortion=.6,Detail=1.,bands_direction='Z');s.l(co,'Object',w2,'Vector');f=s.noise(14,3,.5);b=s.bump(f,0,.5,.012*k);b=s.bump(w,0,.18,.0008,b);s.bump(w2,0,.18,.0008,b);return s.m
@cached
def steel(c='#b9bec4',rough=.3,dent=.5):
    s=N('steel');n=s.noise(16,8,.62);r=s.ramp(n,0,[(.35,rough+.22),(.7,rough-.08)]);s.l(r,0,s.b,'Roughness');h=lin(c);q=s.ramp(n,0,[(.28,.1),(.6,.2)]);q.color_ramp.elements[0].color=(h[0]*.55,h[1]*.5,h[2]*.45,1);q.color_ramp.elements[1].color=h;s.l(q,0,s.b,'Base Color');s.set(Metallic=1.);s.bump(n,0,.22*dent,.01);return s.m
@cached
def gold(c='#e0a93f',rough=.24):
    s=N('gold');n=s.noise(60,6,.6);r=s.ramp(n,0,[(.3,rough+.2),(.7,rough)]);s.l(r,0,s.b,'Roughness');h=lin(c);q=s.ramp(n,0,[(.3,.1),(.6,.2)]);q.color_ramp.elements[0].color=(h[0]*.5,h[1]*.42,h[2]*.35,1);q.color_ramp.elements[1].color=h;s.l(q,0,s.b,'Base Color');s.set(Metallic=1.);s.bump(n,0,.12,.004);return s.m
@cached
def mail(c='#8f959b',sc=62.):
    s=N('mail');co=s.n('ShaderNodeTexCoord');m=s.n('ShaderNodeMapping');m.inputs['Scale'].default_value=(sc,sc*.6,sc*1.25);s.l(co,'Object',m,0);v=s.n('ShaderNodeTexVoronoi',Scale=1.8,Randomness=.12);s.l(m,0,v,'Vector');h=lin(c);r=s.ramp(v,'Distance',[(.22,.1),(.5,.2)]);r.color_ramp.elements[0].color=(h[0]*.10,h[1]*.10,h[2]*.10,1);r.color_ramp.elements[1].color=h;s.l(r,0,s.b,'Base Color');s.set(Metallic=.9,Roughness=.38);s.bump(v,'Distance',.9,.006);return s.m
@cached
def leather(c='#5b3a22',rough=.55):
    s=N('leather');n=s.noise(26,9,.7);h=lin(c);r=s.ramp(n,0,[(.32,.1),(.7,.2)]);r.color_ramp.elements[0].color=(h[0]*.5,h[1]*.48,h[2]*.45,1);r.color_ramp.elements[1].color=(h[0]*1.25,h[1]*1.2,h[2]*1.15,1);s.l(r,0,s.b,'Base Color');s.set(Roughness=rough);s.bump(n,0,.4,.004);return s.m
@cached
def wood(c='#7a5232',sc=1.,rough=.72):
    s=N('wood');co=s.n('ShaderNodeTexCoord');m=s.n('ShaderNodeMapping');m.inputs['Scale'].default_value=(14*sc,14*sc,1.3*sc);s.l(co,'Object',m,0);n=s.n('ShaderNodeTexNoise',Scale=1.,Detail=9.,Roughness=.7,Distortion=.8);s.l(m,0,n,'Vector');h=lin(c);r=s.ramp(n,0,[(.3,.1),(.7,.2)]);r.color_ramp.elements[0].color=(h[0]*.38,h[1]*.34,h[2]*.3,1);r.color_ramp.elements[1].color=(h[0]*1.2,h[1]*1.15,h[2]*1.1,1);s.l(r,0,s.b,'Base Color');s.set(Roughness=rough);s.bump(n,0,.55,.02/sc);return s.m
@cached
def flat(c,rough=.6,metal=0.,emit=0.):
    s=N('flat');s.set(Base_Color=lin(c),Roughness=rough,Metallic=metal)
    if emit:s.set(Emission_Color=lin(c),Emission_Strength=emit)
    return s.m
@cached
def eye(c='#5b7a8c'):
    s=N('eye');co=s.n('ShaderNodeTexCoord');g=s.n('ShaderNodeVectorMath',operation='LENGTH');m=s.n('ShaderNodeMapping');s.l(co,'Object',m,0);m.inputs['Scale'].default_value=(1,0,1);s.l(m,0,g,0);h=lin(c);r=s.ramp(g,'Value',[(.0,.0),(.19,.0),(.21,.2),(.42,.3),(.47,.02),(.52,.8)]);e=r.color_ramp.elements;e[2].color=(h[0]*.6,h[1]*.6,h[2]*.6,1);e[3].color=h;e[4].color=(h[0]*.15,h[1]*.15,h[2]*.15,1);e[5].color=(.72,.66,.60,1);s.l(r,0,s.b,'Base Color');s.set(Roughness=.08,Coat_Weight=1.,Coat_Roughness=.02,Specular_IOR_Level=.6);return s.m
@cached
def brocade(a='#c99a3a',b='#5b2060',sc=70.):
    s=N('brocade');co=s.n('ShaderNodeTexCoord');mp=s.n('ShaderNodeMapping');mp.inputs['Rotation'].default_value=(0,.785,0);mp.inputs['Scale'].default_value=(sc,1.,sc);s.l(co,'Object',mp,0);v=s.n('ShaderNodeTexVoronoi',Scale=1.,Randomness=0.);s.l(mp,0,v,'Vector');A,B=lin(a),lin(b);r=s.ramp(v,'Distance',[(.18,.1),(.24,.2),(.38,.2),(.44,.1)]);e=r.color_ramp.elements;e[0].color=B;e[1].color=A;e[2].color=A;e[3].color=B;s.l(r,0,s.b,'Base Color');s.set(Roughness=.42,Metallic=.35,Sheen_Weight=.3);s.bump(v,'Distance',.35,.003);return s.m
