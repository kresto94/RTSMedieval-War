# Okręty na mapę: python ships.py <katalog>. Maska (_m) wskazuje żagiel w barwie państwa.
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from build3 import *;import build3;from stage import *
for k,kind in(('nord','drak'),('kog','kog'),('isl','kog')):
    reset(240,220,40,True,.4);world((.6,.68,.8),.9);build3._tree.clear();B=Batch();S='#f4f4f4'
    ship(B,0,0,0,9,.5 if k!='isl' else .35,S,'#e2e2e2' if k!='isl' else S,*(['kog'] if kind=='kog' else []))
    for me in bpy.data.materials:
        if me.name.startswith('cloth') or 'cloth' in me.name:me['team']=1
    camera((-9,-34,17),(0,0,4.6),43);light('SUN',(-6,-5,8),(0,0,0),4.2,c=(1,.92,.78),angle=.03);B.done();f=f'{sys.argv[1]}/{k}.png';render(f);mask_pass(f.replace('.png','_m.png'))
