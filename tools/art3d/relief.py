# Maluje mapę z prawdziwej rzeźby terenu. python relief.py <katalog kafli terrarium z7> <map.json> <katalog wyjściowy>
import sys,json,math,os,numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter as gf,zoom,distance_transform_edt as edt
TD,MJ,OUT=sys.argv[1:4];M=json.load(open(MJ));W,H=4900,4000;Z=7;R=np.random.default_rng(7);f4=np.float32
L0,P0,X0,Y0=math.radians(17),math.radians(47),2500,2020
def elevation():
    X=range(52,87);Y=range(27,58);mo=np.zeros((len(Y)*256,len(X)*256),f4)
    for i,x in enumerate(X):
        for j,y in enumerate(Y):
            a=np.asarray(Image.open(f'{TD}/{x}_{y}.png').convert('RGB')).astype(f4);mo[j*256:j*256+256,i*256:i*256+256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    x,y=np.meshgrid(np.arange(W)+.5,np.arange(H)+.5);x=(x-X0)/6371;y=(Y0-y)/6371;r=np.hypot(x,y);c=2*np.arcsin(r/2);r=np.maximum(r,1e-9)
    la=np.arcsin(np.cos(c)*math.sin(P0)+y*np.sin(c)*math.cos(P0)/r);lo=L0+np.arctan2(x*np.sin(c),r*math.cos(P0)*np.cos(c)-y*math.sin(P0)*np.sin(c))
    px=((np.degrees(lo)+180)/360*2**Z-52)*256;py=((1-np.arcsinh(np.tan(la))/math.pi)/2*2**Z-27)*256
    return map_coordinates(gf(mo,.6),[py,px],order=1,mode='nearest').astype(f4),np.degrees(la).astype(f4),np.degrees(lo).astype(f4)
def noise(s,o=4):
    t=np.zeros((H,W),f4);a=1;n=0
    for k in range(o):
        g=R.random((int(H/s)+3,int(W/s)+3)).astype(f4);z=zoom(g,(s,s),order=3 if s<200 else 1)[:H,:W] if s>1.5 else R.random((H,W)).astype(f4);t+=a*z;n+=a;a*=.5;s=max(1,s/2.1)
    t/=n;return np.clip((t-.5)*2.6+.5,0,1)
def unpack(d):
    q=np.array(d,dtype=float).reshape(-1,2).cumsum(0)/2;return q
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def C(h):return np.array([int(h[i:i+2],16) for i in (1,3,5)],f4)/255
def lay(img,c,k):img+= (C(c)-img)*k[...,None]
f='/tmp/el.npz' if False else OUT+'/../el.npz'
if os.path.exists(f):q=np.load(f);el,la,lo=q['a'],q['b'],q['c']
else:
    el,la,lo=elevation();np.savez(f,a=el,b=la,c=lo)
from PIL import ImageDraw
im=Image.new('L',(W,H));dr=ImageDraw.Draw(im)
for sh in [p['shape'] for p in M['provs']]+[M['wild']]:
    for poly in sh:
        for i,r in enumerate(poly):dr.polygon([tuple(v) for v in unpack(r)],fill=0 if i else 1)
land=np.asarray(im)>0;off=edt(~land).astype(f4);on=edt(land).astype(f4)
h=np.where(land,np.maximum(el,2),el);far=np.minimum(off/30,1);hl=np.maximum(h,0)*(1-far)
n1,n2,n3=noise(260),noise(60),noise(9,3)
# --- lasy: korony drzew jako prawdziwa wysokość
dens=np.zeros((H,W),f4);kind=np.zeros((H,W),f4)
for x,y,t,k in M['deco']:
    if t in(2,3) and 0<=x<W and 0<=y<H:dens[int(y),int(x)]+=1;kind[int(y),int(x)]+=t==2
dens=gf(dens,20)*2500*.85;kind=ss(.35,.65,gf(kind,30)/(gf((dens>0)*0+dens/2500/.85,1)+1e-6)*1.0);tree_line=ss(1900,1500,el+np.clip(la-46,-9,20)*70)
fo=ss(.42,.62,dens*.62+n2*.55+n1*.12-.12)*tree_line*(la>33.5)*land;aw=ss(6,14,on);fo*=aw
N=520000;tx=R.random(N)*W;ty=R.random(N)*H;ok=fo[ty.astype(int),tx.astype(int)]>R.random(N);tx,ty=tx[ok],ty[ok];rad=R.uniform(2.6,4.6,len(tx));hgt=R.uniform(.75,1.2,len(tx));can=np.zeros((H,W),f4);tint=np.zeros((H,W),f4)
pin=kind[ty.astype(int),tx.astype(int)]>.5;tv=R.random(len(tx)).astype(f4)
o=np.argsort(hgt);tx,ty,rad,hgt,pin,tv=[v[o] for v in(tx,ty,rad,hgt,pin,tv)]
for dy in range(-5,6):
    for dx in range(-5,6):
        ix=tx.astype(int)+dx;iy=ty.astype(int)+dy;d=np.hypot(ix+.5-tx,iy+.5-ty)/rad;g=(d<1)&(ix>=0)&(iy>=0)&(ix<W)&(iy<H);v=hgt*np.where(pin,1-d,np.sqrt(np.clip(1-d*d,0,1)));idx=(iy[g],ix[g]);cur=can[idx];vv=v[g].astype(f4)
        np.maximum.at(can,idx,vv);w=can[idx]==vv;tint[iy[g][w],ix[g][w]]=tv[g][w]
# --- światło
hh=np.sign(hl)*np.abs(hl)**.86*.030+n3*.5*land;hh+=can*2.7
def shade(z,az,alt):
    gy,gx=np.gradient(z);a=math.radians(az);lx,ly,lz=math.sin(a)*math.cos(alt),-math.cos(a)*math.cos(alt),math.sin(alt);return (-gx*lx-gy*ly+lz)/np.sqrt(1+gx*gx+gy*gy)
S=shade(hh,315,.72);S2=shade(hh,20,.9)
def cast(z,steps=34,slope=.34):
    sh=np.zeros_like(z);
    for k in range(1,steps):
        d=int(round(k*.7071*1.25));
        if d<1:continue
        q=np.full_like(z,-1e3);q[d:,d:]=z[:-d,:-d];sh=np.maximum(sh,np.clip((q-z-k*1.25*slope)*.6,0,1))
    return gf(sh,.8)
sd=cast(hh);ao=np.zeros_like(hh)
for s,k in((3,.10),(9,.07),(28,.05)):ao+=np.clip(hh-gf(hh,s),-5,3)*k
L=.30+.95*np.clip(S,0,1)+.12*S2-.42*sd+np.clip(ao,-.42,.25)
slope=np.hypot(*np.gradient(gf(hl,1.2)))/1000
# --- barwy
dry=ss(41,32,la+(n1-.5)*5+np.clip(el,0,1500)*.0012);cold=ss(57,64,la+(n1-.5)*3+np.clip(el,0,2000)*.004)
steppe=ss(28,38,lo+(n1-.5)*8)*ss(51,47.5,la)
img=np.empty((H,W,3),f4);img[:]=C('#7f9150');lay(img,'#97a05a',n2);lay(img,'#5f7a41',ss(.5,.9,n1)*.7);lay(img,'#b3a763',steppe*.75);lay(img,'#7d8463',cold*.8);lay(img,'#a89a5c',ss(44.5,39,la+(n1-.5)*4)*.75);lay(img,'#cbb078',dry);lay(img,'#dcc08a',dry*ss(.45,.8,n1)*.8);lay(img,'#b48a5a',dry*ss(.62,.8,n2)*.55)
nile=ss(26,8,np.abs((lo-31.0)*97+(la-29.5)*-8+(n2-.5)*18))*(la<30.2)*(la>22);delta=ss(1,.7,np.hypot((lo-31.1)/1.25,(la-31.05)/.8));lay(img,'#5f8a3c',np.maximum(nile,delta)*.9*land)
# pola: mozaika działek na żyznych nizinach
G=26;gx,gy=np.meshgrid(np.arange(W)//1,np.arange(H)//1);px=R.random((H//G+3,W//G+3));py=R.random((H//G+3,W//G+3));best=np.full((H,W),1e9,f4);sec=best.copy();cid=np.zeros((H,W),np.int32);wx=(n2-.5)*22;cx0=((gx+wx)/G).astype(int);cy0=((gy+wx)/G).astype(int)
for j in(-1,0,1):
    for i in(-1,0,1):
        a=np.clip(cx0+i,0,W//G+2);b=np.clip(cy0+j,0,H//G+2);d=np.hypot((a+px[b,a])*G-gx-wx,(b+py[b,a])*G-gy-wx).astype(f4);m=d<best;sec=np.where(m,best,np.minimum(sec,d));cid=np.where(m,b*9973+a,cid);best=np.where(m,d,best)
hsh=((cid*2654435761)%1000/1000).astype(f4);ang=hsh*6.28;stripe=.5+.5*np.sin((gx*np.cos(ang)+gy*np.sin(ang))*1.5)
near=np.zeros((H,W),f4)
for p in M['provs']:near[int(np.clip(p['y'],0,H-1)),int(np.clip(p['x'],0,W-1))]=.35+p['fert']*.16
near=np.clip(gf(near,34)*2*math.pi*34**2,0,1);flat=ss(.055,.02,slope)*ss(700,350,el)*(1-dry*.85)*(1-cold)*land*aw;fi=flat*ss(.38,.62,near*.95+n2*.35-.08)*(1-ss(.1,.5,fo))
cols=np.array([C('#c9b45f'),C('#a3a552'),C('#7f9a48'),C('#b99a5b'),C('#8a7a4a'),C('#d6c676')]);fc=cols[(hsh*5.99).astype(int)]*(.93+.12*stripe[...,None]);img+=(fc-img)*(fi*.72)[...,None];img*=(1-.22*fi*ss(2.2,.6,sec-best))[...,None]
rock=ss(.10,.26,slope)*ss(250,700,el);lay(img,'#8d8069',rock*.75);lay(img,'#756a5d',ss(1300,2300,el+(n2-.5)*500)*.8*(1-dry*.6))
fc=np.where(kind[...,None]>.5,C('#33512f'),C('#4d6a2c'));fc=fc*(.8+.5*tint[...,None]);img+=(fc-img)*(ss(.02,.12,can)*.96)[...,None]
snow=ss(-140,180,el-(3000-np.clip(la-40,-10,30)*105)+(n3-.5)*420+(n2-.5)*300)*ss(.62,.3,slope*.8);snow=np.maximum(snow,ss(64,69,la+(n1-.5)*4)*ss(200,700,el)*.8);snow=np.where(land,snow,0)*(1-ss(.1,.3,can)*.5);lay(img,'#f3f4f2',snow)
beach=ss(5,1,on)*land;lay(img,'#d9c796',beach*.6);lay(img,'#8a9560',ss(0,8,off))
warm=np.array([1.06,1.0,.90],f4);cool=np.array([.74,.82,1.02],f4);t=np.clip(L,0,1.35)[...,None];out=img*(cool*(1-np.clip(t,0,1))*.62+warm*t)*(.955+.09*n3[...,None]);out=np.clip(out,0,1.25);out=out/(1+np.maximum(out-.82,0)*.7)
def save(a,n,w,q):
    i=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8));i=i.resize((w,round(w*H/W)),Image.LANCZOS);i.save(f'{OUT}/{n}.webp',quality=q,method=6);print(n,i.size,os.path.getsize(f'{OUT}/{n}.webp')//1024,'kB');return i
# morze: głębia, dno i fale
b=np.where(land,-5,np.minimum(el,-2));b=gf(b,2.2);d=np.clip(-b,0,5200);s=np.empty((H,W,3),f4);s[:]=C('#5f9f9c');lay(s,'#3f8590',ss(5,45,d));lay(s,'#2b6a7e',ss(35,160,d));lay(s,'#1f5169',ss(150,900,d));lay(s,'#173f58',ss(900,3500,d))
bs=shade(b*.012,315,.8);wv=noise(16,4);wy=np.sin((gy*.42+gx*.10+n2*26+n3*3));s*=(.72+.36*np.clip(bs,0,1)+.05*(wv-.5)+.028*wy)[...,None];lay(s,'#8cc3b8',ss(16,0,off+(n3-.5)*9)*.55)
sh=np.zeros((H,W),f4);sh[7:,7:]=land[:-7,:-7];s*=(1-.28*gf(sh,4)*(~land))[...,None]
save(out,'land',4096,80);save(s,'sea',2048,78);full=np.where(land[...,None],out,s);Image.fromarray((np.clip(full,0,1)*255).astype(np.uint8)).save(OUT+'/../relief-full.png')
