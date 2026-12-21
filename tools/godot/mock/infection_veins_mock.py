import math, random
import numpy as np
from PIL import Image, ImageDraw
spr=Image.open('art/hb0_p0.png').convert('RGBA'); A=np.asarray(spr).astype(int)
HC=(59.5,79.0)
random.seed(3)
L=[  # left-side vein polylines, art px in the 119x170 frame; mirrored for the right
 [(55,73),(54,66),(55,58),(56,50)],
 [(53,76),(47,71),(41,68),(36,67)],
 [(53,82),(46,86),(39,91),(32,97),(27,102)],
 [(55,87),(52,95),(50,104),(48,113),(47,123)],
 [(46,86),(44,95),(41,103)],
 [(47,71),(45,62),(44,56)],
 [(50,104),(44,108),(40,114)],
]
def line(p,q):
    (x0,y0),(x1,y1)=p,q; n=int(max(abs(x1-x0),abs(y1-y0)))+1
    return [(x0+(x1-x0)*i/n, y0+(y1-y0)*i/n) for i in range(n)]
pts={}
for pl in L:
    d=0.0
    # distance from heart to the polyline start
    d=math.hypot(pl[0][0]-HC[0],pl[0][1]-HC[1])
    for a,b in zip(pl,pl[1:]):
        for (x,y) in line(a,b):
            jx=x+0.8*math.sin(y*0.9+x*0.3)
            xi,yi=int(round(jx)),int(round(y))
            if math.hypot(xi-HC[0],yi-HC[1])<7.5: continue
            if not(0<=xi<119 and 0<=yi<170) or A[yi,xi,3]<200: continue
            d+=0.7
            for X in (xi,118-xi):
                k=(X,yi)
                pts[k]=min(pts.get(k,1e9),d)
dmax=max(pts.values())
def render(level, pulse=0.0):
    im=Image.new('RGBA',(119,170),(0,0,0,0)); px=im.load()
    reach=dmax*[0,0.38,0.7,1.0][level]
    for (x,y),d in pts.items():
        if level==0 or d>reach: continue
        t=d/reach
        base=np.array([118,20,38]) if t<0.5 else np.array([86,12,26])
        if level==3 and t<0.25: base=np.array([146,30,50])
        a=int(255*(0.95-0.45*t))
        px[x,y]=tuple(int(v) for v in base)+(a,)
    return im
if __name__=='__main__':
    panels=[]
    for lvl,lab in [(0,'0'),(1,'1/3'),(2,'2/3'),(3,'FULL')]:
        im=Image.new('RGBA',(119,170),(14,14,22,255)); im.alpha_composite(spr); im.alpha_composite(render(lvl))
        big=im.resize((357,510),Image.NEAREST); ImageDraw.Draw(big).text((8,6),'INFECTION '+lab,fill=(230,220,210,255)); panels.append(big)
    out=Image.new('RGBA',(367*4,510),(10,10,16,255))
    for i,p in enumerate(panels): out.paste(p,(i*367,0))
    out.save('/tmp/veins/v3.png'); print(len(pts),dmax)
