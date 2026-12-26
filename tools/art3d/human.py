# Postacie: anatomiczna siatka CC0 (MakeHuman), własne stroje, poza przez ważone kości. Metry, z w górę, twarz w stronę -y.
import os,json,glob,math,numpy as np,bpy
from mathutils import Matrix,Vector
MH=os.environ.get('MH','/tmp/claude-0/s/803837448838/scratchpad/mh/a/makehuman/data')
V=[];UV=[];F=[];FU=[];G=[];g=''
for l in open(MH+'/3dobjs/base.obj'):
    p=l.split()
    if not p:continue
    if p[0]=='v':V.append([float(x) for x in p[1:4]])
    elif p[0]=='vt':UV.append([float(x) for x in p[1:3]])
    elif p[0]=='g':g=p[1]
    elif p[0]=='f':F.append([int(q.split('/')[0])-1 for q in p[1:]]);FU.append([int(q.split('/')[1])-1 for q in p[1:]]);G.append(g)
V=np.array(V);UV=np.array(UV);G=np.array(G)
SK=json.load(open(MH+'/rigs/default.mhskel'));WT=json.load(open(MH+'/rigs/default_weights.mhw'))['weights'];BN=list(SK['bones'])
def order():
    o=[];
    while len(o)<len(BN):
        for b in BN:
            if b not in o and (SK['bones'][b]['parent'] in o or not SK['bones'][b]['parent']):o.append(b)
    return o
BO=order();WM=np.zeros((len(V),len(BN)))
for b,l in WT.items():
    for i,w in l:WM[i,BN.index(b)]=w
WM/=np.maximum(WM.sum(1,keepdims=True),1e-9);DOM=np.array(BN)[WM.argmax(1)]
_t={}
def target(n):
    if n not in _t:
        a=[l.split() for l in open(f'{MH}/targets/{n}.target') if l.strip() and l[0]!='#'];_t[n]=(np.array([int(q[0]) for q in a],dtype=int),np.array([[float(x) for x in q[1:4]] for q in a]).reshape(-1,3))
    return _t[n]
def shape(sex='male',age='young',muscle='average',weight='average',extra={},mix=None):
    v=V.copy();L={f'macrodetails/caucasian-{sex}-{age}':1,f'macrodetails/universal-{sex}-{age}-{muscle}muscle-{weight}weight':1}
    if mix:  # przejście między wiekiem: (drugi wiek, udział)
        a2,k=mix;L={n:1-k for n in L};L.update({f'macrodetails/caucasian-{sex}-{a2}':k,f'macrodetails/universal-{sex}-{a2}-{muscle}muscle-{weight}weight':k})
    for n,k in {**L,**extra}.items():
        for m in ([n] if not n.startswith('*') else [n.replace('*','/l-') if False else n[1:].replace('@','l'),n[1:].replace('@','r')]):i,d=target(m);v[i]+=d*k if len(i) else 0
    return v
def joints(v):return {b:(v[SK['joints'][SK['bones'][b]['head']]].mean(0),v[SK['joints'][SK['bones'][b]['tail']]].mean(0)) for b in BN}
def pose(v,rot):
    """rot: kość -> (rx,ry,rz) stopnie w osiach świata Blendera (x w prawo widza, y w głąb, z w górę)."""
    v=np.c_[v[:,0],-v[:,2],v[:,1]]*.1;v[:,2]-=v[np.unique(np.concatenate([f for f,q in zip(F,G) if q=='body']))][:,2].min()
    J={b:v[SK['joints'][SK['bones'][b]['head']]].mean(0) for b in BN};T={b:v[SK['joints'][SK['bones'][b]['tail']]].mean(0) for b in BN};M={}
    for b in BO:
        p=SK['bones'][b]['parent'];m=M[p] if p else np.eye(4)
        if b in rot:
            r=[math.radians(q) for q in rot[b]];R=np.array(Matrix.Rotation(r[2],4,'Z')@Matrix.Rotation(r[1],4,'Y')@Matrix.Rotation(r[0],4,'X'));A=np.eye(4);A[:3,3]=J[b];B=np.eye(4);B[:3,3]=-J[b];m=m@A@R@B
        M[b]=m
    MM=np.stack([M[b] for b in BN]);S=np.einsum('ij,jkl->ikl',WM,MM);h=np.c_[v,np.ones(len(v))];o=np.einsum('ikl,il->ik',S,h)[:,:3]
    ends={b:((M[b]@np.r_[J[b],1])[:3],(M[b]@np.r_[T[b],1])[:3],M[b][:3,:3]) for b in BN};return o,ends
# ---------- siatki ----------
def mesh(name,v,f,mat=None,uv=None,smooth=True,sub=0):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(q) for q in v],[],[tuple(q) for q in f]);me.update()
    if uv is not None:
        u=me.uv_layers.new(name='UV');u.data.foreach_set('uv',np.asarray(uv,dtype=np.float32).ravel())
    if smooth:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if mat:me.materials.append(mat)
    o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    if sub:m=o.modifiers.new('s','SUBSURF');m.levels=m.render_levels=sub
    return o
def normals(v,f):
    n=np.zeros_like(v);
    for q in f:
        a=np.cross(v[q[1]]-v[q[0]],v[q[2]]-v[q[0]]);n[q]+=a
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
NV={}
def part(v,sel,mat,off=0.,name='p',sub=1,thick=0.,fn=None):
    """Wycina ściany sel(grupa, środek, kości) i odsuwa je od ciała o off metrów."""
    f=[F[i] for i in sel];fu=[FU[i] for i in sel];ids,inv=np.unique(np.concatenate(f),return_inverse=True);w=v[ids].copy();ff=inv.reshape(-1,4)
    if off or fn is not None:
        n=normals(w,ff);w+=n*off
        if fn is not None:w=fn(w,n,ids)
    o=mesh(name,w,ff,mat,UV[np.concatenate(fu)],True,sub)
    if thick:m=o.modifiers.new('t','SOLIDIFY');m.thickness=thick;m.offset=1;o.modifiers.move(len(o.modifiers)-1,0)
    return o
FC=np.array([V[f].mean(0) for f in F]);FD=np.array([DOM[f[0]] for f in F])
def pick(grp,cond=None):
    r=np.where(G==grp)[0];return [i for i in r if cond is None or cond(FC[i],FD[i])]
def strands(name,P0,D,L,mat,rad=.0006,seg=7,grav=.35,curl=0.,clump=0.,rng=None,wave=0.):
    """Pasma włosów: punkty startu, kierunki i długości."""
    rng=rng or np.random.default_rng(1);n=len(P0);c=bpy.data.hair_curves.new(name);c.add_curves([seg]*n);P=np.zeros((n,seg,3));d=D/np.linalg.norm(D,axis=1,keepdims=True);p=P0.copy();ph=rng.random((n,1))*6.28;side=np.cross(d,[0,0,1.]);side/=np.maximum(np.linalg.norm(side,axis=1,keepdims=True),1e-6)
    for k in range(seg):
        P[:,k]=p;gk=np.asarray(grav).reshape(-1,1) if np.ndim(grav) else grav;d=d+np.array([0,0,-1.])*gk+rng.normal(0,.05+curl,d.shape);d/=np.linalg.norm(d,axis=1,keepdims=True);p=p+d*(np.asarray(L).reshape(-1,1)/(seg-1))+side*np.sin(ph+k*1.3)*wave
    if clump:
        m=max(1,n//24);lead=rng.choice(n,m,replace=False);idx=np.argmin(((P0[:,None]-P0[lead][None])**2).sum(2),1);t=(np.linspace(0,1,seg)**1.2)[None,:,None]*clump;P=P*(1-t)+P[lead][idx]*t
    c.position_data.foreach_set('vector',P.astype(np.float32).ravel());a=c.attributes.get('radius') or c.attributes.new('radius','FLOAT','POINT');a.data.foreach_set('value',np.tile(np.linspace(1,.25,seg)*rad,n).astype(np.float32));c.materials.append(mat);o=bpy.data.objects.new(name,c);bpy.context.scene.collection.objects.link(o);return o
def scatter(v,sel,n,rng,dens=None):
    f=np.array([F[i] for i in sel]);a,b,c,d=[v[f[:,k]] for k in range(4)];ar=np.linalg.norm(np.cross(b-a,d-a),axis=1)
    if dens is not None:ar=ar*dens
    k=rng.choice(len(f),n,p=ar/ar.sum());s,t=rng.random((2,n,1));p=(a[k]*(1-s)+b[k]*s)*(1-t)+(d[k]*(1-s)+c[k]*s)*t;nn=np.cross(b[k]-a[k],d[k]-a[k]);return p,nn/np.linalg.norm(nn,axis=1,keepdims=True)

def scatter2(v,sel,n,rng,keep):
    """Jak scatter, ale keep(bok, nad okiem, w głąb) filtruje w spoczynkowych współrzędnych twarzy."""
    f=np.array([F[i] for i in sel]);a,b,c,d=[v[f[:,k]] for k in range(4)];A,B,C,D=[V[f[:,k]] for k in range(4)];ar=np.linalg.norm(np.cross(b-a,d-a),axis=1);k=rng.choice(len(f),n*3,p=ar/ar.sum());s,t=rng.random((2,n*3,1));q=lambda a,b,c,d:(a[k]*(1-s)+b[k]*s)*(1-t)+(d[k]*(1-s)+c[k]*s)*t;p=q(a,b,c,d);r=q(A,B,C,D);nn=np.cross(b[k]-a[k],d[k]-a[k]);nn/=np.linalg.norm(nn,axis=1,keepdims=True);g=keep(r);g&=np.cumsum(g)<=n;return p[g],nn[g],r[g]
