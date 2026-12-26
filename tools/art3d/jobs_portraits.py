# Lista portretów: <kultura>_<m|f><wiek: k dziecko, y młody, a dorosły, o stary><n><'c' gdy panuje> oraz r_<państwo> dla władców z 1080 r.
import json,sys
J=[]
H={'west':'cap','slav':'fur','nord':'fur','celt':'none','rus':'fur','byz':'none','ital':'cap','isl':'turban'}
for cu in H:
    for sex,sets in((0,[('k',7,1),('y',16,1),('a',26,1),('a',34,1),('a',41,1),('a',48,1),('o',62,1),('o',70,1)]),(1,[('k',8,1),('a',22,1),('a',31,1),('a',43,1),('o',64,1)])):
        n={}
        for i,(a,age,_) in enumerate(sets):
            k=n.get(a,0);n[a]=k+1;hat=(H[cu] if i%2 else 'none') if not sex else ('none' if age<13 else 'veil')
            if cu=='isl' and not sex and age>12:hat='turban'
            J.append(dict(id=f"{cu}_{'mf'[sex]}{a}{k}",cu=cu,age=age,sex=sex,seed=i*3+k+sex*5+1,hat=hat))
        for a,age,k,sd in(([('k',8,0,3),('y',17,0,5),('a',30,0,7),('a',45,1,8),('o',64,0,6)]) if not sex else [('k',9,0,4),('a',33,0,6)]):
            J.append(dict(id=f"{cu}_{'mf'[sex]}{a}{k}c",cu=cu,age=age,sex=sex,seed=sd+9,hat='crown' if not sex else 'veil' if age>12 else 'crown',rule=1))
for i,(a,age) in enumerate([('a',44),('a',52),('o',62),('o',71)]):
    J.append(dict(id=f'pap_{i}',cu='ital',age=age,sex=0,seed=20+i,hat='tiara',col=['#f1e8d6','#a3202e']));J.append(dict(id=f'ven_{i}',cu='ital',age=age,sex=0,seed=30+i,hat='corno',col=['#8e1f2c','#c99b3a']))
R=dict(pol=('slav',37,'circlet'),hre=('west',30,'crown'),fra=('west',28,'crown'),eng=('west',52,'crown'),sco=('celt',49,'crown'),den=('nord',37,'crown'),nor=('nord',30,'circlet'),swe=('nord',35,'circlet'),hun=('slav',34,'crown'),rus=('rus',50,'fur'),byz=('byz',74,'crown'),ven=('ital',45,'corno'),cas=('west',40,'crown'),egy=('isl',51,'crown'),rum=('isl',40,'turban'),pap=('ital',60,'tiara'),sic=('ital',63,'circlet'),alm=('isl',58,'turban'),wal=('celt',38,'circlet'),ire=('celt',60,'circlet'))
for i,(f,(cu,age,hat)) in enumerate(R.items()):J.append(dict(id='r_'+f,cu=cu,age=age,sex=0,seed=50+i,hat=hat,**({'col':['#f1e8d6','#a3202e']} if f=='pap' else {})))
J+=[dict(id='r_zak',cu='west',age=47,sex=0,seed=72,hat='none',col=['#efe9dc','#1d1a18']),dict(id='r_mon',cu='rus',age=44,sex=0,seed=73,hat='fur',col=['#23407e','#d9a336'])]
# Kobiety: w każdej kulturze inne rysy, barwy i nakrycia głowy, żeby sąsiednie dwory się nie powtarzały.
FS=['open','wimple','braids','crownbraid','veil','cap','loose'];CU=list(H)
for j in J:
    if not j['sex']:continue
    q=CU.index(j['cu']);k='fa0 fa1 fa2 fo0 fa0c fk0 fk0c'.split().index(j['id'].split('_')[1]);j['seed']=100+q*13+k*5+q*k
    if j['age']<13:      # dziewczynki: różny wiek, fryzura i kolory stroju
        c=k-5;j['age']=[6,8,10,7,9,8,10,9][(q+c*3)%8];j['fs']=['kid','wreath','bun','loose','crownbraid','braids','wreath','bun'][(q*3+c*2)%8] if not c else ['loose','braids','crownbraid','kid','bun'][(q*2+1)%5];j['seed']=300+q*7+c*31+q*q
        if not c:j['col']=[['#7a4a86','#e4c477'],['#3f7a5a','#e9dfc6'],['#b5503a','#d8c08a'],['#35608f','#e6d3a0'],['#c08a2c','#7a2136'],['#2f7f86','#efe1c0'],['#8f3558','#d9b45a'],['#5b6fa8','#efe4cc']][q]
        continue
    L=dict(isl=['open','veil','wimple','wimple','open'],byz=['cap','open','veil','wimple','crownbraid']).get(j['cu']) or [['braids','loose','open','cap'],['open','cap','crownbraid','braids'],['wimple','veil','wimple','open'],['wimple','veil','veil','wimple'],['open','braids','loose','braids']][k][q%4:q%4+1]*5
    j['fs']=L[k]
json.dump(J,open(sys.argv[1],'w'));print(len(J))
