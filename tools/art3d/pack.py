# Składa rendery w assets/: python pack.py <katalog z renderami>. Kolor i maska barwy państwa osobno.
import sys,os,glob
from PIL import Image,ImageEnhance
T=sys.argv[1];O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets');os.makedirs(O,exist_ok=True)
def save(im,n,q=80,**k):im.save(f'{O}/{n}.webp',quality=q,method=6,**k)
def white(f):return Image.open(f).convert('RGBA')
def mask(f):return Image.open(f).convert('RGBA').split()[0]
def clean(im):  # przezroczyste piksele na zero, żeby plik był mniejszy
    b=Image.new('RGBA',im.size);b.paste(im,(0,0),im.split()[3].point(lambda v:255 if v>2 else 0));return b
TY=[f'{t}_{c}' for t in('levy','spear','axe','bow','xbow','light','harch','knight') for c in('west','rus','isl')]+['siege_west']+['e_%s_x'%f for f in('pol','hre','fra','eng','sco','den','nor','swe','hun','rus','byz','ven','cas','egy','rum','pap','sic','alm','wal','ire','zak','mon')]
def sol():
    for t in TY:
        n=1 if t=='siege_west' else 3;a=Image.new('RGBA',(960,192*n));m=Image.new('L',a.size)      # rząd na każdego z trzech ludzi
        for v in range(n):
            for f in range(5):q=f'{T}/sol/{t}_{f}'+(f'v{v}' if v else '');a.paste(clean(white(q+'.png')),(f*192,v*192));m.paste(mask(q+'_m.png'),(f*192,v*192))
        save(a.transpose(Image.FLIP_LEFT_RIGHT),'s_'+t,78,alpha_quality=70);save(m.transpose(Image.FLIP_LEFT_RIGHT),'sm_'+t,55)
def troops():
    A=Image.new('RGBA',(264*9,240*6));M=Image.new('L',A.size)
    for i,t in enumerate(TY):
        a=clean(white(f'{T}/solp/{t}_0.png')).transpose(Image.FLIP_LEFT_RIGHT);m=mask(f'{T}/solp/{t}_0_m.png').transpose(Image.FLIP_LEFT_RIGHT);b=a.getbbox();k=min(1.18 if b[3]-b[1]<260 else 9,256/(b[2]-b[0]),232/(b[3]-b[1]));s=(round((b[2]-b[0])*k),round((b[3]-b[1])*k));p=(i%9*264+(264-s[0])//2,i//9*240+236-s[1]);A.paste(a.crop(b).resize(s,Image.LANCZOS),p);M.paste(m.crop(b).resize(s,Image.LANCZOS),p)
    save(A,'troops',84);save(M,'troops_m',60)
def cities():
    C=['west','slav','nord','celt','rus','byz','ital','isl'];A=Image.new('RGBA',(264*5,220*8));M=Image.new('L',A.size)
    for j,c in enumerate(C):
        for f in range(5):A.paste(white(f'{T}/ct/{c}_{f}.png'),(f*264,j*220));M.paste(mask(f'{T}/ct/{c}_{f}_m.png'),(f*264,j*220))
    save(A,'cities',84);save(M,'cities_m',60)
def ships():
    A=Image.new('RGBA',(720,220));M=Image.new('L',A.size)
    for i,k in enumerate(('nord','kog','isl')):A.paste(clean(white(f'{T}/sh/{k}.png')),(i*240,0));M.paste(mask(f'{T}/sh/{k}_m.png'),(i*240,0))
    save(A,'ships',84);save(M,'ships_m',60)
def faces():
    # Kadr bliżej twarzy: od czubka nakrycia głowy, te same proporcje.
    for f in sorted(glob.glob(f'{T}/faces/*.png')):
        im=Image.open(f).convert('RGBA');w,h=im.size;t=max(0,im.getbbox()[1]-int(h*.045));H=h-t;W=int(H*w/h);x=(w-W)//2;save(clean(im.crop((x,t,x+W,h)).resize((256,288),Image.LANCZOS)),'f_'+os.path.basename(f)[:-4],80)
def pop(im):return ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.22)).enhance(1.12)
def many(d,pre,size,q):
    for f in sorted(glob.glob(f'{T}/{d}/*.png')):
        im=Image.open(f);im=im.resize(size,Image.LANCZOS) if im.size!=size else im;save(clean(im) if im.mode=='RGBA' else pop(im.convert('RGB')),pre+os.path.basename(f)[:-4],q)
def tyt():
    f=f'{T}/ty/tytul.png'
    if os.path.exists(f):save(pop(Image.open(f).convert('RGB')),'tytul',78)
P={'sol':sol,'ships':ships,'troops':troops,'cities':cities,'faces':faces,'scenes':lambda:many('sc','v_',(960,528),76),'events':lambda:many('ev','e_',(960,528),74) or tyt(),'fields':lambda:many('fd','b_',(1600,900),74),'map':lambda:[save(Image.open(f'{T}/as/{n}.webp').convert('RGB'),n,q) for n,q in(('land',72),('sea',70))]}
for n in sys.argv[2:] or P:P[n]();print(n)
