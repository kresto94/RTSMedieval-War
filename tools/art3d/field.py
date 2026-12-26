# Pola bitew (teren) i mury do szturmu: python field.py <katalog>. Rzut równoległy, 1000x560 jednostek gry = 38x21,3 m.
import sys,os,time;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from build3 import *;import build3;from stage import *
EL=math.radians(33);K=1000/26.3
def base(tr,seed,px=(1600,896)):
    s=reset(*px,int(os.environ.get('SPP','26')),tr,.35);build3._tree.clear();world((.62,.70,.82),.8);d=np.array([0,-math.cos(EL),math.sin(EL)]);camera(tuple(d*300),(0,0,0),50,K);light('SUN',(-7,-4,7),(0,0,0),4.4,c=(1,.90,.72),angle=.03);return np.random.default_rng(seed)
Y=lambda v:-(v-280)/26.3/math.sin(EL)   # wiersz ekranu gry -> głębia
C=dict(p=('#7f9145','#61752f','#97894f'),s=('#b5a452','#97883c','#bfa868'),d=('#d3b276','#bb965c','#e2c792'),h=('#8f9150','#717a3a','#a69360'),f=('#5f7a38','#465f2a','#75683f'),w=('#66803f','#4d6a3a','#6f6a48'),m=('#8a8674','#6c6a5c','#9c9484'))
def field(t,out):
    r=base(False,ord(t));a,b,c=C[t];dry=t in'dm';f=lambda x,y:.55*noise2(x*.12,y*.12,3)+.12*noise2(x*.9,y*.9,5)-(.5*ss_(.60,.72,noise2(x*.10+3,y*.14,11,3)) if t=='w' else 0)
    G=ground(a,b,c,rock='#8b8478',slope=.45);terrain(f,-24,24,-26,30,420,460,G);z=lambda x,y:float(f(np.array([x]),np.array([y]))[0]);B=Batch()
    if t=='w':me=bpy.data.meshes.new('q');me.from_pydata([(-30,-30,.10),(30,-30,.10),(30,34,.10),(-30,34,.10)],[],[(0,1,2,3)]);me.materials.append(water('#35564a',1.2,.05));bpy.context.scene.collection.objects.link(bpy.data.objects.new('q',me))
    # wydeptany środek
    if not dry:
        grass(f,-20,20,-22,26,{'p':60000,'s':70000,'h':50000,'f':52000,'w':46000}[t],r,.22 if t!='s' else .42,a if t!='s' else '#c4ae5a',lambda x,y,z_:(np.abs(x)>1.5+3.5*noise2(y*.2,x*.1,8))&(z_>.12 if t=='w' else True))
        for i in range(260):
            x,y=r.uniform(-19,19),r.uniform(-21,24);col=['#e8c84a','#f0e8d8','#c4454f','#7f6fc0'][i%4];lathe(B,m.cloth(col),x,y,[(.05,z(x,y)+.24),(.01,z(x,y)+.30)],6)
    rk=rockm('#8b8478' if t!='d' else '#b59a70')
    for _ in range({'m':170,'h':60,'d':40}.get(t,26)):
        x,y=r.uniform(-19,19),r.uniform(-21,24);k=r.uniform(.08,.30)*(1.6 if t=='m' else 1);lathe(B,rk,x,y,[(k,z(x,y)-.1),(k*.95,z(x,y)+k*.4),(k*.5,z(x,y)+k*.8),(.01,z(x,y)+k*.85)],7,r.random()*3)
    kinds={'p':['oak','birch'],'s':['oak'],'d':['palm'],'h':['oak','birch'],'f':['pine','oak','oak'],'w':['birch','oak'],'m':['pine']}[t];n={'p':26,'s':9,'d':12,'h':26,'f':90,'w':26,'m':34}[t]
    for i in range(n):
        x=r.uniform(-21,21);y=r.uniform(Y(28),Y(-40)) if i%5 else r.uniform(Y(640),Y(585));plant(kinds[int(r.integers(len(kinds)))],x,y,z(x,y)-.05,r.uniform(2.9,4.4),r)
    for i in range({'d':16,'m':20}.get(t,46)):
        x=r.uniform(-20,20);y=r.uniform(Y(70),Y(0)) if i%3 else r.uniform(Y(600),Y(560));plant('olive' if dry else 'oak',x,y,z(x,y)-.05,r.uniform(.5,1.2),r,'#6d7a3a' if not dry else '#8f8c50')
    B.done();render(out)
def ss_(a,b,x):q=np.clip((x-a)/(b-a),0,1);return q*q*(3-2*q)
def wall(k,out):
    r=base(True,5);B=Batch();st={'stone':stone('#c9bda0',.32),'mud':plaster('#d2a26c'),'log':logs('#7a5636',.30)}[k];X=3.3;H=3.4 if k!='log' else 2.7;G=ground('#b39d72','#968058','#c2ae84') if k!='mud' else ground('#c9a06a','#b08850','#d8b684')
    # dziedziniec
    v=[(X,-26,.03),(26,-26,.03),(26,34,.03),(X,34,.03)];me=bpy.data.meshes.new('q');me.from_pydata(v,[],[(0,1,2,3)]);me.materials.append(G);bpy.context.scene.collection.objects.link(bpy.data.objects.new('q',me));g0,g1=Y(392),Y(262)
    for p,q in(((X,-26),(X,g0-.8)),((X,g1+.8),(X,34))):
        if k=='log':
            palis(B,m.wood('#7a5636'),p,q,0,H,.17,r);box(B,m.wood('#8a6a44'),X+.8,(p[1]+q[1])/2,1.2,q[1]-p[1],H*.58,H*.62)
        else:
            L=q[1]-p[1];n=max(1,int(L/6));[wallseg(B,st,(X,p[1]+L*i/n),(X,p[1]+L*(i+1)/n),0,H,1.2,True,k=='mud') for i in range(n)]
    T=tiles('#f2f2f2',.25,.3,True)
    for y in(g0-.6,g1+.6):tower(B,logs('#7a5636',.30) if k=='log' else st,X+.1,y,1.15,0,H+1.5,T if k!='mud' else None,14 if k=='stone' else 0,2.3,k=='mud',2)
    box(B,st if k!='log' else logs('#7a5636',.3),X,(g0+g1)/2,1.5,g1-g0,H*.80,H+.5);[merlons(B,st,(X+s*.7,g0),(X+s*.7,g1),H+.5,.45,.5,.2) for s in(-1,1)] if k!='log' else None
    dr=m.wood('#5a3a20',.7);box(B,dr,X-.1,(g0+g1)/2,.22,g1-g0-.6,0,H*.8);[box(B,m.steel('#4a4e54',.5),X-.24,(g0+g1)/2,.06,g1-g0-.6,z,z+.12) for z in(.6,1.5,2.3)]
    fl=m.cloth('#f4f4f4',sheen=.2);fl['team']=1;banner(B,X+.1,g1+.6,H+3.4 if k!='mud' else H+2,2.6,None,2.2,1.4,mat=fl)
    pl=plaster('#e2d4b4') if k!='log' else logs('#8a6240',.3)
    for i in range(16):
        x=r.uniform(8,20);y=-22+i*3.4+r.uniform(-.8,.8);w=r.uniform(2.4,3.3)
        if abs(y-(g0+g1)/2)<2.4 and x<16:continue
        if k=='mud':flathouse(B,x,y,w,w,r.uniform(1.8,2.6),0,plaster('#dcb486'),r.uniform(-.2,.2))
        else:house(B,x,y,w,w*1.3,r.uniform(1.6,2.2),0,pl,thatch() if k=='log' or i%3 else tiles('#9a4a33',.25,.3),r.uniform(-.3,.3))
    B.done();render(out);mask_pass(out.replace('.png','_m.png'))
if __name__=='__main__':
    for t in 'pshdfwm':
        f=f'{sys.argv[1]}/{t}.png'
        if not os.path.exists(f):q=time.time();field(t,f);print(t,round(time.time()-q,1),flush=True)
    for k in('stone','mud','log'):
        f=f'{sys.argv[1]}/w_{k}.png'
        if not os.path.exists(f):q=time.time();wall(k,f);print(k,round(time.time()-q,1),flush=True)
