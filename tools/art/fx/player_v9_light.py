import numpy as np; from PIL import Image; from scipy import ndimage
from collections import deque
D='/mnt/project-files/game/previews/player-ships-v9-cuts/'
a=np.asarray(Image.open(D+'s0.png').convert('RGBA')).copy(); m=np.asarray(Image.open(D+'s1.png').convert('RGBA'))
H,W=a.shape[:2]; CX,CY=36,69
def flesh(p): r,g,b=p[...,0].astype(int),p[...,1].astype(int),p[...,2].astype(int); return (p[...,3]>0)&(r>g+20)&(r>b+10)
fm=flesh(m); ink=(np.abs(a[...,:3].astype(int)-[12,14,18]).sum(-1)<20)
# path length through the medium stage's flesh, starting at the core
dist=np.full((H,W),99); q=deque()
yy,xx=np.mgrid[0:H,0:W]; seed=fm&(np.hypot(xx-CX,yy-CY)<=5)
for i,j in zip(*np.where(seed)): dist[i,j]=0; q.append((i,j))
while q:
    i,j=q.popleft()
    for di in (-1,0,1):
        for dj in (-1,0,1):
            y,x=i+di,j+dj
            if 0<=y<H and 0<=x<W and fm[y,x] and dist[y,x]>dist[i,j]+1: dist[y,x]=dist[i,j]+1; q.append((y,x))
nb=ndimage.convolve(fm.astype(int),np.ones((3,3)),mode='constant')
thin=nb<=5
take=fm&~flesh(a)&~ink&(a[...,3]>0)&(dist<=11)&((dist<=6)&(nb<=6)|thin)
a[take]=m[take]
Image.fromarray(a).save(D+'s0_light_veins.png'); print(take.sum())
