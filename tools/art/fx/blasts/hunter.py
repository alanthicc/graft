"""The Hunter's own fire: Pat's painted blasts in the colours of each gun (Pat, Dec 22 4:30 PM: "your explosion color ... is based on your
weapon choice"). Colours are read from scripts/weapons.gd, so a new gun or a new ramp only needs this run again (after bake.py fire).
usage: python3 tools/art/fx/blasts/hunter.py"""
import os,re,json,numpy as np
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','..','godot'); S=np.asarray(Image.open(R+'/art/blast/sheet0.png').convert('RGBA')).astype('f4'); B=json.load(open(R+'/data/blasts.json'))['box']
USE={96:2,72:3,54:3,40:2}; box={}; X=Y=row=0; W=1024; P=[]
for s,n in USE.items():
    for v in range(n):
        for i in range(10):
            q=B['f%d_%d_%d'%(s,v,i)]; w,h=q[3],q[4]
            if X+w+1>W: X=0; Y+=row+1; row=0
            P.append((q,X,Y)); box['f%d_%d_%d'%(s,v,i)]=[X,Y,w,h,q[5],q[6]]; X+=w+1; row=max(row,h)
H=Y+row; g=np.zeros((H,W,4),'f4')
for q,x,y in P: g[y:y+q[4],x:x+q[3]]=S[q[2]:q[2]+q[4],q[1]:q[1]+q[3]]
v=np.clip((g[...,:3]@np.array([.45,.42,.13]))/255*1.08,0,.9999)**1.12*5; k=v.astype(int); f=(v-k)[...,None]
for nm,rp in re.findall(r'"name": "(\w+)".*?"ramp": \[(.*?)\]',open(R+'/scripts/weapons.gd').read(),re.S):
    c=[[int(a,16) for a in t] for t in re.findall(r'0x(\w\w), 0x(\w\w), 0x(\w\w)',rp)]; C=np.array([[a*.38 for a in c[4]],[a*.85 for a in c[4]],[.55*a+.45*b for a,b in zip(c[4],c[3])],[.5*a+.5*b for a,b in zip(c[3],c[2])],c[1],c[0]],'f4')
    o=np.dstack([C[k]*(1-f)+C[k+1]*f,g[...,3]]).astype('u1'); o[g[...,3]==0]=0; Image.fromarray(o).save(R+'/art/blast/hunter_%s.png'%nm.lower()); print(nm)
json.dump({'n':{str(a):b for a,b in USE.items()},'box':box},open(R+'/data/hunter_blasts.json','w'),separators=(',',':')); print(W,H)
