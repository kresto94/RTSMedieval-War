# Dym i ogień nakładane na gotowy render. Własny szum, bez cudzych tekstur.
import numpy as np
from PIL import Image,ImageFilter
def cloud(w,h,seed,sx,sy,octv=5):
    """Szum fraktalny 0..1 o rozmiarze plam sx na sy pikseli."""
    r=np.random.default_rng(seed);a=np.zeros((h,w));t=0
    for o in range(octv):
        k=2**o;gw,gh=max(2,int(w*k/sx)+2),max(2,int(h*k/sy)+2);g=Image.fromarray((r.random((gh,gw))*255).astype(np.uint8)).resize((w,h),Image.BICUBIC);a+=np.asarray(g,float)/255/k**.85;t+=1/k**.85
    a/=t;return np.clip((a-.5)*2.1+.5,0,1)
def over(A,c,al):return A*(1-al[...,None])+np.array(c)[None,None]*al[...,None]
def smoke(A,x,y,h,r,c,seed):
    """x,y: podstawa w pikselach; h: wysokość, r: promień u dołu."""
    H,W=A.shape[:2];Y,X=np.mgrid[0:H,0:W].astype(float);t=(y-Y)/h;n1=cloud(W,H,seed,r*5,r*5);n2=cloud(W,H,seed+7,r*2.2,r*2.6)
    cx=x+t*np.abs(t)*h*.34+(n1-.5)*r*2.6*np.clip(t+.15,0,1.2);wd=r*(.45+2.1*np.clip(t,0,1.3));d=np.abs(X-cx)/wd
    al=np.clip(1-d**2,0,1)**.8*np.clip(t*7,0,1)*np.clip(1.35-t,0,1)*np.clip((n2-.24)*2.1,0,1)*.88;li=.72+.62*n2-.16*np.clip((X-cx)/wd,-1,1)
    return A*(1-al[...,None])+np.clip(np.array(c)[None,None]*li[...,None],0,1)*al[...,None]
def fire(A,x,y,h,seed,soft=False):
    H,W=A.shape[:2];Y,X=np.mgrid[0:H,0:W].astype(float);t=(y-Y)/h;n=cloud(W,H,seed,h*.30,h*.75);q=cloud(W,H,seed+3,h*.7,h*.9)
    cx=x+(q-.5)*h*.55*np.clip(t,0,1.4);wd=h*.40*np.clip(1.12-t,0,1.2)**.75*np.clip((t+.10)*(2.2 if soft else 9),0,1)+1e-3;f=np.clip(1.05-(np.abs(X-cx)/wd)**1.6-np.clip(t,0,2)*.55+(n-.5)*1.5,0,1.3)*(t>-.1)
    al=np.clip(f*1.9,0,1)*(np.clip((t+.08)*3.2,0,1) if soft else 1);col=np.stack([np.clip(.62+f*.75,0,1),np.clip(f*1.02-.06,0,.93),np.clip(f*1.25-.78,0,.62)],-1);A=A*(1-al[...,None]*.94)+col*al[...,None]*.94
    g=np.exp(-(((X-x)/(h*1.25))**2+((Y-y+h*.35)/(h*1.05))**2));return 1-(1-np.clip(A,0,1))*(1-g[...,None]*np.array([.42,.17,.04]))
def apply(path,L):
    """L: lista (rodzaj, x, y, wysokość, promień, barwa) od najdalszych."""
    A=np.asarray(Image.open(path).convert('RGB'),float)/255
    for i,(k,x,y,h,r,c) in enumerate(L):A=smoke(A,x,y,h,r,c,i*11+5) if k=='s' else fire(A,x,y,h,i*11+9,r>4.5)
    Image.fromarray((np.clip(A,0,1)*255).astype(np.uint8)).save(path)
