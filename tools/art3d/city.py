# Miasta na mapę: python city.py <katalog> [co ile] [od]; plik <kultura>_<obwarowanie 0-4>
import sys,os,time;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from build3 import *;import build3;from stage import *
PAL=dict(west=('#c9bda0','#e6dcc6'),ital=('#d9bd94','#ecd3a8'),byz=('#cf9f7c','#e2c2a0'),isl=('#d2a26c','#e0b988'),rus=('#e8dcc4','#e8dcc4'),slav=('#c4b491','#7a5636'),nord=('#9f988a','#6e5038'),celt=('#9a9486','#a0927a'))
def fade(mt,a,b):
    n=mt.node_tree;o=next(q for q in n.nodes if q.type=='OUTPUT_MATERIAL');src=o.inputs[0].links[0].from_socket;c=n.nodes.new('ShaderNodeTexCoord');sp=n.nodes.new('ShaderNodeMapping');sp.inputs['Scale'].default_value=(1,1.06,0);n.links.new(c.outputs['Object'],sp.inputs[0]);l=n.nodes.new('ShaderNodeVectorMath');l.operation='LENGTH';n.links.new(sp.outputs[0],l.inputs[0]);r=n.nodes.new('ShaderNodeMapRange');r.interpolation_type='SMOOTHSTEP';r.inputs[1].default_value=a;r.inputs[2].default_value=b;n.links.new(l.outputs['Value'],r.inputs[0]);t=n.nodes.new('ShaderNodeBsdfTransparent');x=n.nodes.new('ShaderNodeMixShader');n.links.new(r.outputs[0],x.inputs[0]);n.links.new(src,x.inputs[1]);n.links.new(t.outputs[0],x.inputs[2]);n.links.new(x.outputs[0],o.inputs[0])
def tm(k=0):
    q=tiles('#f2f2f2',.42,.5,True);return q
def city(cu,ft,out,px=(264,220)):
    s=reset(*px,40,True,.35);build3._tree.clear();world((.60,.68,.80),.85);rng=np.random.default_rng(ft*5+len(cu)+ord(cu[0]));B=Batch();cw,cp=PAL[cu];isl=cu=='isl';wooden=cu in('slav','nord','rus');st=stone(cw,.7) if not isl else plaster(cw);ho={'west':plaster(cp),'ital':plaster(cp),'byz':stone('#c98f6c',.4),'isl':plaster(cp),'rus':logs('#8a6240'),'slav':logs('#8a6240'),'nord':logs('#6e5038'),'celt':stone('#a0988a',.5)}[cu];T=tm();low=thatch('#b89550') if cu in('celt','slav','nord') else T;gd=m.gold('#e0ac3e',.25);lead=m.steel('#8fa3a8',.45);fr=m.wood('#5e3f24')
    R=[9,12,16,20,24][ft];fort=ft
    # podłoże
    gm=ground(*(('#b8955c','#a58350','#c9a86c') if isl else('#7d8848','#5c6d34','#9a8358')));fade(gm,R*1.02,R*1.34)
    terrain(lambda x,y:-.35-np.maximum(0,np.hypot(x,y*1.05)-R*1.0)**1.6*.10+.25*noise2(x*.3,y*.3,3),-R*1.45,R*1.45,-R*1.45,R*1.45,120,120,gm)
    def hs(x,y,k=1.):
        w=rng.uniform(4.2,5.4)*k;d=rng.uniform(5,7)*k;a=rng.uniform(-.5,.5)+(0 if rng.random()<.6 else 1.2)
        if isl:flathouse(B,x,y,w,d*.9,rng.uniform(3,4.6)*k,0,ho,a,True)
        elif cu=='nord':house(B,x,y,w*.95,d*1.35,2.2*k,0,ho,low if rng.random()<.6 else T,a,w*.72)
        else:house(B,x,y,w,d,rng.uniform(2.6,3.8)*k,0,ho,low if rng.random()<.45 else T,a,None,True,cu in('west','ital'))
    def land(x,y,k):
        if cu=='isl':
            flathouse(B,x,y,9*k,9*k,5.4*k,0,st);prism(B,st,ngon(x,y,3.4*k,8,.39),5*k,7.6*k);dome(B,m.gold('#e0ac3e',.3) if ft>2 else tiles('#f2f2f2',.5,.5,True),x,y,3.3*k,7.6*k,.95,point=True);crescent(B,x,y,12.0*k,1.3);mx=x+6.2*k;tower(B,st,mx,y+2,1.25*k,0,13*k,None,8,None,True,2);prism(B,st,ngon(mx,y+2,.75*k,8),13*k,17*k);dome(B,T,mx,y+2,.85*k,17*k,1.,point=True)
        elif cu=='byz':
            box(B,st,x,y,11*k,11*k,0,6*k);box(B,st,x,y,7*k,11.6*k,0,8.2*k)
            for q in(-1,1):dome(B,lead,x+q*3.6*k,y,2.6*k,6*k,.8)
            prism(B,st,ngon(x,y,3.7*k,12),7*k,9.8*k);[window(B,x,y-3.62*k,8.0*k,.55*k,1.4*k,i*math.pi/6,(x,y)) for i in range(12)];dome(B,lead,x,y,3.8*k,9.8*k,.78);cross(B,x,y,12.6*k,1.6);arcade(B,st,x,y-5.8*k,6*k,3.6*k,3,2.6*k,.6)
        elif cu=='rus':
            box(B,st,x,y,9*k,10*k,0,8*k);[lathe(B,st,x+u*2.7*k,y-5*k,[(1.36*k,7.9*k),(1.0*k,8.8*k),(.05,9.3*k)],16) for u in(-1,0,1)];arcade(B,st,x,y-5*k,7.6*k,3.2*k,3,3.4*k,.34)
            for u,v,r_,h in((0,0,1.75,13.2),(-2.8,-2.8,1.05,11),(2.8,-2.8,1.05,11),(-2.8,2.8,1.05,11.4),(2.8,2.8,1.05,11.4)):prism(B,st,ngon(x+u*k,y+v*k,r_*k,14),8*k,h*k);[window(B,x+u*k,y+v*k-r_*k*.98,h*k*.8,.3*k,1.5*k,i*math.pi/4,(x+u*k,y+v*k)) for i in range(8)];dome(B,gd,x+u*k,y+v*k,r_*1.12*k,h*k,.85,onion=True);cross(B,x+u*k,y+v*k,(h+r_*1.55)*k,1.1)
        elif cu=='nord':
            for i in range(3):w=(7.4-i*2.1)*k;zz=(0,4.4,7.8)[i]*k;box(B,ho,x,y,w,w*1.5,zz,zz+(3.4 if not i else 2.4)*k);gable(B,T if i<2 else lead,ho,x,y,w,w*1.5,zz+(3.2 if not i else 2.3)*k,w*.55,o=.6)
            cone(B,T,x,y,.9*k,11.5*k,4*k,8);cross(B,x,y,15.2*k,1.2)
        else:church(B,x,y+1.5*k,3.7*k,0,st,T,.32,2 if ft>=3 and cu!='celt' else 1,True,True,ft>=3,3.2)
        if cu=='celt' and ft>=2:lathe(B,st,x-7*k,y+1,[(1.35*k,0),(1.0*k,13*k)],18);cone(B,st,x-7*k,y+1,1.05*k,13*k,2.6*k,18)
    def ring(r,h,nt,th,rd):
        n=nt;ang=[-math.pi/2+math.pi/n+i*2*math.pi/n for i in range(n)];P=[(math.cos(a)*r,math.sin(a)*r*.86) for a in ang];fr_=n-1
        for i in range(n):
            p,q=P[i],P[(i+1)%n]
            if i==fr_:
                g=2.6;mid=((p[0]+q[0])/2,(p[1]+q[1])/2);wallseg(B,st,p,(mid[0]-g,mid[1]),-1,h+1);wallseg(B,st,(mid[0]+g,mid[1]),q,-1,h+1);box(B,st,mid[0],mid[1],g*2.1,3.4,-1,h+2.4);window(B,mid[0],mid[1]-1.7,0,2.6,h*.72,0,None,True,m.wood('#5e3f24'),m.wood('#4a2f1a',.6));merlons(B,st,(mid[0]-g,mid[1]-1.6),(mid[0]+g,mid[1]-1.6),h+2.4,.7,.85,.35)
            else:wallseg(B,st,p,q,-1,h+1,pt=isl)
        for i,p in enumerate(P):tower(B,st,*p,rd,-1,th+1,None if isl or cu=='byz' else T,0 if cu in('byz','ital','slav') else 14 if cu!='isl' else 0,rd*2.3,True,2)
    if ft==0:
        for x,y in((-4.5,1.5),(3.6,2.8),(1.2,-3.6)):hs(x,y,1.12)
        plant('palm' if isl else 'oak',7.4,-1.5,0,7,rng);plant('palm' if isl else 'oak',-7.5,5,0,7.5,rng);banner(B,-1.4,-1,0,10,None,3.4,2.4,mat=T2())
    elif ft==1:
        for x,y in((-7,2),(6.8,3.6),(5.8,-4.6),(-5.6,-5.6),(1,6.8)):hs(x,y,1.05)
        if wooden or cu=='celt':
            P=[(math.cos(a)*11.4,math.sin(a)*10) for a in np.linspace(-1.25,4.4,13)];[palis(B,m.wood('#7a5636'),P[i],P[i+1],0,2.6,.26,rng) for i in range(12)]
        tower(B,ho if wooden else st,0,-.5,2.5,0,9.5,None if isl else T,0,4.2,isl,2);banner(B,0,-.5,9.5 if isl else 13.5,5,None,3.6,2.4,mat=T2())
    elif ft==2:
        land(1.5,4.5,.80)
        for x,y in((-8,3),(-7,-5),(7.6,-5),(9.2,2.8),(0,-6.4)):hs(x,y,.92)
        ring(15,4.2,6,7.5,2.1);banner(B,-13,-7.5,8,7,None,4,2.6,mat=T2())
    elif ft==3:
        land(1,5.4,.98)
        for x,y in((-10,4.5),(-10,-3.5),(-4.4,-8.5),(4.4,-8.5),(10.6,-3.4),(11.4,4.6),(-3.4,-3.4)):hs(x,y,.95)
        ring(19,5.2,7,9.4,2.4);banner(B,-14.5,-10.6,11,8,None,4.6,3,mat=T2())
    else:
        land(1,6.6,1.18);tower(B,st,-9.5,7,3.2,0,15,None if isl or cu=='byz' else T,0,5.5,True,3)
        for x,y in((-15,-1),(-11,-6),(-5.4,-11),(4.4,-11.6),(11,-7),(15,0),(14.6,7),(-4.4,-4.6),(6.6,-4.8)):hs(x,y,1.)
        ring(23.4,6.2,9,11,2.7);banner(B,-9.5,7,20 if not isl else 16,8,None,5,3.2,mat=T2())
    B.done();e=math.radians(33);W=R*2.62;H_=W*px[1]/px[0];d=np.array([0,-math.cos(e),math.sin(e)]);T_=np.array([0,0,H_*.20+1.2]);camera(tuple(T_+d*200),tuple(T_),50,W);light('SUN',(-6,-5,8),(0,0,0),4.2,c=(1,.90,.74),angle=.05);render(out);mask_pass(out.replace('.png','_m.png'))
def T2():
    q=m.cloth('#f4f4f4',sheen=.2);q['team']=1;return q
if __name__=='__main__':
    L=[(c,f) for c in PAL for f in range(5)];st=int(sys.argv[2]) if len(sys.argv)>2 else 1;o=int(sys.argv[3]) if len(sys.argv)>3 else 0
    if os.environ.get('ONLY'):L=[(q.split('_')[0],int(q[-1])) for q in os.environ['ONLY'].split(',')]
    for c,f in L[o::st]:
        t=time.time();city(c,f,f'{sys.argv[1]}/{c}_{f}.png');print(c,f,round(time.time()-t,1),flush=True)
