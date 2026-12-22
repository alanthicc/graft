"""The Ossuary's two shot-off cannons spin in 32 steps instead of 8 (Pat's play note, Dec 22 5:24 PM: "add more spinning frames"; 5:41 PM: "not the little guns"). The 8 painted ones
stay where they are in the turn; the 24 between are the same art turned on an enlarged, edge-smoothed copy, one solid pixel each, so
nothing blurs. usage: python3 tools/godot/ossuary_spin.py    then make_looks.py for the other two looks"""
import os,json,subprocess,sys,numpy as np
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); A=os.path.join(R,'godot','art'); N=32
def epx(a):      # Scale2x: doubles without inventing colours
    p=np.pad(a,((1,1),(1,1),(0,0)),'edge'); u,d,l,r=p[:-2,1:-1],p[2:,1:-1],p[1:-1,:-2],p[1:-1,2:]; e=lambda x,y:(x==y).all(-1)
    o=np.repeat(np.repeat(a,2,0),2,1)
    for (i,j),(x,y,m,n) in {(0,0):(l,u,d,r),(0,1):(u,r,l,d),(1,0):(d,l,r,u),(1,1):(r,d,u,l)}.items():
        c=e(x,y)&~e(x,m)&~e(y,n); o[i::2,j::2][c]=x[c]
    return o
man=os.path.join(A,'manifest.json'); raw=open(man).read(); M=json.loads(raw); D=M.get('sprites',M); names=[]
for k in ('AL','AR'):
    F=[np.asarray(Image.open(os.path.join(A,f'bio_os_{k}_r{i}.png')).convert('RGBA')) for i in range(8)]
    for i in range(N):
        n=f'bio_os_{k}_s{i}'
        if i%4==0: a=F[i//4]
        else:
            b=F[(i+2)//4%8]; off=(i-4*((i+2)//4))*360/N; h,w=b.shape[:2]; big=b.copy(); big[big[...,3]<110]=0
            for _ in range(3): big=epx(big)
            t=np.radians(off); y,x=np.mgrid[:h,:w]; x=x-(w-1)/2; y=y-(h-1)/2; X=x*np.cos(t)+y*np.sin(t); Y=-x*np.sin(t)+y*np.cos(t)
            xi=np.clip(np.round((X+w/2)*8).astype(int),0,w*8-1); yi=np.clip(np.round((Y+h/2)*8).astype(int),0,h*8-1); a=big[yi,xi]; a[(X<-w/2)|(X>=w/2)|(Y<-h/2)|(Y>=h/2)]=0
        Image.fromarray(a).save(os.path.join(A,n+'.png')); D[n]=dict(D[f'bio_os_{k}_r0']); names.append(n)
ind=2 if '\n  "' in raw else (1 if '\n "' in raw else None); json.dump(M,open(man,'w'),indent=ind,**({} if ind else dict(separators=(',',':')))); print(len(names),'frames')
