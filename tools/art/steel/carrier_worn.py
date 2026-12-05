# Dec 5 (Pat: the carrier was too shiny for a ship in the middle of a war): weathers st_carrier.png in place.
# Usage: python3 tools/art/steel/carrier_worn.py <in.png> <out.png>
import numpy as np, sys
from PIL import Image, ImageFilter
rng=np.random.default_rng(7)
src=Image.open(sys.argv[1]).convert('RGBA'); a=np.array(src).astype(np.float32)/255
H,W=a.shape[:2]; rgb=a[...,:3]; al=a[...,3]
def blur(x,r): return np.array(Image.fromarray((np.clip(x,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
def noise(scale,oct=4):
    out=np.zeros((H,W),np.float32); amp=1; tot=0
    for o in range(oct):
        s=max(1,int(scale/(2**o)))
        n=rng.random((H//s+2,W//s+2)).astype(np.float32)
        n=np.array(Image.fromarray((n*255).astype(np.uint8)).resize((W+2*s,H+2*s),Image.BICUBIC)).astype(np.float32)[:H,:W]/255
        out+=n*amp; tot+=amp; amp*=0.5
    return out/tot
lum=rgb@np.array([0.3,0.59,0.11],np.float32)
sat_mask=(rgb.max(-1)-rgb.min(-1))>0.18   # lit screens, orange lamps, cyan engines: leave alone
grey=(~sat_mask)&(al>0.5)
# 1. tame the shine: compress highlights, darken to worn gunmetal, slight olive-brown cast
L=lum.copy(); L2=0.08+0.62*np.power(L,1.25)
L2=np.where(L>0.72,L2-0.10*(L-0.72),L2)
tint=np.array([0.94,0.97,1.0],np.float32)
g=L2[...,None]*tint
# 2. grime: large mottled dirt
dirt=noise(90); fine=noise(10,3)
g*=(0.80+0.28*dirt[...,None])*np.array([1.0,0.99,0.96])*(0.92+0.14*fine[...,None])
# 3. soot streaks running aft (down the screen) from edges and vents
edge=np.abs(np.array(Image.fromarray((lum*255).astype(np.uint8)).filter(ImageFilter.FIND_EDGES)).astype(np.float32)/255)
seed=(edge>0.25).astype(np.float32)*(rng.random((H,W))<0.14)
streak=np.zeros((H,W),np.float32); acc=np.zeros(W,np.float32)
for y in range(H):
    acc=acc*0.985+seed[y]; streak[y]=acc
streak=blur(np.clip(streak/3,0,1),1.6)
g*=(1-0.6*streak[...,None])
# 4. scorch blooms
sc=np.zeros((H,W),np.float32); yy,xx=np.mgrid[0:H,0:W]
for (cx,cy,r) in [(150,980,70),(330,380,55),(250,170,40),(120,620,45),(300,1100,50),(210,760,35)]:
    d=np.hypot(xx-cx,(yy-cy)*0.8)/r; sc=np.maximum(sc,np.clip(1-d,0,1)**1.5*(0.6+0.6*noise(18,2)))
g*=(1-0.6*np.clip(sc,0,1)[...,None])
# 5. chipped paint: bright flecks along edges
chip=(edge>0.18)&(rng.random((H,W))<0.05)
g=np.where(chip[...,None],np.minimum(1,g+0.18),g)
# 6. extra battle damage: two ragged holes with ember rims
for (cx,cy,r) in []:
    d=np.hypot(xx-cx,yy-cy)/r*(0.85+0.3*noise(6,2))
    hole=d<1; rim=(d>=1)&(d<1.45)
    g=np.where(hole[...,None],np.array([0.03,0.02,0.02]),g)
    g=np.where(rim[...,None]&(rng.random((H,W))[...,None]<0.5),np.array([0.85,0.38,0.10]),g)
    g=np.where(rim[...,None],g*0.5,g)
out=np.where(grey[...,None],g,rgb*0.85)
o=np.dstack([np.clip(out,0,1),al])
Image.fromarray((o*255).astype(np.uint8),'RGBA').save(sys.argv[2])
